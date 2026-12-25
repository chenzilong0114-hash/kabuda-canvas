import { markMessages, t, translate } from "@toonflow/i18n/vue";
import { IconMovie, IconScissors, IconScribble, IconUser, IconUserScan, IconWalk, IconZoomScan } from "@tabler/icons-vue";
import { runMediaModelJob } from "@toonflow/node-shared/mediaModelJob";
import type { MediaTool, MediaToolContext, MediaToolResult } from "@toonflow/node-shared/mediaTools";
import videoEnhanceEditor from "./components/videoEnhanceEditor.vue";
import portraitMattingEditor from "./components/portraitMattingEditor.vue";
import { subjectTools } from "./videoSubjectTools";
import { productionModelTools } from "./videoProductionTools";
import { choice, numeric, tool, type VideoJob } from "./videoToolJob";
import { cutClips } from "./videoTimeline";
import { checkMotion, describeMotionReport } from "./motionReport";

// 本地免费动作引导视频：去掉原片的脸、服装与背景，只保留动作、轮廓与运镜，可作为参考视频驱动 Seedance 等视频模型。
// 文案直接写在 markMessages 内，便于插件字典抽取。
const guard = markMessages(choice("guard", "原片不适合时", { stop: "停下来告诉我原因", continue: "照样处理" }));
export const motionCaptureTools = markMessages([
  tool("动作捕捉（视频复刻）", "motionSegments", "按镜头切开（动捕前先做）", [], { icon: IconScissors }),
  tool("动作捕捉（视频复刻）", "motionDepth", "深度动捕（灰度深度视频）", [
    choice("subject", "提取范围", { guide: "人物 + 产品 + 简化场景（推荐）", scene: "完整场景（保留原片布景）", person: "仅人物（背景全黑，容易像抠图）" }),
    choice("smoothing", "防闪烁强度", { medium: "中", low: "低", high: "高" }),
    guard,
  ], { modelId: "depthAnything", additionalModelIds: ["rvmMobileNet"], icon: IconWalk }),
  tool("动作捕捉（视频复刻）", "motionLineArt", "线稿动捕（轮廓线稿视频）", [
    choice("subject", "提取范围", { person: "仅人物（RVM 抠像后背景置黑）", scene: "完整场景" }),
    guard,
  ], { modelId: "teed", additionalModelIds: ["rvmMobileNet"], icon: IconScribble }),
  tool("动作捕捉（视频复刻）", "motionSilhouette", "剪影动捕（黑白人形遮罩）", [guard], { modelId: "rvmMobileNet", icon: IconUser }),
]);

export const modelVideoTools = markMessages([
  tool("画质与调色", "rifeInterpolation", "让动作更流畅", [numeric("factor", "每秒画面数", 2, 2, 4)], { modelId: "rife", icon: IconMovie, editor: videoEnhanceEditor }),
  tool("画质与调色", "upscale", "高清放大", [numeric("scale", "放大倍数", 2, 2, 4)], { modelId: "realEsrgan", icon: IconZoomScan, editor: videoEnhanceEditor }),
  ...subjectTools,
  ...productionModelTools,
  tool("人物与背景", "portraitMatting", "抠出人物", [choice("outputMode", "输出内容", { transparent: "保留人物，背景透明", mask: "黑白遮罩" })], { modelId: "rvmMobileNet", icon: IconUserScan, editor: portraitMattingEditor }),
  ...motionCaptureTools,
]);

export async function runVideoModel(tool: MediaTool, { directory, source, outputDirectory, signal, reportProgress, values }: MediaToolContext): Promise<MediaToolResult[]> {
  signal.throwIfAborted();
  const { guard: onUnsuitable, ...parameters } = values;
  if (onUnsuitable === "stop") {
    // 动捕一段素材要几分钟到几十分钟，先用一秒体检拦下注定不能用的原片。
    const report = await checkMotion(directory, source.url, signal);
    signal.throwIfAborted();
    const problems = describeMotionReport(report).filter(item => item.level === "fail");
    if (problems.length) throw new Error(problems.map(item => item.text + item.advice).join("\n"));
  }
  const options = { ...parameters, operation: tool.id === "rifeInterpolation" ? "interpolate" : tool.id };
  const transparent = options.operation === "portraitMatting" && values.outputMode === "transparent";
  const subtitle = options.operation === "readSubtitles";
  const path = outputDirectory + (subtitle ? "/result.vtt" : transparent ? "/result.webm" : "/result.mp4");
  await runMediaModelJob("video", { directory, source: source.url, output: path, options }, signal, reportProgress);
  return [{ path, mimeType: subtitle ? "text/vtt" : transparent ? "video/webm" : "video/mp4", label: options.operation === "upscale" || options.operation === "interpolate"
    ? `${translate(tool.label)} · ${values.scale ?? values.factor}×` : tool.label }];
}

/** 按跳变把原片切成 3–8 秒、中间没有切换的片段，每段单独动捕和生成。 */
export async function runMotionSegments(job: VideoJob, directory: string): Promise<MediaToolResult[]> {
  const report = await checkMotion(directory, job.source, job.signal);
  if (!report.segments.length) throw new Error(translate("没有一段连续画面超过 3 秒，这条片子不适合动捕。可以用「逐帧拉片」拆出每个镜头的关键帧来复刻。"));
  return cutClips(job, report.segments.map(({ start, end }, index) => ({
    start, length: Math.min(end, job.duration) - start, label: t`动捕片段 ${index + 1}（${start.toFixed(1)}–${end.toFixed(1)} 秒）`,
  })));
}
