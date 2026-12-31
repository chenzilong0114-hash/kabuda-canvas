import type { Express, Request } from "express";
import conf from "@/utils/conf";
import { getRuntimePlatform } from "@/lib/platform";
import {
  KABUDA_CATALOG_VERSION,
  getActiveKabudaCatalogVersion,
  getKabudaLocalModelIds,
  hotRefreshInstalledKabudaAccountProvider,
  kabudaStudioUrl,
} from "@/utils/channel/kabudaCatalog";
import { getKabudaGatewayOrigin } from "@/utils/channel/kabudaBootstrap";
import { checkDesktopUpdate, isValidUpdateUrl } from "@/utils/desktop";
import type { DesktopRuntime } from "@/types/desktop";
import type {
  McpUpdateSummary,
  SystemUpdateDownloads,
  SystemUpdateSnapshot,
  SystemUpdateSource,
} from "@/types/update";

const CACHE_TTL_MS = 30 * 60 * 1000;
const BOOT_PROBE_DELAY_MS = 8_000;
const PERIODIC_PROBE_INTERVAL_MS = 6 * 60 * 60 * 1000;
const MANIFEST_TIMEOUT_MS = 6_000;
const PRICING_TIMEOUT_MS = 4_000;
const MAX_MANIFEST_BYTES = 256 * 1024;
const MAX_NEW_MODELS = 20;

const GITHUB_RELEASE_API_URL = "https://api.github.com/repos/chenzilong0114-hash/kabuda-canvas/releases/latest";
const GITHUB_RAW_PACKAGE_URL = "https://raw.githubusercontent.com/chenzilong0114-hash/kabuda-canvas/main/package.json";
const GITHUB_REPO_URL = "https://github.com/chenzilong0114-hash/kabuda-canvas";

const DEFAULT_AGENT_UPGRADE_PROMPT =
  "请帮我把本机 Kabuda Canvas 升级到最新版本：先从 https://github.com/chenzilong0114-hash/kabuda-canvas（或国内镜像 https://czl88api.top/downloads/kabuda-canvas-source.tar.gz）拉取最新源码，保留现有 data/ 目录、登录态与 MCP Token，重新构建并重启 Kabuda Canvas，完成后验证 MCP 10588 端口和最新模型列表。";

const SEMVER_PATTERN = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/;

type ParsedManifest = {
  version: string;
  releaseDate: string;
  catalogVersion: string;
  modelCount: number | null;
  models: string[] | null;
  highlights: string[];
  downloads: SystemUpdateDownloads;
  agentUpgradePrompt: string;
};

type ProbeCandidate = {
  kind: "manifest" | "github-release" | "github-package";
  url: string;
  source: SystemUpdateSource;
  sourceLabel: string;
};

let boundApp: Express | undefined;
let cachedVersion: string = KABUDA_CATALOG_VERSION;
let cachedRuntimeMode: "desktop" | "dev" | "web" = getRuntimePlatform().development ? "dev" : "web";
let cachedProbe: { configKey: string; expiresAt: number; snapshot: SystemUpdateSnapshot } | undefined;
let inFlightProbe: Promise<SystemUpdateSnapshot> | undefined;
let bootTimer: ReturnType<typeof setTimeout> | undefined;
let periodicTimer: ReturnType<typeof setInterval> | undefined;

export function normalizeSemver(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const cleaned = raw.trim().replace(/^[vV]/, "");
  return SEMVER_PATTERN.test(cleaned) ? cleaned : "";
}

export function compareSemver(leftRaw: string, rightRaw: string): number {
  const left = normalizeSemver(leftRaw);
  const right = normalizeSemver(rightRaw);
  if (!left || !right) return 0;
  try {
    return Bun.semver.order(left, right);
  } catch {
    const lm = SEMVER_PATTERN.exec(left);
    const rm = SEMVER_PATTERN.exec(right);
    if (!lm || !rm) return 0;
    for (let i = 1; i <= 3; i++) {
      const diff = Number(lm[i]) - Number(rm[i]);
      if (diff !== 0) return diff > 0 ? 1 : -1;
    }
    const lPre = lm[4] ?? "";
    const rPre = rm[4] ?? "";
    if (!lPre && rPre) return 1;
    if (lPre && !rPre) return -1;
    return lPre.localeCompare(rPre);
  }
}

function safeHttpUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 2048 || !URL.canParse(trimmed)) return null;
  const parsed = new URL(trimmed);
  if ((parsed.protocol !== "http:" && parsed.protocol !== "https:") || parsed.username || parsed.password) return null;
  return trimmed;
}

function defaultDownloads(origin = getKabudaGatewayOrigin()): SystemUpdateDownloads {
  const cleanOrigin = origin.replace(/\/+$/, "");
  return {
    macosArm64: null,
    windows: null,
    sourceTarball: `${cleanOrigin}/downloads/kabuda-canvas-source.tar.gz`,
    sourceZip: `${cleanOrigin}/downloads/kabuda-canvas-source.zip`,
    portalUrl: `${cleanOrigin}/`,
    githubReleaseUrl: GITHUB_REPO_URL,
  };
}

function getSettingsUpdateConfig() {
  const settings = conf.get("settings", {}) as Record<string, unknown>;
  const autoCheckUpdate = settings.autoCheckUpdate !== false;
  const ignoredUpdateVersion = typeof settings.ignoredUpdateVersion === "string"
    ? normalizeSemver(settings.ignoredUpdateVersion) || settings.ignoredUpdateVersion.trim().slice(0, 64)
    : "";
  const desktopUpdateSource = settings.desktopUpdateSource === "custom"
    ? "custom"
    : settings.desktopUpdateSource === "github"
      ? "github"
      : "official";
  const desktopUpdateCustomUrl = typeof settings.desktopUpdateCustomUrl === "string"
    ? settings.desktopUpdateCustomUrl.trim()
    : "";
  return { autoCheckUpdate, ignoredUpdateVersion, desktopUpdateSource, desktopUpdateCustomUrl };
}

function getProbeConfigKey(): string {
  const envUrl = process.env.KABUDA_UPDATE_MANIFEST_URL?.trim() || "";
  const cfg = getSettingsUpdateConfig();
  return JSON.stringify([envUrl, cfg.desktopUpdateSource, cfg.desktopUpdateCustomUrl, getKabudaGatewayOrigin()]);
}

function defaultSourceInfo(): { source: SystemUpdateSource; sourceLabel: string } {
  if (process.env.KABUDA_UPDATE_MANIFEST_URL?.trim()) {
    return { source: "env", sourceLabel: "测试更新源" };
  }
  const cfg = getSettingsUpdateConfig();
  if (cfg.desktopUpdateSource === "custom" && isValidUpdateUrl(cfg.desktopUpdateCustomUrl)) {
    return { source: "custom", sourceLabel: "自定义源" };
  }
  if (cfg.desktopUpdateSource === "github") {
    return { source: "github", sourceLabel: "GitHub 源" };
  }
  return { source: "official", sourceLabel: "官方国内直连" };
}

async function resolveRuntimeIdentity(): Promise<{
  version: string;
  runtimeMode: "desktop" | "dev" | "web";
  canNativeInstall: boolean;
}> {
  const desktop = boundApp?.locals?.desktop as DesktopRuntime | undefined;
  if (desktop?.updater) {
    try {
      const local = await desktop.updater.getLocalInfo();
      const version = normalizeSemver(local?.version) || normalizeSemver(boundApp?.locals?.appVersion) || KABUDA_CATALOG_VERSION;
      const runtimeMode = local?.channel === "dev" ? "dev" : "desktop";
      const updateInfo = desktop.updater.updateInfo();
      const canNativeInstall = runtimeMode === "desktop"
        && typeof desktop.updater.downloadUpdate === "function"
        && typeof desktop.updater.applyUpdate === "function"
        && Boolean(updateInfo?.updateAvailable && updateInfo?.canUpdate !== false);
      cachedVersion = version;
      cachedRuntimeMode = runtimeMode;
      return { version, runtimeMode, canNativeInstall };
    } catch {
      // Fall back to app.locals.appVersion when desktop version.json is unavailable.
    }
  }
  const version = normalizeSemver(boundApp?.locals?.appVersion) || cachedVersion || KABUDA_CATALOG_VERSION;
  const runtimeMode = getRuntimePlatform().development ? "dev" : "web";
  cachedVersion = version;
  cachedRuntimeMode = runtimeMode;
  return { version, runtimeMode, canNativeInstall: false };
}

function hydrateSnapshot(base: SystemUpdateSnapshot): SystemUpdateSnapshot {
  const cfg = getSettingsUpdateConfig();
  const ignored = Boolean(
    base.updateAvailable
    && base.latestVersion
    && cfg.ignoredUpdateVersion
    && normalizeSemver(cfg.ignoredUpdateVersion) === normalizeSemver(base.latestVersion),
  );
  return {
    ...base,
    autoCheckUpdate: cfg.autoCheckUpdate,
    ignoredUpdateVersion: cfg.ignoredUpdateVersion,
    ignored,
  };
}

function buildIdleSnapshot(version: string, runtimeMode: "desktop" | "dev" | "web", canNativeInstall: boolean): SystemUpdateSnapshot {
  const localIds = getKabudaLocalModelIds();
  const sourceInfo = defaultSourceInfo();
  return hydrateSnapshot({
    status: "idle",
    currentVersion: version,
    latestVersion: "",
    updateAvailable: false,
    ignored: false,
    ignoredUpdateVersion: "",
    autoCheckUpdate: true,
    source: sourceInfo.source,
    sourceLabel: sourceInfo.sourceLabel,
    checkedAt: null,
    releaseDate: "",
    highlights: [],
    downloads: defaultDownloads(),
    agentUpgradePrompt: DEFAULT_AGENT_UPGRADE_PROMPT,
    catalogUpdateAvailable: false,
    localCatalogVersion: getActiveKabudaCatalogVersion(),
    localModelCount: localIds.length,
    remoteModelCount: null,
    remoteCatalogVersion: "",
    newModels: [],
    canNativeInstall,
    runtimeMode,
    error: "",
  });
}

async function fetchJsonStrict(url: string, timeoutMs: number): Promise<unknown> {
  const parsedUrl = safeHttpUrl(url);
  if (!parsedUrl) throw new Error("更新地址无效，仅支持 HTTP(S) 地址");
  const response = await fetch(parsedUrl, {
    headers: {
      Accept: "application/json",
      "User-Agent": `Kabuda-Canvas/${cachedVersion || KABUDA_CATALOG_VERSION}`,
    },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) {
    throw new Error(`更新源响应异常 (HTTP ${response.status})`);
  }
  const contentType = response.headers.get("content-type") || "";
  if (/text\/html/i.test(contentType)) {
    throw new Error("更新源返回了 HTML 页面而非 JSON 清单");
  }
  const body = response.body;
  if (!body) throw new Error("更新源返回空响应");
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_MANIFEST_BYTES) {
        await reader.cancel().catch(() => {});
        throw new Error("更新清单体积超出安全限制");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const text = Buffer.concat(chunks).toString("utf8").trim();
  if (!text || text.startsWith("<")) {
    throw new Error("更新源返回了 HTML 页面而非 JSON 清单");
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("更新清单 JSON 解析失败");
  }
}

function parseOfficialManifest(raw: unknown): ParsedManifest {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("更新清单格式无效");
  }
  const data = raw as Record<string, unknown>;
  const version = normalizeSemver(data.version);
  if (!version) throw new Error("更新清单缺少合法的版本号");

  const defaults = defaultDownloads();
  const rawDownloads = (data.downloads && typeof data.downloads === "object" && !Array.isArray(data.downloads))
    ? (data.downloads as Record<string, unknown>)
    : {};
  const downloads: SystemUpdateDownloads = {
    macosArm64: safeHttpUrl(rawDownloads.macosArm64),
    windows: safeHttpUrl(rawDownloads.windows),
    sourceTarball: safeHttpUrl(rawDownloads.sourceTarball) ?? defaults.sourceTarball,
    sourceZip: safeHttpUrl(rawDownloads.sourceZip) ?? defaults.sourceZip,
    portalUrl: safeHttpUrl(rawDownloads.portalUrl) ?? defaults.portalUrl,
    githubReleaseUrl: safeHttpUrl(rawDownloads.githubReleaseUrl) ?? defaults.githubReleaseUrl,
  };

  const highlights = Array.isArray(data.highlights)
    ? data.highlights.filter((item): item is string => typeof item === "string" && Boolean(item.trim())).map(item => item.trim()).slice(0, 12)
    : [];

  const models = Array.isArray(data.models)
    ? [...new Set(data.models.filter((item): item is string => typeof item === "string" && Boolean(item.trim())).map(item => item.trim()))]
    : null;

  const modelCount = typeof data.modelCount === "number" && Number.isInteger(data.modelCount) && data.modelCount >= 0
    ? data.modelCount
    : models
      ? models.length
      : null;

  const catalogVersion = normalizeSemver(data.catalogVersion) || "";
  const releaseDate = typeof data.releaseDate === "string" ? data.releaseDate.trim().slice(0, 32) : "";
  const agentUpgradePrompt = typeof data.agentUpgradePrompt === "string" && data.agentUpgradePrompt.trim()
    ? data.agentUpgradePrompt.trim().slice(0, 2000)
    : DEFAULT_AGENT_UPGRADE_PROMPT;

  return {
    version,
    releaseDate,
    catalogVersion,
    modelCount,
    models,
    highlights,
    downloads,
    agentUpgradePrompt,
  };
}

function parseGithubRelease(raw: unknown): ParsedManifest {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("GitHub Release 响应格式无效");
  }
  const data = raw as Record<string, unknown>;
  const version = normalizeSemver(data.tag_name ?? data.name);
  if (!version) throw new Error("GitHub Release 缺少有效版本号");
  const published = typeof data.published_at === "string" ? data.published_at.slice(0, 10) : "";
  const body = typeof data.body === "string" ? data.body : "";
  const highlights = body
    .split(/\r?\n/)
    .map(line => line.replace(/^[-*•\d.)\s]+/, "").trim())
    .filter(line => line.length >= 4 && !line.startsWith("#"))
    .slice(0, 6);
  const defaults = defaultDownloads();
  return {
    version,
    releaseDate: published,
    catalogVersion: "",
    modelCount: null,
    models: null,
    highlights,
    downloads: {
      ...defaults,
      githubReleaseUrl: safeHttpUrl(data.html_url) ?? defaults.githubReleaseUrl,
    },
    agentUpgradePrompt: DEFAULT_AGENT_UPGRADE_PROMPT,
  };
}

function parseGithubPackageJson(raw: unknown): ParsedManifest {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("GitHub package.json 格式无效");
  }
  const data = raw as Record<string, unknown>;
  const version = normalizeSemver(data.version);
  if (!version) throw new Error("GitHub package.json 缺少有效版本号");
  return {
    version,
    releaseDate: "",
    catalogVersion: "",
    modelCount: null,
    models: null,
    highlights: [],
    downloads: defaultDownloads(),
    agentUpgradePrompt: DEFAULT_AGENT_UPGRADE_PROMPT,
  };
}

function buildProbeCandidates(): ProbeCandidate[] {
  const envUrl = process.env.KABUDA_UPDATE_MANIFEST_URL?.trim();
  if (envUrl) {
    return [{ kind: "manifest", url: envUrl, source: "env", sourceLabel: "测试更新源" }];
  }

  const cfg = getSettingsUpdateConfig();
  if (cfg.desktopUpdateSource === "custom" && isValidUpdateUrl(cfg.desktopUpdateCustomUrl)) {
    const parsed = new URL(cfg.desktopUpdateCustomUrl);
    const customUrl = /\.json$/i.test(parsed.pathname)
      ? cfg.desktopUpdateCustomUrl
      : `${cfg.desktopUpdateCustomUrl.replace(/\/+$/, "")}/latest.json`;
    return [{ kind: "manifest", url: customUrl, source: "custom", sourceLabel: "自定义源" }];
  }

  const origin = getKabudaGatewayOrigin().replace(/\/+$/, "");
  const officialCandidate: ProbeCandidate = {
    kind: "manifest",
    url: `${origin}/updates/latest.json`,
    source: "official",
    sourceLabel: "官方国内直连",
  };
  const githubReleaseCandidate: ProbeCandidate = {
    kind: "github-release",
    url: GITHUB_RELEASE_API_URL,
    source: "github",
    sourceLabel: cfg.desktopUpdateSource === "github" ? "GitHub 源" : "GitHub 兜底",
  };
  const githubPackageCandidate: ProbeCandidate = {
    kind: "github-package",
    url: GITHUB_RAW_PACKAGE_URL,
    source: "github",
    sourceLabel: cfg.desktopUpdateSource === "github" ? "GitHub 源" : "GitHub 兜底",
  };

  if (cfg.desktopUpdateSource === "github") {
    return [
      githubReleaseCandidate,
      githubPackageCandidate,
      { ...officialCandidate, sourceLabel: "官方国内兜底" },
    ];
  }
  return [officialCandidate, githubReleaseCandidate, githubPackageCandidate];
}

async function probeRemotePricingModels(): Promise<string[] | null> {
  try {
    const origin = getKabudaGatewayOrigin().replace(/\/+$/, "");
    const raw = await fetchJsonStrict(`${origin}/api/pricing`, PRICING_TIMEOUT_MS);
    if (!raw || typeof raw !== "object") return null;
    const data = (raw as { data?: unknown }).data;
    if (!Array.isArray(data)) return null;
    const names = data
      .map(item => (item && typeof item === "object" && typeof (item as { model_name?: unknown }).model_name === "string"
        ? (item as { model_name: string }).model_name.trim()
        : ""))
      .filter(Boolean);
    return names.length > 0 ? [...new Set(names)] : null;
  } catch {
    return null;
  }
}

export function bindUpdateProbeApp(app: Express): void {
  boundApp = app;
  const normalized = normalizeSemver(app.locals.appVersion);
  if (normalized) cachedVersion = normalized;
}

export function getCurrentAppVersionSync(): string {
  return normalizeSemver(boundApp?.locals?.appVersion) || cachedVersion || KABUDA_CATALOG_VERSION;
}

export function getMcpUpdateSummary(): McpUpdateSummary {
  const currentVersion = getCurrentAppVersionSync();
  const base = cachedProbe?.snapshot;
  if (!base) {
    const sourceInfo = defaultSourceInfo();
    return {
      updateAvailable: false,
      currentVersion,
      latestVersion: "",
      catalogUpdateAvailable: false,
      newModels: [],
      checkedAt: null,
      source: sourceInfo.source,
      releaseUrl: kabudaStudioUrl,
    };
  }
  const hydrated = hydrateSnapshot(base);
  return {
    updateAvailable: hydrated.updateAvailable,
    currentVersion: hydrated.currentVersion,
    latestVersion: hydrated.latestVersion,
    catalogUpdateAvailable: hydrated.catalogUpdateAvailable,
    newModels: hydrated.newModels,
    checkedAt: hydrated.checkedAt,
    source: hydrated.source,
    releaseUrl: hydrated.downloads.githubReleaseUrl || hydrated.downloads.portalUrl || kabudaStudioUrl,
  };
}

export async function getCachedUpdateState(options?: { triggerIfIdle?: boolean }): Promise<SystemUpdateSnapshot> {
  const configKey = getProbeConfigKey();
  const now = Date.now();
  if (cachedProbe && cachedProbe.configKey === configKey) {
    const hydrated = hydrateSnapshot(cachedProbe.snapshot);
    if (options?.triggerIfIdle && cachedProbe.expiresAt <= now && hydrated.autoCheckUpdate && !inFlightProbe) {
      void checkForUpdates({ force: false }).catch(() => {});
    }
    return hydrated;
  }
  const identity = await resolveRuntimeIdentity();
  const idle = buildIdleSnapshot(identity.version, identity.runtimeMode, identity.canNativeInstall);
  if (options?.triggerIfIdle && idle.autoCheckUpdate && !inFlightProbe) {
    void checkForUpdates({ force: false }).catch(() => {});
  }
  return idle;
}

export async function checkForUpdates(options?: { force?: boolean; req?: Request }): Promise<SystemUpdateSnapshot> {
  const configKey = getProbeConfigKey();
  const now = Date.now();
  if (!options?.force && cachedProbe && cachedProbe.configKey === configKey && cachedProbe.expiresAt > now) {
    return hydrateSnapshot(cachedProbe.snapshot);
  }
  if (inFlightProbe) return inFlightProbe;

  const task = (async (): Promise<SystemUpdateSnapshot> => {
    // 热更新云端模型目录并自动刷新已登录账号的本地供应商文件（无需重装应用）
    await hotRefreshInstalledKabudaAccountProvider({ force: Boolean(options?.force) }).catch(() => {});

    const localIds = getKabudaLocalModelIds();
    const localSet = new Set(localIds);
    const activeCatalogVersion = getActiveKabudaCatalogVersion();

    // Best-effort reconcile with native desktop updater when running in packaged .app
    if (options?.force && options.req && boundApp?.locals?.desktop?.updater) {
      try {
        const localDesktop = await (boundApp.locals.desktop as DesktopRuntime).updater.getLocalInfo();
        if (localDesktop?.channel === "stable") {
          await checkDesktopUpdate(options.req).catch(() => {});
        }
      } catch {
        // Never let missing .pkg or desktop updater issues block unified probing.
      }
    }

    const identity = await resolveRuntimeIdentity();
    const candidates = buildProbeCandidates();
    let parsed: ParsedManifest | undefined;
    let matchedCandidate: ProbeCandidate | undefined;
    const errors: string[] = [];

    for (const candidate of candidates) {
      try {
        const raw = await fetchJsonStrict(candidate.url, MANIFEST_TIMEOUT_MS);
        parsed = candidate.kind === "github-release"
          ? parseGithubRelease(raw)
          : candidate.kind === "github-package"
            ? parseGithubPackageJson(raw)
            : parseOfficialManifest(raw);
        matchedCandidate = candidate;
        break;
      } catch (error) {
        errors.push(`${candidate.sourceLabel}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }

    const checkedAt = Date.now();
    if (!parsed || !matchedCandidate) {
      const sourceInfo = defaultSourceInfo();
      const errorSnapshot = hydrateSnapshot({
        status: "error",
        currentVersion: identity.version,
        latestVersion: "",
        updateAvailable: false,
        ignored: false,
        ignoredUpdateVersion: "",
        autoCheckUpdate: true,
        source: sourceInfo.source,
        sourceLabel: sourceInfo.sourceLabel,
        checkedAt,
        releaseDate: "",
        highlights: [],
        downloads: defaultDownloads(),
        agentUpgradePrompt: DEFAULT_AGENT_UPGRADE_PROMPT,
        catalogUpdateAvailable: false,
        localCatalogVersion: activeCatalogVersion,
        localModelCount: localIds.length,
        remoteModelCount: null,
        remoteCatalogVersion: "",
        newModels: [],
        canNativeInstall: identity.canNativeInstall,
        runtimeMode: identity.runtimeMode,
        error: errors[0] || "更新探测失败，请检查网络连接后重试",
      });
      cachedProbe = { configKey, expiresAt: checkedAt + 2 * 60 * 1000, snapshot: errorSnapshot };
      return errorSnapshot;
    }

    // Dual detection: app semver + cloud model catalog
    let remoteModelCount: number | null = parsed.modelCount;
    let newModels: string[] = [];

    if (parsed.models) {
      remoteModelCount = parsed.models.length;
      newModels = parsed.models.filter(id => !localSet.has(id)).slice(0, MAX_NEW_MODELS);
    } else {
      const skipPricingFetch = (matchedCandidate.source === "env" || matchedCandidate.source === "custom")
        && parsed.modelCount !== null;
      if (!skipPricingFetch) {
        const remoteModels = await probeRemotePricingModels();
        if (remoteModels) {
          remoteModelCount = remoteModels.length;
          newModels = remoteModels.filter(id => !localSet.has(id)).slice(0, MAX_NEW_MODELS);
        }
      }
    }

    const updateAvailable = compareSemver(parsed.version, identity.version) > 0;
    const catalogVersionNewer = Boolean(parsed.catalogVersion)
      && compareSemver(parsed.catalogVersion, activeCatalogVersion) > 0;
    const catalogUpdateAvailable = newModels.length > 0
      || (remoteModelCount !== null && remoteModelCount > localIds.length)
      || catalogVersionNewer;

    const snapshot = hydrateSnapshot({
      status: updateAvailable ? "update-available" : "up-to-date",
      currentVersion: identity.version,
      latestVersion: parsed.version,
      updateAvailable,
      ignored: false,
      ignoredUpdateVersion: "",
      autoCheckUpdate: true,
      source: matchedCandidate.source,
      sourceLabel: matchedCandidate.sourceLabel,
      checkedAt,
      releaseDate: parsed.releaseDate,
      highlights: parsed.highlights,
      downloads: parsed.downloads,
      agentUpgradePrompt: parsed.agentUpgradePrompt,
      catalogUpdateAvailable,
      localCatalogVersion: activeCatalogVersion,
      localModelCount: localIds.length,
      remoteModelCount,
      remoteCatalogVersion: parsed.catalogVersion,
      newModels,
      canNativeInstall: identity.canNativeInstall,
      runtimeMode: identity.runtimeMode,
      error: "",
    });

    cachedProbe = { configKey, expiresAt: checkedAt + CACHE_TTL_MS, snapshot };
    return snapshot;
  })();

  inFlightProbe = task;
  try {
    return await task;
  } finally {
    if (inFlightProbe === task) inFlightProbe = undefined;
  }
}

export async function setIgnoredUpdateVersion(version: string): Promise<SystemUpdateSnapshot> {
  const cleaned = version.trim();
  const normalized = cleaned ? normalizeSemver(cleaned) || cleaned.slice(0, 64) : "";
  const settings = { ...(conf.get("settings", {}) as Record<string, unknown>) };
  settings.ignoredUpdateVersion = normalized;
  conf.set("settings", settings);
  return getCachedUpdateState({ triggerIfIdle: false });
}

export function startBackgroundUpdateProbe(app: Express): void {
  bindUpdateProbeApp(app);
  stopBackgroundUpdateProbe();

  bootTimer = setTimeout(() => {
    bootTimer = undefined;
    if (getSettingsUpdateConfig().autoCheckUpdate) {
      void checkForUpdates({ force: false }).catch(() => {});
    }
  }, BOOT_PROBE_DELAY_MS);
  bootTimer.unref?.();

  periodicTimer = setInterval(() => {
    if (getSettingsUpdateConfig().autoCheckUpdate) {
      void checkForUpdates({ force: true }).catch(() => {});
    }
  }, PERIODIC_PROBE_INTERVAL_MS);
  periodicTimer.unref?.();
}

export function stopBackgroundUpdateProbe(): void {
  if (bootTimer) {
    clearTimeout(bootTimer);
    bootTimer = undefined;
  }
  if (periodicTimer) {
    clearInterval(periodicTimer);
    periodicTimer = undefined;
  }
}
