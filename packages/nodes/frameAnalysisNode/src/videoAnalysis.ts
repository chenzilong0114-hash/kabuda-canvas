import type { WorkspaceFiles } from "@toonflow/nodes-scaffold/runtime";
import { runMediaModelJob } from "@toonflow/node-shared/mediaModelJob";

export type AnalysisScene = {
  index: number;
  start: number;
  end: number;
  image?: string;
  video?: string;
  sampleTimes?: number[];
  annotation?: {
    shotSize: string;
    cameraAngle: string;
    movement: string;
    description: string;
    /** 主体动作，不含长相、服装和品牌，供复刻时写视频提示词；旧结果没有此字段。 */
    action?: string;
  };
};

export type AnalysisResult = {
  scenes: AnalysisScene[];
  audio?: string;
  duration: number;
  width: number;
  height: number;
  manifest: string;
  warning?: string;
  /** 按卡点快剪识别；旧结果没有此字段。 */
  beat?: boolean;
  sourceVideoOffset: number;
  sourceVideoStreamIndex: number;
  overview?: {
    summary: string;
    narrative: string;
    rhythm: string;
    editing: string;
    focusResponse: string;
  };
  ai?: { providerId: string; modelId: string; analyzedAt: string; focus: string; overviewError?: string };
};

export type AnalysisMethod = "auto" | "adaptive" | "beat" | "content";
export type AnalysisOptions = {
  workspace: WorkspaceFiles;
  /** 当前工作区的绝对目录。 */
  workspaceDirectory: string;
  source: string;
  directory: string;
  method: AnalysisMethod;
  threshold: number;
  minSceneSeconds: number;
  frames: boolean;
  clips: boolean;
  audio: boolean;
  signal: AbortSignal;
  onProgress: (percent: number, label: string) => void;
};

export function analysisPath(path: string) {
  if (!path || /[\x00-\x1f]/.test(path) || /^(?:[\\/]|[a-z][a-z\d+.-]*:)/i.test(path) || path.split(/[\\/]+/).includes("..")) {
    throw new Error("视频素材必须使用工作区内的相对路径");
  }
  return path.split(/[\\/]+/).filter(part => part && part !== ".").join("/");
}

export async function readJson<T>(workspace: WorkspaceFiles, path: string): Promise<T> {
  return JSON.parse(new TextDecoder().decode(await workspace.read(path))) as T;
}

/**
 * 服务端一遍解码完成镜头检测、关键帧、原声与视频片段，浏览器只取结果，不再逐镜头往返。
 * 文件创建在调用方的独立目录中；未提交时由调用方清理整次操作。
 */
export async function analyzeVideo(options: AnalysisOptions): Promise<AnalysisResult> {
  const { workspace, signal, onProgress } = options;
  const source = analysisPath(options.source), directory = analysisPath(options.directory);
  if (source.toLowerCase().startsWith(`${directory.toLowerCase()}/`)) throw new Error("输出目录不能包含输入视频");
  if (!options.frames && !options.clips && !options.audio) throw new Error("请至少勾选一种要提取的素材");
  signal.throwIfAborted();
  onProgress(1, "识别镜头");
  const manifest = `${directory}/sceneManifest.json`;
  await runMediaModelJob("breakdown", {
    directory: options.workspaceDirectory, source, output: manifest,
    options: { operation: "breakdown", method: options.method, threshold: options.threshold, minSceneSeconds: options.minSceneSeconds, frames: options.frames, clips: options.clips, audio: options.audio },
  }, signal, completed => onProgress(completed, completed < 55 ? "识别镜头" : options.clips ? "切割视频片段" : "提取关键帧"));
  signal.throwIfAborted();
  const result = await readJson<AnalysisResult>(workspace, manifest);
  onProgress(98, "生成画布素材");
  return result;
}
