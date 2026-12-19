import { CallToolResultSchema } from "@modelcontextprotocol/core";
import { NodeStreamableHTTPServerTransport } from "@modelcontextprotocol/node";
import { fromJsonSchema, McpServer, ProtocolError, ProtocolErrorCode } from "@modelcontextprotocol/server";
import type { CallToolResult, ReadResourceResult, Resource } from "@modelcontextprotocol/server";
import { Router } from "express";
import type { Request, Response } from "express";
import type { MessageDescriptor } from "@toonflow/i18n";
import { detectLocale, msg, translate } from "@toonflow/i18n";
import { buildMcpInstructions, KABUDA_AGENT_RULES } from "./rules";

export type { ReadResourceResult, Resource } from "@modelcontextprotocol/server";
export { buildMcpInstructions, KABUDA_AGENT_RULES } from "./rules";

export type McpTool = {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  execute(args: Record<string, unknown>, signal: AbortSignal): Promise<unknown>;
};

export type McpOptions = {
  getTools(): Promise<McpTool[]>;
  authorize(request: Request): boolean | Promise<boolean>;
  runInRequest?<T>(request: Request, operation: () => T): T;
  translate?(message: string | MessageDescriptor): string;
  translateError?(error: unknown): string;
  resources?: {
    list(signal: AbortSignal): Promise<Resource[]>;
    read(uri: string, signal: AbortSignal): Promise<ReadResourceResult>;
  };
};

function toToolResult(value: unknown): CallToolResult {
  const data = JSON.parse(JSON.stringify(value ?? null));
  if (data && Array.isArray(data.content)) {
    const result = CallToolResultSchema.parse(data);
    return {
      content: result.content,
      structuredContent: result.structuredContent ?? (data.details === undefined ? undefined : { details: data.details }),
      isError: result.isError,
    };
  }
  return {
    content: [{ type: "text", text: typeof data === "string" ? data : JSON.stringify(data) }],
    structuredContent: data && typeof data === "object" && !Array.isArray(data) ? data : { result: data },
  };
}

export function createMcpRouter(options: McpOptions) {
  const translateMessage = options.translate ?? ((message: string | MessageDescriptor) => translate(message, undefined,
    detectLocale([Intl.DateTimeFormat().resolvedOptions().locale])));
  const translateError = options.translateError ?? ((error: unknown) => translateMessage(error instanceof Error ? error.message : String(error)));
  const createServer = () => {
    const resources = options.resources;
    const server = new McpServer({ name: "kabuda-canvas", version: "2.10.1" }, {
      capabilities: { tools: { listChanged: false }, ...(resources ? { resources: { subscribe: false, listChanged: false } } : {}) },
      instructions: buildMcpInstructions(Boolean(resources)),
    });
    if (resources) {
      server.server.setRequestHandler("resources/list", async (_request, context) => ({ resources: await resources.list(context.mcpReq.signal) }));
      server.server.setRequestHandler("resources/read", async (request, context) => {
        try { return await resources.read(request.params.uri, context.mcpReq.signal); }
        catch (error) {
          const failure = error as { status?: number; code?: string } | null;
          const message = translateError(error);
          if (failure?.status === 404 || failure?.code === "ENOENT") throw new ProtocolError(ProtocolErrorCode.ResourceNotFound, message);
          if (failure?.status === 400 || error instanceof URIError) throw new ProtocolError(ProtocolErrorCode.InvalidParams, message);
          throw error;
        }
      });
      server.server.setRequestHandler("resources/templates/list", async () => ({ resourceTemplates: [] }));
    }
    server.server.setRequestHandler("tools/list", async () => ({
      tools: (await options.getTools()).map(tool => ({ name: tool.name, description: tool.description, inputSchema: { ...tool.inputSchema, type: "object" as const } })),
    }));
    server.server.setRequestHandler("tools/call", async (request, context) => {
      const tool = (await options.getTools()).find(item => item.name === request.params.name);
      if (!tool) throw new ProtocolError(ProtocolErrorCode.InvalidParams, translateMessage(msg`工具不存在或已停用：${request.params.name}`));
      try {
        const parsed = await fromJsonSchema<Record<string, unknown>>(tool.inputSchema)["~standard"].validate(request.params.arguments ?? {});
        if (parsed.issues) throw new Error(parsed.issues.map(issue => issue.message).join("；"));
        return toToolResult(await tool.execute(parsed.value, context.mcpReq.signal));
      } catch (error) {
        return { isError: true, content: [{ type: "text", text: translateError(error) }] };
      }
    });
    return server;
  };

  // ACT: 无状态 Streamable HTTP——永不因旧 Mcp-Session-Id 返回 404，彻底消除新对话与重启断连。
  const activeTransports = new Set<NodeStreamableHTTPServerTransport>();
  const sseStreams = new Set<{ response: Response; close(): void }>();
  const router = Router();
  router.use((request, response) => (options.runInRequest ?? ((_request, operation) => operation()))(request, async () => {
    try {
      if (!await options.authorize(request)) {
        response.setHeader("WWW-Authenticate", 'Bearer realm="Kabuda Canvas"');
        response.status(401).json({ jsonrpc: "2.0", id: null, error: { code: -32001, message: translateMessage("MCP 未开启或访问凭证无效") } });
        return;
      }

      if (request.method === "DELETE") {
        // 幂等响应会话终止，永不返回 404。
        response.status(200).json({ ok: true });
        return;
      }

      if (request.method === "GET") {
        const accept = request.get("accept") ?? "";
        if (accept.includes("text/event-stream")) {
          response.set({
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache, no-transform",
            Connection: "keep-alive",
            "X-Accel-Buffering": "no",
          });
          response.flushHeaders();
          response.write(": connected\n\n");
          const heartbeat = setInterval(() => {
            if (!response.destroyed && !response.writableEnded) response.write(": keepalive\n\n");
          }, 25_000);
          const entry = {
            response,
            close() {
              clearInterval(heartbeat);
              sseStreams.delete(entry);
              response.off("close", entry.close);
              response.socket?.off("close", entry.close);
              if (!response.destroyed && !response.writableEnded) response.end();
            },
          };
          sseStreams.add(entry);
          response.once("close", entry.close);
          response.socket?.once("close", entry.close);
          return;
        }
        response.status(200).json({
          ok: true,
          server: "kabuda-canvas",
          version: "2.10.1",
          transport: "streamable-http",
          stateless: true,
        });
        return;
      }

      if (request.method !== "POST") {
        response.setHeader("Allow", "GET, POST, DELETE");
        response.status(405).json({ jsonrpc: "2.0", id: null, error: { code: -32000, message: "Method not allowed." } });
        return;
      }

      // 兼容仅传 Accept: application/json 或省略 Accept 的轻量 HTTP 客户端，同时忽略任意旧 Mcp-Session-Id。
      const accept = String(request.headers.accept ?? "");
      if (!accept.includes("application/json") || !accept.includes("text/event-stream")) {
        const normalizedAccept = "application/json, text/event-stream";
        request.headers.accept = normalizedAccept;
        if (Array.isArray(request.rawHeaders)) {
          let replaced = false;
          for (let i = 0; i < request.rawHeaders.length - 1; i += 2) {
            if (request.rawHeaders[i]?.toLowerCase() === "accept") {
              request.rawHeaders[i + 1] = normalizedAccept;
              replaced = true;
            }
          }
          if (!replaced) request.rawHeaders.push("Accept", normalizedAccept);
        }
      }
      if ("mcp-session-id" in request.headers) delete request.headers["mcp-session-id"];
      if (Array.isArray(request.rawHeaders)) {
        const filtered: string[] = [];
        for (let i = 0; i < request.rawHeaders.length - 1; i += 2) {
          if (request.rawHeaders[i]?.toLowerCase() === "mcp-session-id") continue;
          filtered.push(request.rawHeaders[i]!, request.rawHeaders[i + 1]!);
        }
        request.rawHeaders.splice(0, request.rawHeaders.length, ...filtered);
      }

      const server = createServer();
      const transport = new NodeStreamableHTTPServerTransport({
        sessionIdGenerator: undefined,
        enableJsonResponse: true,
      });
      activeTransports.add(transport);
      const onClientAbort = () => {
        if (!response.writableEnded) {
          void transport.close().catch(() => {});
          void server.close().catch(() => {});
        }
      };
      response.once("close", onClientAbort);
      try {
        await server.connect(transport);
        await transport.handleRequest(request, response, request.body);
      } finally {
        response.off("close", onClientAbort);
        activeTransports.delete(transport);
        await transport.close().catch(() => {});
        await server.close().catch(() => {});
      }
    } catch (error) {
      if (response.headersSent) {
        if (!response.writableEnded) response.end();
        return;
      }
      console.error(error);
      response.status(500).json({ jsonrpc: "2.0", id: null, error: { code: -32603, message: translateError(error) } });
    }
  }));
  return Object.assign(router, {
    close: async () => {
      for (const stream of [...sseStreams]) stream.close();
      await Promise.all([...activeTransports].map(transport => transport.close().catch(() => {})));
    },
  });
}
