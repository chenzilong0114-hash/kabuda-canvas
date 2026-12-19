export type SystemUpdateStatus = "idle" | "checking" | "up-to-date" | "update-available" | "error";

export type SystemUpdateSource = "official" | "github" | "custom" | "env";

export type SystemUpdateDownloads = {
  macosArm64?: string | null;
  windows?: string | null;
  sourceTarball?: string | null;
  sourceZip?: string | null;
  portalUrl?: string | null;
  githubReleaseUrl?: string | null;
};

export type SystemUpdateSnapshot = {
  status: SystemUpdateStatus;
  currentVersion: string;
  latestVersion: string;
  updateAvailable: boolean;
  ignored: boolean;
  ignoredUpdateVersion: string;
  autoCheckUpdate: boolean;
  source: SystemUpdateSource;
  sourceLabel: string;
  checkedAt: number | null;
  releaseDate: string;
  highlights: string[];
  downloads: SystemUpdateDownloads;
  agentUpgradePrompt: string;
  catalogUpdateAvailable: boolean;
  localCatalogVersion: string;
  localModelCount: number;
  remoteModelCount: number | null;
  remoteCatalogVersion: string;
  newModels: string[];
  canNativeInstall: boolean;
  runtimeMode: "desktop" | "dev" | "web";
  error: string;
};

export type McpUpdateSummary = {
  updateAvailable: boolean;
  currentVersion: string;
  latestVersion: string;
  catalogUpdateAvailable: boolean;
  newModels: string[];
  checkedAt: number | null;
  source: SystemUpdateSource;
  releaseUrl: string;
};
