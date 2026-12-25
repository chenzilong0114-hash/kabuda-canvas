import { t } from "@toonflow/i18n/vue";
import type { MotionReport } from "./motionReport";

/** 换人换物：原片直接当参考视频，只把其中几样换成用户的图，其余保持原片。 */
export const swapKinds = ["person", "product", "clothes", "scene"] as const;
export type SwapKind = typeof swapKinds[number];
export type SwapItem = { kind: SwapKind; what?: string; source?: { nodeId: string; handle: string } };
export type SwapPlan = { items: SwapItem[]; note?: string; model?: string };

const fallbacks: Record<SwapKind, string> = { person: "主角", product: "主要产品", clothes: "人物身上的衣服", scene: "背景" };

/** 写给模型看，固定中文，不随界面语言变化。{{ref 1}} 固定是原片，替换图从 {{ref 2}} 起按顺序排。 */
export function swapPrompt(items: SwapItem[], note = "") {
  const kinds = new Set(items.map(item => item.kind));
  const lines = items.map(({ kind, what }, index) => {
    const from = what?.trim() ? `“${what.trim()}”` : fallbacks[kind], to = `{{ref ${index + 2}}}`;
    switch (kind) {
      case "person": return `把原片里的${from}换成 ${to} 里的人物：长相、发型、体型和穿着以图为准，动作、表情、走位和口型跟随原片，不采用图里的姿势和背景。`;
      case "product": return `把原片里的${from}换成 ${to} 里的物品：外形、颜色、材质和图案以图为准，大小、拿法、位置和运动轨迹跟随原片里被换掉的物品。`;
      case "clothes": return `把原片里的${from}换成 ${to} 里的衣服：款式、颜色和面料以图为准，褶皱和摆动跟随人物动作。`;
      case "scene": return `把原片的${from}换成 ${to} 里的场景：人物和场景的光线方向一致，脚下有接触阴影，不采用图里的人物。`;
    }
  });
  const kept = [
    !kinds.has("person") && "人物的长相和发型",
    !kinds.has("person") && !kinds.has("clothes") && "服装",
    !kinds.has("product") && "手里和身边的物品",
    !kinds.has("scene") && "场景和光线",
  ].filter(Boolean).join("、");
  return [
    "参考 {{ref 1}} 的动作轨迹、运镜、景别、构图和节奏，只做下面的替换。",
    ...lines,
    `${kept ? `${kept}保持原片不变，` : ""}没有提到的内容都不改。`,
    note.trim(),
    "画面里不出现字幕、水印和平台标志，手指和肢体自然，没有重影。",
  ].filter(Boolean).join("\n");
}

export type SwapAdvice = { level: "pass" | "warn" | "fail"; text: string; advice: string; action?: "frames" | "trim" };

/** 整条一次生成适合镜头少的短片；快切片交给逐帧拉片逐个镜头换。 */
export function swapAdvice(report: MotionReport): SwapAdvice {
  const cuts = report.cuts.length, seconds = report.seconds;
  if (report.issues.some(issue => issue.code === "denseCuts")) {
    return { level: "fail", action: "frames", text: t`${seconds} 秒里切换了 ${cuts} 次画面，一次生成跟不上，容易残影和错位。`, advice: t`改用「逐帧拉片」里的「换成我的」，一个镜头一个镜头换。` };
  }
  if (seconds > 30.5) return { level: "fail", action: "trim", text: t`时长 ${seconds} 秒，超过模型一次能处理的 30 秒。`, advice: t`先用「截取片段」截出最精彩的一段。` };
  if (cuts) return { level: "warn", text: t`${seconds} 秒，中间切换了 ${cuts} 次画面。`, advice: t`可以整条生成；切换处走样时，先用「按镜头切开」分段再换。` };
  if (seconds > 15.5) return { level: "warn", text: t`${seconds} 秒，一个镜头到底。`, advice: t`可以整条生成，越长越容易走样，先截 5 秒试一条更省。` };
  return { level: "pass", text: t`${seconds} 秒，一个镜头到底，适合整条生成。`, advice: "" };
}
