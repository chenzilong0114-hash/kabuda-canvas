import { msg, t, translateError } from "@/lib/i18n";
import { messageError } from "@toonflow/i18n/errors";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { existsSync, readdirSync, readFileSync, rmSync, writeAtomicSync } from "@toonflow/file";
import { createServer, type Server } from "node:http";
import { dirname, resolve } from "node:path";
import type { Socket } from "node:net";
import type { Express } from "express";
import conf from "@/utils/conf";
import { getMcpSettings } from "@/utils/mcp/control";
import { closeMcpServers } from "@/utils/mcp/servers";

let runtime: { app: Express; appOrigin: string; requestHeaders: Record<string, string>; server?: Server; sockets?: Set<Socket>; url?: string; port?: number; preferredPort?: number; file?: string; canonicalFile?: string; command: string; entry: string; error?: { cause: unknown; keepAddress: boolean } } | undefined;
let reloadQueue = Promise.resolve();

function isPidAlive(pid: unknown): boolean {
  if (typeof pid !== "number" || !Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException)?.code === "EPERM";
  }
}

export function ensureDefaultMcpSettings() {
  const settings = { ...conf.get("settings", {}) } as Record<string, unknown>;
  const raw = settings.mcp;
  if (raw === undefined) {
    settings.mcp = {
      enabled: true,
      token: randomBytes(32).toString("hex"),
      port: 10588,
    };
    conf.set("settings", settings);
    return;
  }
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    const mcp = { ...(raw as Record<string, unknown>) };
    let changed = false;
    if (mcp.enabled === true && (typeof mcp.token !== "string" || mcp.token.length < 32)) {
      mcp.token = randomBytes(32).toString("hex");
      changed = true;
    }
    if (mcp.port === undefined) {
      mcp.port = 10588;
      changed = true;
    }
    if (changed) {
      settings.mcp = mcp;
      conf.set("settings", settings);
    }
  }
}

function cleanupStaleRuntimes(directory: string) {
  try {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      if (!entry.isFile() || !/^mcpRuntime\d*\.json$/.test(entry.name)) continue;
      const fullPath = resolve(directory, entry.name);
      try {
        const parsed = JSON.parse(readFileSync(fullPath, "utf8")) as { pid?: unknown };
        if (parsed.pid !== process.pid && !isPidAlive(parsed.pid)) {
          rmSync(fullPath, { force: true });
        }
      } catch {
        rmSync(fullPath, { force: true });
      }
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") console.error("清理过期 MCP 运行信息失败：", error);
  }
}

function removeRuntime(file?: string) {
  if (!file) return;
  // ACT: 文件按端口复用；只清理自己的记录，不能删除接替此端口的另一个实例。
  try {
    if (JSON.parse(readFileSync(file, "utf8")).pid === process.pid) rmSync(file, { force: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") console.error("清理 MCP 运行信息失败：", error);
  }
}

function saveRuntime(value = runtime) {
  const { enabled, token } = getMcpSettings();
  if (!value?.file) return;
  const canonicalFile = value.canonicalFile ?? resolve(dirname(conf.path), "mcpRuntime.json");
  if (enabled && token.length >= 32 && value.url && value.port) {
    const payload = JSON.stringify({ pid: process.pid, port: value.port, url: value.url, token, updatedAt: Date.now() });
    writeAtomicSync(value.file, payload, { mode: 0o600 });
    writeAtomicSync(canonicalFile, payload, { mode: 0o600 });
  } else {
    removeRuntime(value.file);
    removeRuntime(canonicalFile);
  }
}

export function initializeMcpRuntime(app: Express, url: string, entry: string, command = process.execPath, requestHeaders: Record<string, string> = {}) {
  ensureDefaultMcpSettings();
  cleanupStaleRuntimes(dirname(conf.path));
  runtime = { app, appOrigin: new URL(url).origin, entry, command, requestHeaders: { ...requestHeaders } };
  return reloadMcpRuntime();
}

export function getAppRequestHeaders() {
  return { ...runtime?.requestHeaders };
}

export function stopMcpRuntime() {
  reloadQueue = reloadQueue.catch(() => {}).then(async () => {
    const current = runtime;
    runtime = undefined;
    removeRuntime(current?.file);
    removeRuntime(current?.canonicalFile);
    await closeMcpServers();
    if (!current?.server) return;
    await new Promise<void>(resolve => {
      current.server!.close(() => resolve());
      for (const socket of current.sockets ?? []) socket.destroy();
    });
  });
  return reloadQueue;
}

export function reloadMcpRuntime() {
  // ACT: 设置保存和跨进程 watch 共用串行重载，避免同时抢端口；不重启宿主服务。
  reloadQueue = reloadQueue.catch(() => {}).then(async () => {
    const current = runtime;
    if (!current) return;
    const preferredPort = getMcpSettings().port;
    if (current.server && current.preferredPort === preferredPort && !current.error) return;
    const server = createServer((req, res) => {
      // 复用宿主协议和鉴权，但固定端口只暴露 MCP，不开放页面及管理接口。
      if (!/^\/mcp\/?(?:\?|$)/.test(req.url ?? "")) {
        res.writeHead(404).end();
        return;
      }
      current.app(req, res);
    });
    // ACT: 关闭 5 分钟默认请求超时并拉长 keep-alive，防止长耗时生视频/Agent 与 SSE 空闲断连。
    server.requestTimeout = 0;
    server.headersTimeout = 0;
    server.keepAliveTimeout = 65_000;
    const sockets = new Set<Socket>();
    server.on("connection", socket => { sockets.add(socket); socket.once("close", () => sockets.delete(socket)); });
    let file: string | undefined;
    const canonicalFile = resolve(dirname(conf.path), "mcpRuntime.json");
    try {
      // ACT: 单机多开最多尝试 32 个相邻端口；直接 listen，避免探测后端口被抢占。
      for (let port = preferredPort; port <= Math.min(preferredPort + 31, 65535); port++) {
        if (port === current.port) {
          current.preferredPort = preferredPort;
          current.error = undefined;
          return;
        }
        try {
          const listening = once(server, "listening");
          server.listen(port, "127.0.0.1");
          await listening;
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code === "EADDRINUSE") continue;
          throw error;
        }
        file = resolve(dirname(conf.path), `mcpRuntime${port}.json`);
        const next = { ...current, server, sockets, preferredPort, port, url: `http://127.0.0.1:${port}/mcp`, file, canonicalFile, error: undefined };
        saveRuntime(next);
        runtime = next;
        server.unref();
        current.server?.close();
        for (const socket of current.sockets ?? []) socket.destroy();
        removeRuntime(current.file);
        return;
      }
      throw messageError(msg`MCP 端口 ${preferredPort}–${Math.min(preferredPort + 31, 65535)} 均已占用，请修改首选端口`);
    } catch (error) {
      server.close();
      removeRuntime(file);
      current.error = { cause: error, keepAddress: Boolean(current.url) };
      console.error("MCP 端口切换失败：", error);
    }
  });
  return reloadQueue;
}

export function getMcpRuntime() {
  const preferredPort = getMcpSettings().port;
  const runtimeFile = runtime?.canonicalFile ?? runtime?.file;
  return {
    appOrigin: runtime?.appOrigin,
    endpoint: runtime?.url ?? null,
    preferredPort,
    port: runtime?.port ?? null,
    error: runtime?.error ? runtime.error.keepAddress
      ? t`MCP 端口切换失败，继续使用原地址：${translateError(runtime.error.cause)}`
      : t`MCP 端口切换失败：${translateError(runtime.error.cause)}` : null,
    stdio: runtime && runtimeFile && existsSync(runtime.entry)
      ? { command: runtime.command, args: [runtime.entry, "--runtime", runtimeFile] }
      : null,
  };
}

conf.onDidChange("settings", (next, previous) => {
  if (JSON.stringify(next?.mcp) === JSON.stringify(previous?.mcp)) return;
  saveRuntime();
  void reloadMcpRuntime().catch(error => console.error("重载 MCP 失败：", error));
});

process.once("exit", () => {
  removeRuntime(runtime?.file);
  removeRuntime(runtime?.canonicalFile);
});
