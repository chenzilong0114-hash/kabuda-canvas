import { t } from "@toonflow/i18n/vue";
import { requestMediaModel } from "@toonflow/node-shared/mediaModelJob";
import type { MotionIssue, MotionReport } from "./motionCheck";

export type { MotionIssue, MotionReport } from "./motionCheck";
export interface MotionAdvice { level: "warn" | "fail"; text: string; advice: string }

/** 动作参考体检：本地读取，不加载模型，不产生费用。 */
export async function checkMotion(directory: string, source: string, signal?: AbortSignal): Promise<MotionReport> {
  const response = await requestMediaModel("/api/localModels/checkMotion", { directory, source }, signal);
  return await response.json() as MotionReport;
}

function seconds(times: number[] = []) {
  return times.map(time => t`${time} 秒`).join(t`、`);
}

/** 把体检结果写成用户能直接照做的两句话：哪里不对，怎么改。 */
export function describeMotionIssue({ code, level, value = 0, at }: MotionIssue, segments: MotionReport["segments"] = []): MotionAdvice {
  const split = segments.length ? t`先用「按镜头切开」得到 ${segments.length} 段，再逐段动捕和生成。` : "";
  const advice = (text: string, advice: string) => ({ level, text, advice });
  switch (code) {
    case "denseCuts": return advice(t`平均每 ${value} 秒就跳一次画面，模型跟不上，会出现残影和肢体错乱。`,
      split || t`这类卡点快剪不适合动捕，改用「逐帧拉片」拆出每个镜头的关键帧，换成自己的人物和产品后逐个生成。`);
    case "cuts": return advice(t`中间有 ${value} 处跳变，位置在 ${seconds(at)}。`, split || t`截取一段没有切换的画面再用。`);
    case "noMotion": return advice(t`几乎没有动作，模型没有东西可以参考。`, t`换一段有明显动作的素材。`);
    case "weakMotion": return advice(t`动作很小，成片可能自由发挥。`, t`需要严格跟随时，换一段动作更清楚的素材。`);
    case "tooLong": return advice(t`时长 ${value} 秒，超过模型能参考的 30 秒。`, split || t`截到 3–8 秒再用。`);
    case "long": return advice(t`时长 ${value} 秒，越长越容易走样。`, split || t`3–8 秒一段最稳，分段生成后再拼接。`);
    case "tooShort": return advice(t`只有 ${value} 秒，动作参考不够。`, t`换一段 3 秒以上的素材。`);
    case "stutter": return advice(t`实际每秒只有 ${value} 个不同画面，成片会一顿一顿。`, t`先用「让动作更流畅」补帧，再做动捕。`);
    case "still": return advice(t`有静止画面，从 ${seconds(at)}开始，共 ${value} 秒。`, t`把停住的部分截掉。`);
    case "blackBackground": return advice(t`背景是纯黑的，占画面 ${Math.round(value)}%，成片容易像贴上去的。`,
      t`重新动捕，提取范围选「人物 + 产品 + 简化场景」。`);
    case "lostSubject": return advice(t`人物在 ${seconds(at)}附近丢失。`, t`截掉这几处，或换一段人物完整的素材。`);
    case "debris": return advice(t`画面里有零碎残留，成片可能多出奇怪的东西。`, t`先擦掉原片上的箭头、贴纸和字幕，再重新动捕。`);
  }
}

export function describeMotionReport(report: MotionReport): MotionAdvice[] {
  return report.issues.map(issue => describeMotionIssue(issue, report.segments));
}
