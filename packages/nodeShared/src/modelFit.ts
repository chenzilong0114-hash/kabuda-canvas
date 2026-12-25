import type { NodeMediaModel } from "@toonflow/nodes-scaffold/runtime";

/** 从模型支持的比例里挑最接近原片的一个。 */
export function closestRatio(ratios: string[], width: number, height: number) {
  const value = (ratio: string) => { const [w, h] = ratio.split(":").map(Number); return w && h ? Math.abs(Math.log(w / h * height / width)) : Infinity; };
  return [...ratios].sort((left, right) => value(left) - value(right))[0];
}

/** 能覆盖镜头时长的最短档位；都不够长时用最长档。 */
export function fittingDuration(model: NodeMediaModel, seconds: number) {
  const durations = [...new Set((model.durationResolutionMap ?? []).flatMap(item => item.duration))].sort((left, right) => left - right);
  return durations.find(value => value >= seconds) ?? durations.at(-1);
}

/** 成片按 720P 以上取最省的一档，避免默认落到 480P 样片画质。 */
export function fittingResolution(model: NodeMediaModel, duration?: number) {
  const value = (resolution: string) => /k$/i.test(resolution) ? Number.parseFloat(resolution) * 540 : Number.parseFloat(resolution);
  const options = [...new Set((model.durationResolutionMap ?? []).filter(item => duration === undefined || item.duration.includes(duration)).flatMap(item => item.resolution))]
    .filter(item => Number.isFinite(value(item))).sort((left, right) => value(left) - value(right));
  return options.find(item => value(item) >= 720) ?? options.at(-1);
}

/** 模型能否同时接收这么多参考图和一段参考视频。 */
export function acceptsVideoReference(model: NodeMediaModel, images: number) {
  return !!model.mode?.some(mode => {
    if (!Array.isArray(mode)) return false;
    const limit = (type: string) => Number(mode.find(item => item.startsWith(`${type}Reference:`))?.split(":")[1] ?? 0);
    return limit("video") >= 1 && limit("image") >= images && (images > 0 || limit("image") > 0);
  });
}
