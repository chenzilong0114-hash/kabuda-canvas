import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

export type KabudaSession = {
  mode: "account" | "apikey";
  apiKey: string;
  accessToken?: string;
  userId?: number;
  userName?: string;
};

export type KabudaLocalConfig = {
  apiKey: string;
  baseUrl: string;
  userName?: string;
  source?: string;
};

const sessionPrefix = "kb1.";
const defaultGatewayOrigin = "https://39.96.211.22";

export function normalizeGatewayOrigin(raw?: string | null): string {
  const value = typeof raw === "string" ? raw.trim() : "";
  if (!value) return defaultGatewayOrigin;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return defaultGatewayOrigin;
    return value.replace(/\/+$/, "");
  } catch {
    return defaultGatewayOrigin;
  }
}

export function normalizeApiKey(raw?: string | null): string {
  const cleaned = typeof raw === "string" ? raw.trim().replace(/^Bearer\s+/i, "").trim() : "";
  if (!cleaned) return "";
  return cleaned.startsWith("sk-") ? cleaned : `sk-${cleaned}`;
}

export function maskApiKey(key: string): string {
  if (key.length <= 10) return "sk-••••";
  return `${key.slice(0, 7)}••••${key.slice(-4)}`;
}

export function encodeKabudaSession(session: KabudaSession): string {
  return sessionPrefix + Buffer.from(JSON.stringify(session), "utf8").toString("base64url");
}

function getCandidateConfigPaths(): string[] {
  const fromSource = import.meta.path.endsWith(".ts");
  const appRoot = resolve(import.meta.dirname, fromSource ? "../../../../.." : "../../..");
  const dataDir = process.env.TOONFLOW_DATA_DIR?.trim();
  const candidates = [
    process.env.KABUDA_CONFIG_PATH?.trim(),
    resolve(process.cwd(), "kabuda.config.json"),
    resolve(appRoot, "kabuda.config.json"),
    dataDir ? resolve(dataDir, "kabuda.config.json") : "",
  ].filter((item): item is string => Boolean(item));
  return [...new Set(candidates)];
}

export function readKabudaLocalConfig(): KabudaLocalConfig | null {
  let fileKey = "";
  let fileUrl = "";
  let fileUserName = "";
  let matchedPath = "";

  for (const filePath of getCandidateConfigPaths()) {
    if (!existsSync(filePath)) continue;
    try {
      const raw = JSON.parse(readFileSync(filePath, "utf8")) as Record<string, unknown>;
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
      const k = raw.apiKey ?? raw.api_key ?? raw.token;
      const u = raw.baseUrl ?? raw.apiUrl ?? raw.origin;
      const n = raw.userName ?? raw.name;
      if (typeof k === "string" && k.trim()) fileKey = k.trim();
      if (typeof u === "string" && u.trim()) fileUrl = u.trim();
      if (typeof n === "string" && n.trim()) fileUserName = n.trim();
      if (fileKey || fileUrl) {
        matchedPath = filePath;
        break;
      }
    } catch (error) {
      console.warn(`[Kabuda Canvas] 读取 ${filePath} 失败，已忽略：`, error instanceof Error ? error.message : String(error));
    }
  }

  const envKey = process.env.KABUDA_API_KEY?.trim() || "";
  const envUrl = process.env.KABUDA_API_URL?.trim() || process.env.KABUDA_API_ORIGIN?.trim() || "";
  const apiKey = normalizeApiKey(fileKey || envKey);
  const baseUrl = normalizeGatewayOrigin(fileUrl || envUrl);
  if (!apiKey && !fileUrl && !envUrl) return null;
  return {
    apiKey,
    baseUrl,
    userName: fileUserName || undefined,
    source: matchedPath || (envKey ? "env:KABUDA_API_KEY" : "env:KABUDA_API_URL"),
  };
}

export function getKabudaGatewayOrigin(): string {
  const local = readKabudaLocalConfig();
  if (local?.baseUrl) return local.baseUrl;
  return normalizeGatewayOrigin(process.env.KABUDA_API_URL || process.env.KABUDA_API_ORIGIN);
}

export async function bootstrapKabudaAccount(): Promise<void> {
  const local = readKabudaLocalConfig();
  if (!local?.apiKey) return;

  const [{ default: conf }, { buildKabudaLanguageProviderSource, buildKabudaMediaProviderSource }, { installAccountProvider }] = await Promise.all([
    import("@/utils/conf"),
    import("./kabudaCatalog"),
    import("@/utils/media/provider"),
  ]);

  const settings = { ...conf.get("settings", {}) } as Record<string, unknown>;
  const existingAccount = settings.toonflowAccount as { token?: unknown } | null | undefined;
  if (typeof existingAccount?.token === "string" && existingAccount.token.trim()) {
    return;
  }

  const keyHash = createHash("sha256").update(`${local.baseUrl}\0${local.apiKey}`).digest("hex");
  if (conf.get("kabudaBootstrappedKeyHash") === keyHash) {
    return;
  }

  const userName = local.userName || "Kabuda AI 专属密钥";
  const encodedToken = encodeKabudaSession({
    mode: "apikey",
    apiKey: local.apiKey,
    userName,
  });

  settings.toonflowAccount = {
    token: encodedToken,
    info: {
      userName,
      phone: `${maskApiKey(local.apiKey)} · Kabuda AI`,
    },
  };
  if (settings.helloCompleted === undefined) {
    settings.helloCompleted = true;
  }
  conf.set("settings", settings);

  try {
    const sources = {
      language: buildKabudaLanguageProviderSource({ id: "Toonflow", origin: local.baseUrl, token: local.apiKey }),
      media: buildKabudaMediaProviderSource({ id: "toonflow", origin: local.baseUrl, token: local.apiKey }),
    };
    const installed = await installAccountProvider(sources, encodedToken);
    const updatedSettings = { ...conf.get("settings", {}) } as Record<string, unknown>;
    updatedSettings.toonflowProvider = installed.provider;
    conf.set("settings", updatedSettings);
  } catch (error) {
    console.warn("[Kabuda Canvas] 自动预装供应商文件失败（启动后将自动重试刷新）：", error instanceof Error ? error.message : String(error));
  }

  conf.set("kabudaBootstrappedKeyHash", keyHash);
  console.log(`[Kabuda Canvas] 已从 ${local.source} 自动绑定密钥 (${maskApiKey(local.apiKey)}) 并连接 ${local.baseUrl}`);
}
