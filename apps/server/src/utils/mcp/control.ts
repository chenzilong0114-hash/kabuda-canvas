import { timingSafeEqual } from "node:crypto";
import type { Request, Response } from "express";
import { z } from "zod";
import { canvasOperations } from "@toonflow/tool-canvas/runtime";
import conf from "@/utils/conf";
import { isMobileLinkRequest } from "@/utils/mobileLink";
import { getRuntimePlatform } from "@/lib/platform";

export const controlStateSchema = z.object({
  directory: z.string().max(4096).nullable(),
  canvasId: z.string().max(256).nullable(),
  canvasIds: z.array(z.string().min(1).max(256)).max(10000).optional(),
  panel: z.string().max(32),
  projectList: z.array(z.object({ directory: z.string().max(4096), name: z.string().max(256), lastOpenedAt: z.number() })).max(1000),
  tools: z.array(z.object({
    nodeId: z.string().max(256), name: z.templateLiteral(["node:", z.string()]), nodeLabel: z.string().max(200).optional(),
    description: z.string().max(4000), parameters: z.record(z.string(), z.json()),
  })).max(10000),
}).passthrough();

type ControlState = z.infer<typeof controlStateSchema>;
type ControlResult = { result?: unknown; error?: string };
type Connection = {
  id: string;
  state: ControlState;
  revision: number;
  response: Response;
  signal: AbortSignal;
  close(): void;
  pending: Map<string, { parallel: boolean; finish(result: ControlResult): void }>;
  queueWaiters: Set<() => void>;
};
// ACT: 控制连接只属于当前单进程，重连重新注册，不持久化运行中的命令。
const connections = new Map<string, Connection>();
const connectionWaiters = new Set<() => void>();

function notifyConnectionChange() {
  for (const notify of [...connectionWaiters]) notify();
}

function notifyQueueWaiters(connection: Connection) {
  for (const notify of [...connection.queueWaiters]) notify();
}

export function getMcpSettings() {
  const value = conf.get("settings", {}).mcp as { enabled?: unknown; token?: unknown; port?: unknown } | undefined;
  return {
    enabled: value?.enabled === true,
    token: typeof value?.token === "string" ? value.token : "",
    port: typeof value?.port === "number" && Number.isInteger(value.port) && value.port >= 1 && value.port <= 65535 ? value.port : 10588,
  };
}

function allowedHost(req: Request) {
  return req.res?.locals.multiTenantWeb === true || isMobileLinkRequest(req) || !getRuntimePlatform().requiresLocalHost || ["localhost", "127.0.0.1", "[::1]"].includes(req.hostname);
}

export function getAppOrigin(req: Request) {
  const source = req.get("origin") ?? req.get("referer");
  if (!source || !allowedHost(req)) throw Object.assign(new Error("只允许卡布达画布页面访问控制连接"), { status: 403 });
  let url: URL;
  try { url = new URL(source); }
  catch { throw Object.assign(new Error("页面来源无效"), { status: 403 }); }
  if (!["http:", "https:"].includes(url.protocol) || url.host !== req.get("host")) throw Object.assign(new Error("页面来源与服务地址不一致"), { status: 403 });
  return url.origin;
}

export function authorizeMcp(req: Request) {
  const { enabled, token } = getMcpSettings();
  if (!enabled || token.length < 32 || !allowedHost(req)) return false;
  const actual = Buffer.from(req.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${token}`);
  if (req.get("origin")) {
    try { getAppOrigin(req); } catch { return false; }
  }
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function assertAppRequest(req: Request) {
  getAppOrigin(req);
  if (req.get("x-toonflow-workspace") !== "1") throw Object.assign(new Error("只允许 Toonflow 页面访问控制连接"), { status: 403 });
}

export function assertControlRequest(req: Request) {
  assertAppRequest(req);
  if (!authorizeMcp(req)) throw Object.assign(new Error("MCP 未开启或访问凭证无效"), { status: 403 });
}

export function listConnections() {
  return [...connections.values()].map(({ id, state }) => ({ id, state }));
}

export function getConnection(id?: string, directory?: string) {
  if (id) {
    const connection = connections.get(id);
    if (!connection) throw new Error("卡布达画布页面已断开，请重新调用 getAppState");
    return connection;
  }
  const matches = [...connections.values()].filter(item => !directory || item.state.directory === directory);
  if (matches.length > 1) throw new Error("存在多个卡布达画布页面，请用 target.connectionId 指定操作目标");
  return matches[0];
}

function tryResolveConnection(id?: string, directory?: string, allowSoleFallback = false): { found: true; connection?: Connection } | { found: false } {
  if (id) {
    const exact = connections.get(id);
    if (exact) return { found: true, connection: exact };
    if (allowSoleFallback && connections.size === 1) {
      const [sole] = connections.values();
      if (sole && (!directory || !sole.state.directory || sole.state.directory === directory)) {
        return { found: true, connection: sole };
      }
    }
    return { found: false };
  }
  const matches = [...connections.values()].filter(item => !directory || item.state.directory === directory);
  if (matches.length > 1) throw new Error("存在多个卡布达画布页面，请用 target.connectionId 指定操作目标");
  if (matches.length === 1) return { found: true, connection: matches[0] };
  return { found: false };
}

/** 等待短暂断线重连（最多 3.5 秒），并在仅存在唯一窗口时自动回退到该活跃连接。 */
export async function waitForConnection(id?: string, directory?: string, signal?: AbortSignal, timeoutMs = 3500): Promise<Connection | undefined> {
  signal?.throwIfAborted();
  const immediate = tryResolveConnection(id, directory, true);
  if (immediate.found) return immediate.connection;
  if (timeoutMs <= 0) {
    if (id) throw new Error("卡布达画布页面已断开，请重新调用 getAppState");
    return undefined;
  }
  return new Promise<Connection | undefined>((resolve, reject) => {
    const onChange = () => {
      try {
        const next = tryResolveConnection(id, directory, true);
        if (next.found) {
          cleanup();
          resolve(next.connection);
        }
      } catch (error) {
        cleanup();
        reject(error);
      }
    };
    const onAbort = () => {
      cleanup();
      reject(signal?.reason ?? new Error("操作已取消"));
    };
    const timer = setTimeout(() => {
      cleanup();
      try {
        const finalCheck = tryResolveConnection(id, directory, true);
        if (finalCheck.found) resolve(finalCheck.connection);
        else if (id) reject(new Error("卡布达画布页面已断开，请重新调用 getAppState"));
        else resolve(undefined);
      } catch (error) {
        reject(error);
      }
    }, timeoutMs);
    const cleanup = () => {
      clearTimeout(timer);
      connectionWaiters.delete(onChange);
      signal?.removeEventListener("abort", onAbort);
    };
    connectionWaiters.add(onChange);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export function connectControl(id: string, response: Response) {
  // ACT: 同一标签页软刷新重连时会复用 sessionStorage connectionId；平滑替换旧连接而不是返回 409。
  const previous = connections.get(id);
  if (previous) previous.close();

  const lifetime = new AbortController();
  const heartbeat = setInterval(() => {
    if (!response.destroyed && !response.writableEnded) response.write(": keepalive\n\n");
  }, 20000);
  const socket = response.socket;
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    clearInterval(heartbeat);
    response.off("close", close);
    socket?.off("close", close);
    if (connections.get(id) === connection) connections.delete(id);
    for (const call of connection.pending.values()) call.finish({ error: "卡布达画布页面已断开，操作已取消" });
    notifyQueueWaiters(connection);
    lifetime.abort(new Error("卡布达画布页面已断开，操作已取消"));
    if (!response.destroyed && !response.writableEnded) response.end();
  };
  const connection: Connection = {
    id, response, signal: lifetime.signal, close, revision: 0,
    pending: new Map(), queueWaiters: new Set(),
    state: { directory: null, canvasId: null, panel: "home", projectList: [], tools: [] },
  };
  response.set({ "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" });
  response.flushHeaders();
  connections.set(id, connection);
  response.write(`data: ${JSON.stringify({ type: "ready" })}\n\n`);
  response.once("close", close);
  socket?.once("close", close);
  notifyConnectionChange();
}

export function updateControlState(id: string, revision: number, state: ControlState) {
  const connection = getConnection(id)!;
  if (revision <= connection.revision) return;
  connection.revision = revision;
  connection.state = state;
  notifyConnectionChange();
}

export function finishControlCall(connectionId: string, callId: string, result: ControlResult) {
  const connection = getConnection(connectionId)!;
  const call = connection.pending.get(callId);
  if (!call) throw Object.assign(new Error("控制命令已取消或不存在"), { status: 404 });
  call.finish(result);
}

function hasControlConflict(connection: Connection, parallel: boolean): boolean {
  return connection.pending.size > 0 && (!parallel || [...connection.pending.values()].some(call => !call.parallel));
}

function waitOneControlTurn(connection: Connection, signal: AbortSignal, remainingMs: number): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const wake = () => { cleanup(); resolve(); };
    const onAbort = () => { cleanup(); reject(signal.aborted ? signal.reason : connection.signal.reason); };
    const timer = setTimeout(() => { cleanup(); resolve(); }, remainingMs);
    const cleanup = () => {
      clearTimeout(timer);
      connection.queueWaiters.delete(wake);
      signal.removeEventListener("abort", onAbort);
      connection.signal.removeEventListener("abort", onAbort);
    };
    connection.queueWaiters.add(wake);
    signal.addEventListener("abort", onAbort, { once: true });
    connection.signal.addEventListener("abort", onAbort, { once: true });
  });
}

export async function callControl(connectionId: string, name: string, args: Record<string, unknown>, signal: AbortSignal, directory?: string, canvasId?: string) {
  signal.throwIfAborted();
  const connection = await waitForConnection(connectionId, directory, signal);
  if (!connection) throw new Error("请先打开卡布达画布桌面或网页");
  const canvasOperation = canvasOperations.some(operation => operation.name === name);
  const parallel = canvasOperation && !["addCanvas", "switchCanvas", "renameCanvas"].includes(name);
  // ACT: 画布实例负责各自排队；切换、重命名及应用操作在冲突时才 await 排队，循环退出到 pending.set 间无 microtask 间隙。
  const deadline = Date.now() + 15_000;
  while (hasControlConflict(connection, parallel)) {
    signal.throwIfAborted();
    connection.signal.throwIfAborted();
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw new Error("此页面正在执行另一条控制命令，请等待完成");
    await waitOneControlTurn(connection, signal, remaining);
  }
  signal.throwIfAborted();
  connection.signal.throwIfAborted();
  if (directory && connection.state.directory !== directory) throw new Error("工作区已切换，请重新调用 getAppState");
  if (canvasOperation) canvasId = name !== "switchCanvas" && typeof args.canvasId === "string" ? args.canvasId : canvasId ?? connection.state.canvasId ?? undefined;
  const callId = crypto.randomUUID();
  return new Promise<unknown>((resolve, reject) => {
    const finish = ({ result, error }: ControlResult) => {
      if (!connection.pending.delete(callId)) return;
      clearTimeout(timer);
      signal.removeEventListener("abort", abort);
      notifyQueueWaiters(connection);
      if (error !== undefined) reject(new Error(error));
      else resolve(result);
    };
    const abort = () => {
      try { if (!connection.response.destroyed) connection.response.write(`data: ${JSON.stringify({ type: "cancel", callId })}\n\n`); }
      catch (error) { finish({ error: error instanceof Error ? error.message : "发送取消命令失败" }); return; }
      finish({ error: "控制命令已取消或超时" });
    };
    // ACT: A2A/MCP 的转写与 Agent 共用浏览器 ASR 超时，避免长音频在两分钟时被截断。
    const timer = name === "transcribeAudio" ? undefined : setTimeout(abort, name === "developPlugin" ? 360000 : 120000);
    connection.pending.set(callId, { parallel, finish });
    signal.addEventListener("abort", abort, { once: true });
    try { connection.response.write(`data: ${JSON.stringify({ type: "call", callId, name, args, directory, canvasId })}\n\n`); }
    catch (error) { finish({ error: error instanceof Error ? error.message : "发送控制命令失败" }); }
  });
}

for (const key of ["settings.mcp.enabled", "settings.mcp.token"] as const) conf.onDidChange(key, () => {
  for (const connection of [...connections.values()]) connection.close();
  connections.clear();
});
