import { packLocalTensor, unpackLocalTensor, type LocalModelClient } from "@toonflow/plugin-server/localModelClient";
import { predictParts } from "@toonflow/node-image/imageParts";
import { createPortraitMatting, sample } from "./portraitMatting";
import { samplingAxis } from "./videoSubject";

/** guide：人物、手里的产品与简化后的地面背景；person：只留人物，其余置黑；scene：完整场景。 */
export type MotionSubject = "guide" | "person" | "scene";
export type MotionSmoothing = "low" | "medium" | "high";
export type MotionCaptureOptions =
  | { operation: "motionDepth"; subject: MotionSubject; smoothing: MotionSmoothing }
  | { operation: "motionLineArt"; subject: Exclude<MotionSubject, "guide"> };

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

/** 去掉与人物不相连的小块遮罩（画面里的箭头、贴纸、道具残角）。面积达到最大人物 15% 的视为同伴，予以保留。 */
export function keepMainSubjects(alpha: Uint8Array, width: number, height: number) {
  const step = Math.max(1, Math.round(Math.min(width, height) / 180));
  const w = Math.ceil(width / step), h = Math.ceil(height / step), size = w * h;
  const labels = new Int32Array(size).fill(-1), queue = new Int32Array(size), areas: number[] = [];
  const cells = new Uint8Array(size);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const cell = Math.floor(y / step) * w + Math.floor(x / step);
    if (alpha[y * width + x]! > 48) cells[cell] = 1;
  }
  for (let start = 0; start < size; start++) {
    if (!cells[start] || labels[start]! >= 0) continue;
    const label = areas.length;
    let head = 0, tail = 0;
    queue[tail++] = start;
    labels[start] = label;
    while (head < tail) {
      const i = queue[head++]!, x = i % w, y = (i - x) / w;
      for (let ny = Math.max(0, y - 1); ny <= Math.min(h - 1, y + 1); ny++) for (let nx = Math.max(0, x - 1); nx <= Math.min(w - 1, x + 1); nx++) {
        const next = ny * w + nx;
        if (!cells[next] || labels[next]! >= 0) continue;
        labels[next] = label;
        queue[tail++] = next;
      }
    }
    areas.push(tail);
  }
  if (areas.length < 2) return alpha;
  const limit = Math.max(...areas) * 0.15;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const label = labels[Math.floor(y / step) * w + Math.floor(x / step)]!;
    if (label >= 0 && areas[label]! < limit) alpha[y * width + x] = 0;
  }
  return alpha;
}

/** 镜头切换检测：变化远大于前几帧。切换后要清空时域状态，否则上一镜头的画面会残留成重影和黑圈。 */
export function createCutDetector(width: number, height: number) {
  const step = Math.max(1, Math.floor(Math.max(width, height) / 160));
  const samples = Math.ceil(width / step) * Math.ceil(height / step);
  let previous: Uint8Array | undefined, recent: number[] = [];
  return (frame: Uint8Array) => {
    const current = new Uint8Array(samples);
    let index = 0, total = 0;
    for (let y = 0; y < height; y += step) for (let x = 0; x < width; x += step) {
      const i = (y * width + x) * 3;
      const value = current[index] = (frame[i]! + frame[i + 1]! + frame[i + 2]!) / 3;
      if (previous) total += Math.abs(Math.floor(value) - previous[index]!);
      index++;
    }
    const change = previous ? total / samples : 0;
    previous = current;
    const cut = change > 12 && change > 2.5 * Math.max(0, ...recent);
    // 重复帧不参与比较，兼容低帧率素材。
    if (cut) recent = []; else if (change >= 0.3) recent = [...recent, change].slice(-3);
    return { cut, change };
  };
}

/** 三次滑动平均，近似高斯模糊。 */
function blur(values: Float32Array, width: number, height: number, radius: number) {
  const line = new Float32Array(Math.max(width, height));
  const pass = (start: number, count: number, stride: number) => {
    let sum = values[start]! * (radius + 1);
    for (let i = 1; i <= radius; i++) sum += values[start + Math.min(count - 1, i) * stride]!;
    for (let i = 0; i < count; i++) {
      line[i] = sum / (radius * 2 + 1);
      sum += values[start + Math.min(count - 1, i + radius + 1) * stride]! - values[start + Math.max(0, i - radius) * stride]!;
    }
    for (let i = 0; i < count; i++) values[start + i * stride] = line[i]!;
  };
  for (let round = 0; round < 3; round++) {
    for (let y = 0; y < height; y++) pass(y * width, width, 1);
    for (let x = 0; x < width; x++) pass(x, height, width);
  }
  return values;
}

/**
 * 简化场景：人物以及与人物相接的整件东西（手里的产品、挎着的包、身后的大道具、坐着的椅子）保持清晰，其余只留下大块的远近关系。
 * 生成模型因此知道地面和墙在哪、人站在哪、产品怎么动，又看不到原片的布景、箭头和文字。
 * depth 为 0–255，body 为 0–1 人物遮罩，held 为上一帧的保留区域，避免道具与人短暂分开时忽隐忽现；就地修改 depth 并返回保留区域。
 */
export function simplifyScene(depth: Float32Array, body: Float32Array, width: number, height: number, held?: Float32Array) {
  const size = width * height, side = Math.min(width, height);
  // 每行最远处当作该行的背景：地面同一行远近一致，凸出来的就是人和道具。
  const ground = new Float32Array(height), bins = new Uint32Array(256);
  for (let y = 0; y < height; y++) {
    bins.fill(0);
    for (let x = 0; x < width; x++) bins[Math.min(255, Math.max(0, Math.round(depth[y * width + x]!)))]!++;
    let count = 0, level = 0;
    while (level < 255 && (count += bins[level]!) < width * 0.03) level++;
    ground[y] = level;
  }
  const solid = (i: number) => body[i]! > 0.3 || depth[i]! - ground[Math.floor(i / width)]! > 22;
  const keep = new Float32Array(size), queue = new Int32Array(size);
  let head = 0, tail = 0;
  for (let i = 0; i < size; i++) if (body[i]! > 0.5 || (held && held[i]! > 0.5 && solid(i))) { keep[i] = 1; queue[tail++] = i; }
  while (head < tail) {
    const i = queue[head++]!, x = i % width;
    for (const next of [x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1, i - width, i + width]) {
      if (next < 0 || next >= size || keep[next] || !solid(next)) continue;
      keep[next] = 1;
      queue[tail++] = next;
    }
  }
  const memory = held ? keep.map((value, i) => Math.max(value, held[i]! * 0.8)) : Float32Array.from(keep);
  blur(keep, width, height, 1);
  const around = blur(Float32Array.from(keep), width, height, Math.max(1, Math.round(side * 0.012)));
  const weight = new Float32Array(size), scene = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    keep[i] = Math.max(keep[i]!, body[i]!);
    // 主体边缘外一圈的深度是过渡值，不参与背景估计，避免人形光晕。
    weight[i] = around[i]! > 0.02 ? 0 : 1;
    // 先减去每行的远近再模糊，地面的渐变原样保留，不会在脚边留下接缝。
    scene[i] = (depth[i]! - ground[Math.floor(i / width)]!) * weight[i]!;
  }
  const radius = Math.max(2, Math.round(side * 0.07));
  blur(scene, width, height, radius);
  blur(weight, width, height, radius);
  const slope = blur(Float32Array.from(ground), 1, height, Math.max(1, Math.round(side * 0.02)));
  for (let i = 0; i < size; i++) {
    const smooth = Math.min(255, Math.max(0, slope[Math.floor(i / width)]! + (weight[i]! > 0.001 ? scene[i]! / weight[i]! : 0)));
    depth[i] = smooth + (depth[i]! - smooth) * keep[i]!;
  }
  return memory;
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
 * subject 为 guide / person 时以 Robust Video Matting（带循环状态）定位人物：guide 保留手持产品和简化后的场景，person 背景置黑。
 * 镜头切换时清空时域状态，每个镜头重新统计明暗区间。
 */
export function createMotionCapture(width: number, height: number, options: MotionCaptureOptions, run: LocalModelClient["run"], signal: AbortSignal) {
  const createMatte = () => options.subject === "scene" ? undefined : createPortraitMatting(width, height, "mask", run, signal);
  let matte = createMatte();
  const area = width * height, detectCut = createCutDetector(width, height);
  let previous: Uint8Array | undefined;
  let range: { min: number; max: number } | undefined;
  let floor: number | undefined, held: Float32Array | undefined;

  async function readSubject(frame: Uint8Array) {
    const { cut, change } = detectCut(frame);
    if (cut) {
      previous = range = floor = held = undefined;
      // 同一布景里的姿势跳变仍沿用抠像记忆；画面整体换掉时才重新开始。
      if (change > 30) matte = createMatte();
    }
    return matte ? keepMainSubjects(await matte(frame), width, height) : undefined;
  }

  if (options.operation === "motionLineArt") {
    const rgba = new Uint8Array(area * 4);
    return async (frame: Uint8Array) => {
      signal.throwIfAborted();
      if (frame.length !== area * 3) throw new Error("动作捕捉需要完整的视频帧");
      const alpha = await readSubject(frame);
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
  const input = new Float32Array(3 * size), body = new Float32Array(size);
  return async (frame: Uint8Array) => {
    signal.throwIfAborted();
    if (frame.length !== area * 3) throw new Error("动作捕捉需要完整的视频帧");
    const alpha = await readSubject(frame);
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
    const pixels = new Uint8Array(area);
    if (options.subject === "guide") {
      // 一条连续的明暗曲线：背景 20–90，人物 90–240，比人物更近的 240–255。人物最暗处也不接近黑色，侧身和后摆的手臂不会断。
      const lowest = robustRange(depth).min;
      floor = floor === undefined ? lowest : floor + (lowest - floor) * weights.range;
      const slope = 150 / Math.max(1e-6, span), behind = Math.min(slope, 70 / Math.max(1e-6, low - floor));
      for (let i = 0; i < size; i++) {
        const value = depth[i]!;
        depth[i] = value < low ? Math.max(20, 90 - (low - value) * behind) : Math.min(255, value > range.max ? 240 + (value - range.max) * slope * 0.2 : 90 + (value - low) * slope);
        body[i] = alpha![dy.low[Math.floor(i / w)]! * width + dx.low[i % w]!]! / 255;
      }
      held = simplifyScene(depth, body, w, h, held);
      for (let row = 0; row < height; row++) for (let col = 0; col < width; col++) {
        pixels[row * width + col] = Math.round(sample(depth, w, ux, uy, col, row, 1, 0));
      }
    } else {
      for (let i = 0; i < size; i++) depth[i] = span > 1e-6 ? Math.min(1, Math.max(0, (depth[i]! - low) / span)) : 0;
      for (let row = 0; row < height; row++) for (let col = 0; col < width; col++) {
        const i = row * width + col, value = 255 * sample(depth, w, ux, uy, col, row, 1, 0);
        pixels[i] = Math.round(alpha ? value * alpha[i]! / 255 : value);
      }
    }
    previous = blendMotionFrame(pixels, previous, weights.pixel);
    return pixels;
  };
}
