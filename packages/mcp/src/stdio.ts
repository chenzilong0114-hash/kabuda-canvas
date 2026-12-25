#!/usr/bin/env node
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { z } from "zod";
import { detectLocale, msg, translate } from "@toonflow/i18n";
import { buildMcpInstructions, KABUDA_AGENT_RULES } from "./rules";

const locale = detectLocale([Intl.DateTimeFormat().resolvedOptions().locale]);
function t(strings: TemplateStringsArray, ...values: unknown[]) { return translate(msg(strings, ...values), undefined, locale); }

const runtimeFileSchema = z.object({
  pid: z.number().int().positive(),
  url: z.url(),
  token: z.string().min(1),
  port: z.number().int().positive().optional(),
});

const OFFLINE_MESSAGE = "Kabuda Canvas 尚未启动，请打开 Kabuda Canvas 后直接重试（无需刷新或重连 MCP）。";

type TargetConfig = { url: URL; token: string };
type UpstreamConnection = { client: Client; transport: StreamableHTTPClientTransport; endpoint: string; token: string };

function isPidAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException)?.code === "EPERM";
  }
}

function isLocalHostname(hostname: string): boolean {
  return ["127.0.0.1", "localhost", "[::1]", "::1"].includes(hostname);
}

function validateEndpointUrl(raw: string, requireLocal: boolean): URL | null {
  try {
    const url = new URL(raw);
    const local = isLocalHostname(url.hostname);
    if (!["http:", "https:"].includes(url.protocol) || (url.protocol === "http:" && !local)) return null;
    if (requireLocal && !local) return null;
    if (url.username || url.password) return null;
    return url;
  } catch {
    return null;
  }
}

function checkRuntimeFilePermissions(filePath: string): boolean {
  try {
    const info = statSync(filePath);
    if (!info.isFile()) return false;
    if (process.platform !== "win32" && typeof process.getuid === "function") {
      if (info.uid !== process.getuid()) return false;
      if ((info.mode & 0o077) !== 0) return false;
    }
    return true;
  } catch {
    return false;
  }
}

function readRuntimeFile(filePath: string): TargetConfig | null {
  if (!checkRuntimeFilePermissions(filePath)) return null;
  try {
    const parsed = runtimeFileSchema.safeParse(JSON.parse(readFileSync(filePath, "utf8")));
    if (!parsed.success) return null;
    if (!isPidAlive(parsed.data.pid)) return null;
    const url = validateEndpointUrl(parsed.data.url, true);
    if (!url) return null;
    return { url, token: parsed.data.token };
  } catch {
    return null;
  }
}

function readSettingsFallback(dataDir: string): TargetConfig | null {
  const settingsPath = join(dataDir, "settings.json");
  if (!existsSync(settingsPath)) return null;
  try {
    const raw = JSON.parse(readFileSync(settingsPath, "utf8")) as {
      settings?: { mcp?: { enabled?: unknown; token?: unknown; port?: unknown } };
    };
    const mcp = raw?.settings?.mcp;
    if (!mcp || mcp.enabled !== true || typeof mcp.token !== "string" || mcp.token.length < 32) return null;
    const port = typeof mcp.port === "number" && Number.isInteger(mcp.port) && mcp.port >= 1 && mcp.port <= 65535 ? mcp.port : 10588;
    const url = validateEndpointUrl(`http://127.0.0.1:${port}/mcp`, true);
    return url ? { url, token: mcp.token } : null;
  } catch {
    return null;
  }
}

function getCandidateDataDirs(runtimeArg?: string, dataDirArg?: string): string[] {
  const home = homedir();
  const raw = [
    dataDirArg?.trim(),
    runtimeArg ? dirname(resolve(runtimeArg)) : "",
    process.env.TOONFLOW_DATA_DIR?.trim(),
    join(home, "Applications", "data"),
    join(home, "Library", "Application Support", "Toonflow", "data"),
    process.env.APPDATA ? join(process.env.APPDATA, "Toonflow", "data") : "",
    join(home, ".local", "share", "Toonflow", "data"),
  ].filter((item): item is string => Boolean(item));
  return [...new Set(raw.map(item => resolve(item)))];
}

function discoverTarget(options: { url?: string; tokenEnv: string; runtime?: string; dataDir?: string }): TargetConfig | null {
  if (options.url) {
    const url = validateEndpointUrl(options.url, false);
    const token = process.env[options.tokenEnv]?.trim() || "";
    if (url && token) return { url, token };
    // 允许 --url 搭配本地 settings.json 自动读取最新 token
    if (url && isLocalHostname(url.hostname)) {
      for (const dir of getCandidateDataDirs(options.runtime, options.dataDir)) {
        const fallback = readSettingsFallback(dir);
        if (fallback) return { url, token: fallback.token };
      }
    }
    return null;
  }

  const dirs = getCandidateDataDirs(options.runtime, options.dataDir);
  // 1. 优先读取显式 --runtime（多开端口绑定时保持锁定），失效时再回退到标准别名 mcpRuntime.json
  if (options.runtime) {
    const explicit = readRuntimeFile(resolve(options.runtime));
    if (explicit) return explicit;
  }
  for (const dir of dirs) {
    const canonical = readRuntimeFile(join(dir, "mcpRuntime.json"));
    if (canonical) return canonical;
  }
  // 2. 扫描所有存活 PID 的 mcpRuntime*.json（按最新修改时间排序）
  const dynamicFiles: { path: string; mtimeMs: number }[] = [];
  for (const dir of dirs) {
    if (!existsSync(dir)) continue;
    try {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (!entry.isFile() || !/^mcpRuntime\d*\.json$/.test(entry.name)) continue;
        const fullPath = join(dir, entry.name);
        try {
          dynamicFiles.push({ path: fullPath, mtimeMs: statSync(fullPath).mtimeMs });
        } catch {}
      }
    } catch {}
  }
  dynamicFiles.sort((a, b) => b.mtimeMs - a.mtimeMs);
  for (const file of dynamicFiles) {
    const target = readRuntimeFile(file.path);
    if (target) return target;
  }
  // 3. 兜底：从 settings.json 读取默认端口与最新 token，直接尝试连接 127.0.0.1:10588
  for (const dir of dirs) {
    const fallback = readSettingsFallback(dir);
    if (fallback) return fallback;
  }
  return null;
}

function isReconnectableError(error: unknown): boolean {
  const message = error instanceof Error ? `${error.name} ${error.message}` : String(error);
  return /401|404|ECONNREFUSED|ECONNRESET|EPIPE|ETIMEDOUT|fetch failed|Session not found|会话不存在|未开启|访问凭证无效|closed|terminated|network|socket/i.test(message);
}

const standbyTools = [
  {
    name: "getAppState",
    description: "获取 Kabuda Canvas 当前运行与连接状态。若画布尚未启动，打开 Kabuda Canvas 后直接重试即可自动接通，无需刷新 MCP。",
    inputSchema: { type: "object" as const, properties: {}, additionalProperties: false },
  },
  {
    name: "getKabudaRules",
    description: "返回 Kabuda Canvas 内置操作规则（MCP 免断连、透明底 PNG / SVG / GIF 参数、52 款模型人民币选型与安全规范）。离线状态也可调用。",
    inputSchema: { type: "object" as const, properties: {}, additionalProperties: false },
  },
];

async function main() {
  const { values } = parseArgs({
    options: {
      url: { type: "string" },
      "token-env": { type: "string", default: "TOONFLOW_MCP_TOKEN" },
      runtime: { type: "string" },
      "data-dir": { type: "string" },
      rules: { type: "boolean" },
      help: { type: "boolean" },
    },
  });

  if (values.rules) {
    process.stdout.write(`${KABUDA_AGENT_RULES}\n`);
    return;
  }
  if (values.help) {
    process.stderr.write(
      `${t`Kabuda Canvas MCP 待机自愈 CLI 桥接`}\n`
      + `  toonflow-mcp [--runtime <mcpRuntime.json>] [--data-dir <data目录>]\n`
      + `  toonflow-mcp --url <http://127.0.0.1:10588/mcp> [--token-env <TOONFLOW_MCP_TOKEN>]\n`
      + `  toonflow-mcp --rules   输出 Kabuda Canvas 内置操作与选型规则\n`,
    );
    return;
  }
  if (values.url && values.runtime) {
    throw new Error("请指定 --url 或 --runtime，不能同时指定二者");
  }

  const discoveryOpts = {
    url: values.url,
    tokenEnv: values["token-env"],
    runtime: values.runtime,
    dataDir: values["data-dir"],
  };

  let upstream: UpstreamConnection | null = null;
  let connecting: Promise<UpstreamConnection | null> | null = null;
  // 客户端手里是不是还停留在待机工具表；画布上线后据此主动通知刷新
  let standbyServed = false;
  let activeServer: McpServer | null = null;

  async function closeUpstream(target = upstream) {
    if (!target) return;
    if (upstream === target) upstream = null;
    await target.transport.terminateSession().catch(() => {});
    await target.client.close().catch(() => {});
  }

  async function ensureUpstream(forceRefresh = false): Promise<UpstreamConnection | null> {
    if (forceRefresh && upstream) await closeUpstream(upstream);
    if (upstream) {
      const latest = discoverTarget(discoveryOpts);
      if (!latest || latest.url.href === upstream.endpoint && latest.token === upstream.token) {
        return upstream;
      }
      await closeUpstream(upstream);
    }
    if (connecting) return connecting;
    connecting = (async () => {
      const target = discoverTarget(discoveryOpts);
      if (!target) return null;
      const transport = new StreamableHTTPClientTransport(target.url, {
        requestInit: { headers: { Authorization: `Bearer ${target.token}`, "Accept-Language": locale } },
      });
      const client = new Client({ name: "kabuda-canvas-stdio", version: "2.10.1" });
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        await Promise.race([
          client.connect(transport, { timeout: 10_000 }),
          new Promise<never>((_, reject) => {
            timer = setTimeout(() => reject(new Error("连接 Kabuda Canvas MCP 超时")), 10_000);
          }),
        ]);
        const conn: UpstreamConnection = { client, transport, endpoint: target.url.href, token: target.token };
        upstream = conn;
        return conn;
      } catch {
        await client.close().catch(() => {});
        return null;
      } finally {
        clearTimeout(timer);
      }
    })().finally(() => {
      connecting = null;
    });
    return connecting;
  }

  async function withUpstream<T>(operation: (client: Client) => Promise<T>): Promise<{ ok: true; value: T } | { ok: false; error: unknown }> {
    let conn = await ensureUpstream(false);
    if (!conn) return { ok: false, error: new Error(OFFLINE_MESSAGE) };
    try {
      return { ok: true, value: await operation(conn.client) };
    } catch (error) {
      if (!isReconnectableError(error)) return { ok: false, error };
      conn = await ensureUpstream(true);
      if (!conn) return { ok: false, error: new Error(OFFLINE_MESSAGE) };
      try {
        return { ok: true, value: await operation(conn.client) };
      } catch (retryError) {
        await closeUpstream(conn);
        return { ok: false, error: retryError };
      }
    }
  }

  // ACT: 立即启动 stdio 桥接且永不因画布未启动而退出；客户端任意新对话始终握手成功。
  const bridge = serveStdio(() => {
    const server = new McpServer({ name: "kabuda-canvas", version: "2.10.1" }, {
      capabilities: {
        tools: { listChanged: true },
        resources: { subscribe: false, listChanged: false },
      },
      instructions: buildMcpInstructions(true),
    });
    activeServer = server;

    server.server.setRequestHandler("tools/list", async (request, context) => {
      const result = await withUpstream(client => client.listTools(request.params, { signal: context.mcpReq.signal, cacheMode: "refresh" }));
      standbyServed = !result.ok;
      if (result.ok) {
        const hasRulesTool = result.value.tools.some(item => item.name === "getKabudaRules");
        return hasRulesTool ? result.value : { ...result.value, tools: [...result.value.tools, standbyTools[1]!] };
      }
      return { tools: standbyTools };
    });

    server.server.setRequestHandler("tools/call", async (request, context) => {
      if (request.params.name === "getKabudaRules") {
        return {
          content: [{ type: "text", text: KABUDA_AGENT_RULES }],
        };
      }
      const result = await withUpstream(client => client.callTool(request.params, { signal: context.mcpReq.signal, timeout: 30 * 60_000 }));
      if (result.ok) return result.value;
      const text = isReconnectableError(result.error)
        ? OFFLINE_MESSAGE
        : (result.error instanceof Error ? result.error.message : String(result.error));
      return { isError: true, content: [{ type: "text", text }] };
    });

    server.server.setRequestHandler("resources/list", async (request, context) => {
      const result = await withUpstream(client => client.listResources(request.params, { signal: context.mcpReq.signal, cacheMode: "refresh" }));
      return result.ok ? result.value : { resources: [] };
    });

    server.server.setRequestHandler("resources/read", async (request, context) => {
      const result = await withUpstream(client => client.readResource(request.params, { signal: context.mcpReq.signal, cacheMode: "refresh" }));
      if (result.ok) return result.value;
      throw new Error(isReconnectableError(result.error) ? OFFLINE_MESSAGE : (result.error instanceof Error ? result.error.message : String(result.error)));
    });

    server.server.setRequestHandler("resources/templates/list", async (request, context) => {
      const result = await withUpstream(client => client.listResourceTemplates(request.params, { signal: context.mcpReq.signal, cacheMode: "refresh" }));
      return result.ok ? result.value : { resourceTemplates: [] };
    });

    return server;
  }, { onerror: error => console.error(error.message) });

  // ACT: AI 客户端常比画布先启动。画布上线后通知客户端重新拉取工具表，免去重启客户端。
  let probing = false;
  const watcher = setInterval(async () => {
    if (!standbyServed || !activeServer || probing || !discoverTarget(discoveryOpts)) return;
    probing = true;
    try {
      if (await ensureUpstream(false)) {
        standbyServed = false;
        activeServer.sendToolListChanged();
      }
    } catch (error) {
      console.error(error instanceof Error ? error.message : String(error));
    } finally {
      probing = false;
    }
  }, 2_000);
  watcher.unref();

  const close = async () => {
    clearInterval(watcher);
    await bridge.close().catch(() => {});
    await closeUpstream();
  };
  process.stdin.once("end", () => void close());
  process.once("SIGINT", () => void close());
  process.once("SIGTERM", () => void close());
}

main().catch(error => {
  console.error(translate(error instanceof Error ? error.message : String(error), undefined, locale));
  process.exitCode = 1;
});
