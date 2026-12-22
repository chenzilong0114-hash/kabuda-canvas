import { packLocalTensor, unpackLocalTensor, type LocalModelClient } from "@toonflow/plugin-server/localModelClient";
import { predictParts } from "@toonflow/node-image/imageParts";
import { createPortraitMatting, sample } from "./portraitMatting";
import { samplingAxis } from "./videoSubject";

export type MotionSubject = "person" | "scene";
export type MotionSmoothing = "low" | "medium" | "high";
export type MotionCaptureOptions =
  | { operation: "motionDepth"; subject: MotionSubject; smoothing: MotionSmoothing }
  | { operation: "motionLineArt"; subject: MotionSubject };

// range：归一化区间的 EMA 跟随比例；pixel：静止区域当前帧的混合比例。数值越小越平稳。
const smoothingWeights: Record<MotionSmoothing, { range: number; pixel: number }> = {
  low: { range: 0.5, pixel: 0.8 },
  medium: { range: 0.25, pixel: 0.6 },
  high: { range: 0.12, pixel: 0.4 },
};
const mean = [0.485, 0.456, 0.406], std = [0.229, 0.224, 0.225];

/** 运动自适应的时域混合：变化小的像素向上一帧靠拢以抑制闪烁，变化大的像素直接采用当前帧，避免快速动作拖影。 */
export function blendMotionFrame(current: Uint8Array, previous: Uint8Array | undefined, weight: number, threshold = 48) {
  if (!previous || weight >= 1) return current;
  for (let i = 0; i < current.length; i++) {
    const now = current[i]!, before = previous[i]!;
    const keep = weight + (1 - weight) * Math.min(1, Math.abs(now - before) / threshold);
    current[i] = Math.round(before + (now - before) * keep);
  }
  return current;
}

/** 取浮点平面的稳健最小/最大值（默认第 2 与第 98 百分位）。mask 存在时只统计主体区域，主体太小则退回全画面。 */
export function robustRange(values: Float32Array, mask?: (index: number) => boolean, low = 0.02, high = 0.98) {
  const step = Math.max(1, Math.floor(values.length / 20000));
  const collect = (useMask: boolean) => {
    const picked: number[] = [];
    for (let i = 0; i < values.length; i += step) {
      const value = values[i]!;
      if (Number.isFinite(value) && (!useMask || mask!(i))) picked.push(value);
    }
    return picked;
  };
  let picked = mask ? collect(true) : [];
  if (picked.length < 64) picked = collect(false);
  if (!picked.length) throw new Error("深度模型返回了无效的像素");
  const sorted = Float32Array.from(picked).sort();
  return { min: sorted[Math.floor(low * (sorted.length - 1))]!, max: sorted[Math.floor(high * (sorted.length - 1))]! };
}

function depthSize(width: number, height: number) {
  // 与图片深度图一致：ViT 特征块为 14 像素，短边约 518，并限制长边避免注意力计算膨胀。
  const scale = Math.min(518 / Math.min(width, height), 1008 / Math.max(width, height));
  return { w: Math.max(14, Math.round(width * scale / 14) * 14), h: Math.max(14, Math.round(height * scale / 14) * 14) };
}

/**
 * 逐帧生成动作引导画面（单通道灰度，尺寸与原片一致），用于“视频复刻 / 深度动作捕捉”：
 * - motionDepth：Depth Anything V2 深度，近白远黑；稳健归一化区间做 EMA，并与上一帧运动自适应混合，减少闪烁。
 * - motionLineArt：TEED 轮廓线稿，白线黑底。
 * subject 为 person 时以 Robust Video Matting（带循环状态）抠出人物，背景置黑。
 */
export function createMotionCapture(width: number, height: number, options: MotionCaptureOptions, run: LocalModelClient["run"], signal: AbortSignal) {
  const matte = options.subject === "person" ? createPortraitMatting(width, height, "mask", run, signal) : undefined;
  const area = width * height;
  let previous: Uint8Array | undefined;
  let range: { min: number; max: number } | undefined;

  if (options.operation === "motionLineArt") {
    const rgba = new Uint8Array(area * 4);
    return async (frame: Uint8Array) => {
      signal.throwIfAborted();
      if (frame.length !== area * 3) throw new Error("动作捕捉需要完整的视频帧");
      const alpha = matte ? await matte(frame) : undefined;
      for (let i = 0; i < area; i++) {
        rgba[i * 4] = frame[i * 3]!; rgba[i * 4 + 1] = frame[i * 3 + 1]!; rgba[i * 4 + 2] = frame[i * 3 + 2]!; rgba[i * 4 + 3] = 255;
      }
      // 线稿只放大不缩小：模型输入不超过原片尺寸，避免一像素宽的轮廓在缩回小画幅时被采样漏掉。
      const { w, sw, sh, map } = await predictParts({ width, height, rgba }, true, run, signal, Math.min(512, Math.max(32, Math.min(width, height))));
      signal.throwIfAborted();
      const x = samplingAxis(sw, width), y = samplingAxis(sh, height);
      const pixels = new Uint8Array(area);
      for (let row = 0; row < height; row++) for (let col = 0; col < width; col++) {
        const i = row * width + col, edge = sample(map, w, x, y, col, row, 1, 0);
        pixels[i] = Math.round(alpha ? edge * alpha[i]! / 255 : edge);
      }
      previous = blendMotionFrame(pixels, previous, 0.7);
      return pixels;
    };
  }

  const weights = smoothingWeights[options.smoothing];
  const { w, h } = depthSize(width, height), size = w * h;
  const dx = samplingAxis(width, w), dy = samplingAxis(height, h), ux = samplingAxis(w, width), uy = samplingAxis(h, height);
  const input = new Float32Array(3 * size);
  return async (frame: Uint8Array) => {
    signal.throwIfAborted();
    if (frame.length !== area * 3) throw new Error("动作捕捉需要完整的视频帧");
    const alpha = matte ? await matte(frame) : undefined;
    for (let row = 0; row < h; row++) for (let col = 0; col < w; col++) {
      const i = row * w + col;
      for (let c = 0; c < 3; c++) input[c * size + i] = (sample(frame, width, dx, dy, col, row, 3, c) / 255 - mean[c]!) / std[c]!;
    }
    const response = await run({ id: "depthAnything", inputs: { pixel_values: packLocalTensor("float32", [1, 3, h, w], input) }, outputs: ["predicted_depth"] }, signal);
    signal.throwIfAborted();
    const tensor = response.outputs.predicted_depth;
    if (tensor?.type !== "float32" || tensor.dims.join(",") !== [1, h, w].join(",")) throw new Error("深度模型返回了无效的画面尺寸");
    const bytes = unpackLocalTensor(tensor);
    if (bytes.length !== size * 4) throw new Error("深度模型返回的数据不完整");
    const depth = new Float32Array(bytes.buffer, bytes.byteOffset, size);
    // 仅人物模式只用人物区域统计区间，让主体获得完整的明暗层次。
    const inside = alpha ? (i: number) => alpha[dy.low[Math.floor(i / w)]! * width + dx.low[i % w]!]! > 127 : undefined;
    const next = robustRange(depth, inside);
    range = range ? { min: range.min + (next.min - range.min) * weights.range, max: range.max + (next.max - range.max) * weights.range } : next;
    const span = range.max - range.min, low = range.min;
    for (let i = 0; i < size; i++) depth[i] = span > 1e-6 ? Math.min(1, Math.max(0, (depth[i]! - low) / span)) : 0;
    const pixels = new Uint8Array(area);
    for (let row = 0; row < height; row++) for (let col = 0; col < width; col++) {
      const i = row * width + col, value = 255 * sample(depth, w, ux, uy, col, row, 1, 0);
      pixels[i] = Math.round(alpha ? value * alpha[i]! / 255 : value);
    }
    previous = blendMotionFrame(pixels, previous, weights.pixel);
    return pixels;
  };
}
