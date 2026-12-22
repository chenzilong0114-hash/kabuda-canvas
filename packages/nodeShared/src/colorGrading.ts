import { markMessages } from "@toonflow/i18n/vue";
import type { ToolField } from "./mediaTools";

export type ColorGradingSectionId = "tone" | "color" | "finish";
export type ColorGradingPresetCategoryId = "film" | "portraitEcom" | "atmosphere";

export type ColorGradingKey =
  | "brightness"
  | "contrast"
  | "gamma"
  | "highlights"
  | "shadows"
  | "fade"
  | "temperature"
  | "tint"
  | "saturation"
  | "hue"
  | "shadowTint"
  | "highlightTint"
  | "sharpness"
  | "vignette"
  | "grain";

export type ColorGradingValues = Record<ColorGradingKey, number>;

export interface ColorGradingField extends ToolField {
  key: ColorGradingKey;
  type: "number";
  value: number;
  min: number;
  max: number;
  step: number;
  section: ColorGradingSectionId;
  trackGradient?: string;
}

export interface ColorGradingSection {
  id: ColorGradingSectionId;
  label: string;
}

export interface ColorGradingPresetCategory {
  id: ColorGradingPresetCategoryId;
  label: string;
}

export interface ColorGradingPreset {
  id: string;
  label: string;
  category: ColorGradingPresetCategoryId;
  swatch: [string, string];
  values: Partial<ColorGradingValues>;
}

export interface SvgFilterParams {
  colorMatrix: string;
  redCurve: string;
  greenCurve: string;
  blueCurve: string;
  sharpness: number;
  sharpenKernel: string;
  vignetteOpacity: number;
  grainOpacity: number;
}

export interface RgbHistogramData {
  r: Uint32Array;
  g: Uint32Array;
  b: Uint32Array;
  luma: Uint32Array;
  max: number;
}

export const COLOR_GRADING_SECTIONS: ColorGradingSection[] = markMessages([
  { id: "tone", label: "光影层次" },
  { id: "color", label: "色彩分级" },
  { id: "finish", label: "电影质感" },
]);

export const COLOR_GRADING_FIELDS: ColorGradingField[] = markMessages([
  // 光影层次 (Tone)
  { key: "brightness", label: "曝光/亮度", type: "number", value: 0, min: -0.5, max: 0.5, step: 0.02, section: "tone" },
  { key: "contrast", label: "对比度", type: "number", value: 1, min: 0.5, max: 2, step: 0.02, section: "tone" },
  { key: "gamma", label: "中间调（伽马）", type: "number", value: 1, min: 0.5, max: 2, step: 0.02, section: "tone" },
  { key: "highlights", label: "高光", type: "number", value: 0, min: -1, max: 1, step: 0.05, section: "tone" },
  { key: "shadows", label: "阴影", type: "number", value: 0, min: -1, max: 1, step: 0.05, section: "tone" },
  { key: "fade", label: "胶片褪色（黑位抬升）", type: "number", value: 0, min: 0, max: 0.35, step: 0.01, section: "tone" },
  // 色彩分级 (Color & Split Toning)
  {
    key: "temperature", label: "色温（冷暖）", type: "number", value: 0, min: -1, max: 1, step: 0.05, section: "color",
    trackGradient: "linear-gradient(90deg, #4b8bff 0%, rgba(161,161,170,0.28) 50%, #ff9b42 100%)",
  },
  {
    key: "tint", label: "色调（绿/品红）", type: "number", value: 0, min: -1, max: 1, step: 0.05, section: "color",
    trackGradient: "linear-gradient(90deg, #34d399 0%, rgba(161,161,170,0.28) 50%, #e879f9 100%)",
  },
  { key: "saturation", label: "饱和度", type: "number", value: 1, min: 0, max: 2.5, step: 0.05, section: "color" },
  { key: "hue", label: "色相偏移（°）", type: "number", value: 0, min: -30, max: 30, step: 1, section: "color" },
  {
    key: "shadowTint", label: "暗部偏色（青蓝↔暖橙）", type: "number", value: 0, min: -1, max: 1, step: 0.05, section: "color",
    trackGradient: "linear-gradient(90deg, #22c1dc 0%, rgba(161,161,170,0.28) 50%, #f59e0b 100%)",
  },
  {
    key: "highlightTint", label: "亮部偏色（冷蓝↔暖金）", type: "number", value: 0, min: -1, max: 1, step: 0.05, section: "color",
    trackGradient: "linear-gradient(90deg, #60a5fa 0%, rgba(161,161,170,0.28) 50%, #fbbf24 100%)",
  },
  // 电影质感 (Finish)
  { key: "sharpness", label: "锐化/清晰度", type: "number", value: 0, min: 0, max: 3, step: 0.1, section: "finish" },
  { key: "vignette", label: "电影暗角", type: "number", value: 0, min: 0, max: 1, step: 0.05, section: "finish" },
  { key: "grain", label: "胶片颗粒", type: "number", value: 0, min: 0, max: 25, step: 1, section: "finish" },
]);

export const COLOR_GRADING_DEFAULTS: ColorGradingValues = {
  brightness: 0,
  contrast: 1,
  gamma: 1,
  highlights: 0,
  shadows: 0,
  fade: 0,
  temperature: 0,
  tint: 0,
  saturation: 1,
  hue: 0,
  shadowTint: 0,
  highlightTint: 0,
  sharpness: 0,
  vignette: 0,
  grain: 0,
};

export const COLOR_GRADING_PRESET_CATEGORIES: ColorGradingPresetCategory[] = markMessages([
  { id: "film", label: "电影胶片" },
  { id: "portraitEcom", label: "人像与电商" },
  { id: "atmosphere", label: "氛围风格" },
]);

export const COLOR_GRADING_PRESETS: ColorGradingPreset[] = markMessages([
  // 电影胶片
  {
    id: "kodak2383",
    label: "柯达 2383 青橙",
    category: "film",
    swatch: ["#0e7490", "#f59e0b"],
    values: { shadowTint: -0.45, highlightTint: 0.4, contrast: 1.16, saturation: 0.95, fade: 0.04, vignette: 0.25, grain: 6 },
  },
  {
    id: "fujiChrome",
    label: "富士 Classic Chrome",
    category: "film",
    swatch: ["#475569", "#a8a29e"],
    values: { contrast: 1.12, saturation: 0.85, shadows: -0.15, highlights: -0.1, tint: -0.1, fade: 0.05 },
  },
  {
    id: "hkVintage",
    label: "港风复古绿橙",
    category: "film",
    swatch: ["#047857", "#ea580c"],
    values: { tint: -0.28, temperature: 0.2, shadowTint: -0.35, highlightTint: 0.35, contrast: 1.14, fade: 0.06, grain: 8, vignette: 0.3 },
  },
  {
    id: "nolanCinema",
    label: "诺兰冷峻银幕",
    category: "film",
    swatch: ["#1e3a5f", "#94a3b8"],
    values: { temperature: -0.3, saturation: 0.72, contrast: 1.2, shadows: -0.2, shadowTint: -0.35, vignette: 0.3, sharpness: 0.3 },
  },
  {
    id: "vintageFade",
    label: "复古褪色胶片",
    category: "film",
    swatch: ["#78716c", "#d6b88e"],
    values: { fade: 0.14, contrast: 0.96, saturation: 0.82, temperature: 0.15, grain: 10, vignette: 0.2 },
  },
  {
    id: "blackGold",
    label: "黑金奢品",
    category: "film",
    swatch: ["#18181b", "#eab308"],
    values: { brightness: -0.04, contrast: 1.24, shadows: -0.28, highlightTint: 0.45, shadowTint: -0.15, saturation: 0.88, sharpness: 0.35, vignette: 0.35 },
  },
  // 人像与电商
  {
    id: "ecomClean",
    label: "电商通透净白",
    category: "portraitEcom",
    swatch: ["#e2e8f0", "#38bdf8"],
    values: { brightness: 0.05, contrast: 1.06, shadows: 0.22, highlights: -0.1, temperature: -0.05, saturation: 1.04, sharpness: 0.4 },
  },
  {
    id: "creamPortrait",
    label: "奶油肌人像",
    category: "portraitEcom",
    swatch: ["#fde68a", "#fbcfe8"],
    values: { brightness: 0.06, gamma: 1.08, shadows: 0.25, highlights: -0.15, contrast: 0.96, temperature: 0.1, tint: 0.08, saturation: 0.94 },
  },
  {
    id: "warmVlog",
    label: "暖调探店",
    category: "portraitEcom",
    swatch: ["#fb923c", "#fde047"],
    values: { brightness: 0.03, contrast: 1.08, temperature: 0.32, highlightTint: 0.25, saturation: 1.12, shadows: 0.12, sharpness: 0.2 },
  },
  {
    id: "brighten",
    label: "提亮画面",
    category: "portraitEcom",
    swatch: ["#cbd5e1", "#ffffff"],
    values: { brightness: 0.08, contrast: 1.05, shadows: 0.2 },
  },
  {
    id: "sharpen",
    label: "增强清晰度",
    category: "portraitEcom",
    swatch: ["#3b82f6", "#e0f2fe"],
    values: { contrast: 1.06, sharpness: 0.8 },
  },
  // 氛围风格
  {
    id: "jpFresh",
    label: "日系清透",
    category: "atmosphere",
    swatch: ["#93c5fd", "#e0f2fe"],
    values: { brightness: 0.06, gamma: 1.06, contrast: 0.94, saturation: 0.86, temperature: -0.18, shadowTint: -0.2, fade: 0.05 },
  },
  {
    id: "cyberNeon",
    label: "赛博霓虹",
    category: "atmosphere",
    swatch: ["#06b6d4", "#ec4899"],
    values: { contrast: 1.22, saturation: 1.38, tint: 0.28, shadowTint: -0.5, highlightTint: 0.25, vignette: 0.35, sharpness: 0.3 },
  },
  {
    id: "forestFilm",
    label: "森系胶片",
    category: "atmosphere",
    swatch: ["#166534", "#a3e635"],
    values: { contrast: 1.06, saturation: 0.88, tint: -0.18, temperature: 0.08, shadows: -0.12, fade: 0.07, vignette: 0.2 },
  },
  {
    id: "highContrastBw",
    label: "高反差黑白",
    category: "atmosphere",
    swatch: ["#09090b", "#f4f4f5"],
    values: { saturation: 0, contrast: 1.32, shadows: -0.2, highlights: 0.15, sharpness: 0.4, vignette: 0.3, grain: 8 },
  },
]);

const FIELD_MAP = new Map<ColorGradingKey, ColorGradingField>(
  COLOR_GRADING_FIELDS.map(field => [field.key, field]),
);

const EPS = 1e-4;

function clamp(value: number, min: number, max: number) {
  return value < min ? min : value > max ? max : value;
}

function formatNum(value: number, digits = 4) {
  const fixed = value.toFixed(digits);
  return fixed.replace(/\.?0+$/, "") || "0";
}

export function normalizeColorGradingValues(raw?: Record<string, string | number>): ColorGradingValues {
  const result = { ...COLOR_GRADING_DEFAULTS };
  if (!raw) return result;
  for (const field of COLOR_GRADING_FIELDS) {
    const candidate = raw[field.key];
    if (candidate === undefined || candidate === "") continue;
    const numeric = Number(candidate);
    if (!Number.isFinite(numeric)) continue;
    const clamped = clamp(numeric, field.min, field.max);
    result[field.key] = field.step === 1 ? Math.round(clamped) : clamped;
  }
  return result;
}

export function isDefaultColorGrading(raw?: Record<string, string | number>) {
  const values = normalizeColorGradingValues(raw);
  return COLOR_GRADING_FIELDS.every(field => Math.abs(values[field.key] - field.value) < EPS);
}

export function countModifiedColorGradingFields(raw?: Record<string, string | number>) {
  const values = normalizeColorGradingValues(raw);
  let count = 0;
  for (const field of COLOR_GRADING_FIELDS) {
    if (Math.abs(values[field.key] - field.value) >= EPS) count++;
  }
  return count;
}

export function getPresetColorGradingValues(preset: ColorGradingPreset): ColorGradingValues {
  return normalizeColorGradingValues({ ...COLOR_GRADING_DEFAULTS, ...preset.values });
}

export function findMatchingColorGradingPreset(raw?: Record<string, string | number>) {
  const current = normalizeColorGradingValues(raw);
  return COLOR_GRADING_PRESETS.find(preset => {
    const target = getPresetColorGradingValues(preset);
    return COLOR_GRADING_FIELDS.every(field => Math.abs(current[field.key] - target[field.key]) < EPS);
  });
}

export function formatColorGradingValue(key: ColorGradingKey, rawValue: number | string | undefined) {
  const field = FIELD_MAP.get(key);
  const value = Number.isFinite(Number(rawValue)) ? Number(rawValue) : (field?.value ?? 0);
  if (key === "hue") return `${value > 0 ? "+" : ""}${Math.round(value)}°`;
  if (key === "grain") return `${Math.round(value)}`;
  if (key === "vignette") return `${Math.round(value * 100)}%`;
  if (key === "contrast" || key === "gamma" || key === "saturation") return value.toFixed(2);
  if (key === "sharpness") return value.toFixed(1);
  const prefix = value > EPS ? "+" : "";
  return `${prefix}${value.toFixed(2)}`;
}

interface ColorBalanceCoeffs {
  rs: number; gs: number; bs: number;
  rm: number; gm: number; bm: number;
  rh: number; gh: number; bh: number;
}

function computeColorBalance(values: ColorGradingValues): ColorBalanceCoeffs {
  const { temperature, tint, shadowTint, highlightTint } = values;
  const shadowGreen = shadowTint < 0 ? -shadowTint * 0.06 : shadowTint * 0.04;
  const midShadowGreen = shadowTint < 0 ? -shadowTint * 0.025 : shadowTint * 0.015;
  return {
    rs: clamp(temperature * 0.14 + tint * 0.07 + shadowTint * 0.24, -0.85, 0.85),
    gs: clamp(temperature * 0.02 - tint * 0.12 + shadowGreen, -0.85, 0.85),
    bs: clamp(-temperature * 0.14 + tint * 0.07 - shadowTint * 0.26, -0.85, 0.85),
    rm: clamp(temperature * 0.14 + tint * 0.07 + shadowTint * 0.10, -0.85, 0.85),
    gm: clamp(temperature * 0.02 - tint * 0.12 + midShadowGreen, -0.85, 0.85),
    bm: clamp(-temperature * 0.14 + tint * 0.07 - shadowTint * 0.11, -0.85, 0.85),
    rh: clamp(temperature * 0.14 + tint * 0.07 + highlightTint * 0.18, -0.85, 0.85),
    gh: clamp(temperature * 0.02 - tint * 0.12 + highlightTint * 0.07, -0.85, 0.85),
    bh: clamp(-temperature * 0.14 + tint * 0.07 - highlightTint * 0.20, -0.85, 0.85),
  };
}

function hasColorBalance(values: ColorGradingValues) {
  return (
    Math.abs(values.temperature) >= EPS
    || Math.abs(values.tint) >= EPS
    || Math.abs(values.shadowTint) >= EPS
    || Math.abs(values.highlightTint) >= EPS
  );
}

/**
 * Computes 5 strictly monotonic master tone-curve control points at x = [0, 0.25, 0.5, 0.75, 1].
 * Toe fade uses f(p) = p + fade * (1 - p)^2 whose derivative is 1 - 2*fade*(1-p) >= 0.30 > 0
 * for all fade in [0, 0.35], mathematically guaranteeing strict monotonicity for every input.
 */
function buildToneCurveY(values: ColorGradingValues): [number, number, number, number, number] {
  const { shadows, highlights, fade } = values;
  const p0 = 0;
  const p25 = clamp(0.25 + shadows * 0.14, 0.04, 0.46);
  const p50 = clamp(0.5 + (shadows + highlights) * 0.035, Math.max(0.25, p25 + 0.05), 0.75);
  const p75 = clamp(0.75 + highlights * 0.14, Math.max(0.54, p50 + 0.05), 0.96);
  const p100 = 1;
  const applyFade = (p: number) => clamp(p + fade * (1 - p) * (1 - p), 0, 1);
  return [applyFade(p0), applyFade(p25), applyFade(p50), applyFade(p75), applyFade(p100)];
}

function hasToneCurve(values: ColorGradingValues) {
  return (
    Math.abs(values.shadows) >= EPS
    || Math.abs(values.highlights) >= EPS
    || values.fade >= EPS
  );
}

const CURVE_XS = [0, 0.25, 0.5, 0.75, 1] as const;

/** Fritsch-Carlson monotone piecewise cubic Hermite spline evaluator (zero overshoot). */
function createToneCurveEvaluator(ys: readonly [number, number, number, number, number]) {
  const n = CURVE_XS.length;
  const d: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    d.push((ys[i + 1]! - ys[i]!) / (CURVE_XS[i + 1]! - CURVE_XS[i]!));
  }
  const m = [d[0]!, 0, 0, 0, d[n - 2]!];
  for (let i = 1; i < n - 1; i++) {
    m[i] = d[i - 1]! * d[i]! <= 0 ? 0 : (d[i - 1]! + d[i]!) * 0.5;
  }
  for (let i = 0; i < n - 1; i++) {
    if (Math.abs(d[i]!) < 1e-9) {
      m[i] = 0;
      m[i + 1] = 0;
    } else {
      const a = m[i]! / d[i]!;
      const b = m[i + 1]! / d[i]!;
      const norm = Math.hypot(a, b);
      if (norm > 3) {
        const scale = 3 / norm;
        m[i] = scale * a * d[i]!;
        m[i + 1] = scale * b * d[i]!;
      }
    }
  }
  return (x: number) => {
    const cx = clamp(x, 0, 1);
    const seg = cx >= 1 ? n - 2 : Math.min(n - 2, Math.floor(cx * 4));
    const h = CURVE_XS[seg + 1]! - CURVE_XS[seg]!;
    const t = (cx - CURVE_XS[seg]!) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    const h00 = 2 * t3 - 3 * t2 + 1;
    const h10 = t3 - 2 * t2 + t;
    const h01 = -2 * t3 + 3 * t2;
    const h11 = t3 - t2;
    return clamp(h00 * ys[seg]! + h10 * h * m[seg]! + h01 * ys[seg + 1]! + h11 * h * m[seg + 1]!, 0, 1);
  };
}

function applyColorBalanceChannel(v: number, s: number, m: number, h: number) {
  // Matches FFmpeg vf_colorbalance shadow/midtone/highlight ramp weighting (ws + wm + wh = 1, scale = 0.7).
  const ws = clamp((0.295 - v) / 0.25, 0, 1);
  const wh = clamp((v - 0.24) / 0.25, 0, 1);
  const wm = clamp(1 - ws - wh, 0, 1);
  return clamp(v + (s * ws + m * wm + h * wh) * 0.7, 0, 1);
}

/**
 * Computes the 3x3 linear matrix + constant offset for brightness, contrast, saturation, and hue.
 * Matches FFmpeg eq (luma contrast + chroma saturation) followed by hue rotation.
 */
function buildLinearColorMatrix(values: ColorGradingValues) {
  const { brightness, contrast, saturation, hue } = values;
  const offset = brightness + (1 - contrast) * 0.5;
  const luma = [0.299, 0.587, 0.114];
  const eqRows = [0, 1, 2].map(row =>
    luma.map((weight, col) => weight * (contrast - saturation) + (row === col ? saturation : 0)),
  );
  if (Math.abs(hue) < EPS) {
    return {
      m: [
        eqRows[0]![0]!, eqRows[0]![1]!, eqRows[0]![2]!,
        eqRows[1]![0]!, eqRows[1]![1]!, eqRows[1]![2]!,
        eqRows[2]![0]!, eqRows[2]![1]!, eqRows[2]![2]!,
      ] as const,
      offset,
    };
  }
  const rad = (hue * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  // W3C SVG hueRotate matrix (rows sum to 1, matches FFmpeg hue=h=<deg> rotation direction)
  const hMat = [
    [0.213 + cos * 0.787 - sin * 0.213, 0.715 - cos * 0.715 - sin * 0.715, 0.072 - cos * 0.072 + sin * 0.928],
    [0.213 - cos * 0.213 + sin * 0.143, 0.715 + cos * 0.285 + sin * 0.140, 0.072 - cos * 0.072 - sin * 0.283],
    [0.213 - cos * 0.213 - sin * 0.787, 0.715 - cos * 0.715 + sin * 0.715, 0.072 + cos * 0.928 + sin * 0.072],
  ];
  const out: number[] = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      out.push(
        hMat[r]![0]! * eqRows[0]![c]! +
        hMat[r]![1]! * eqRows[1]![c]! +
        hMat[r]![2]! * eqRows[2]![c]!,
      );
    }
  }
  return {
    m: out as unknown as readonly [number, number, number, number, number, number, number, number, number],
    offset,
  };
}

function computeVignetteParams(vignette: number) {
  if (vignette <= EPS) return { opacity: 0, angle: 0 };
  const opacity = clamp(vignette * 0.88, 0, 0.92);
  // Exact inverse of FFmpeg vf_vignette corner attenuation cos(angle)^4 = 1 - opacity
  const angle = Math.acos(Math.pow(1 - opacity, 0.25));
  return { opacity, angle };
}

function buildChannelLuts(values: ColorGradingValues, steps: number) {
  const gammaInv = 1 / values.gamma;
  const useGamma = Math.abs(values.gamma - 1) >= EPS;
  const useCurve = hasToneCurve(values);
  const evalCurve = useCurve ? createToneCurveEvaluator(buildToneCurveY(values)) : undefined;
  const useBalance = hasColorBalance(values);
  const cb = useBalance ? computeColorBalance(values) : undefined;
  const r = new Float32Array(steps);
  const g = new Float32Array(steps);
  const b = new Float32Array(steps);
  const denom = steps - 1;
  for (let i = 0; i < steps; i++) {
    let v = i / denom;
    if (useGamma) v = Math.pow(v, gammaInv);
    if (evalCurve) v = evalCurve(v);
    if (cb) {
      r[i] = applyColorBalanceChannel(v, cb.rs, cb.rm, cb.rh);
      g[i] = applyColorBalanceChannel(v, cb.gs, cb.gm, cb.gh);
      b[i] = applyColorBalanceChannel(v, cb.bs, cb.bm, cb.bh);
    } else {
      r[i] = v;
      g[i] = v;
      b[i] = v;
    }
  }
  return { r, g, b };
}

export function buildSvgFilterParams(raw?: Record<string, string | number>): SvgFilterParams {
  const values = normalizeColorGradingValues(raw);
  const { m, offset } = buildLinearColorMatrix(values);
  const colorMatrix = [
    m[0], m[1], m[2], 0, offset,
    m[3], m[4], m[5], 0, offset,
    m[6], m[7], m[8], 0, offset,
    0, 0, 0, 1, 0,
  ].map(n => formatNum(n, 5)).join(" ");

  const luts = buildChannelLuts(values, 33);
  const toTable = (arr: Float32Array) => Array.from(arr, n => formatNum(n, 4)).join(" ");

  const sharpness = values.sharpness;
  const weights = [1, 4, 6, 4, 1];
  const sharpenKernel = sharpness > EPS
    ? weights.flatMap((x, i) => weights.map((y, j) => formatNum((i === 2 && j === 2 ? 1 + sharpness : 0) - (sharpness * x * y) / 256, 5))).join(" ")
    : "";

  const { opacity: vignetteOpacity } = computeVignetteParams(values.vignette);
  const grainOpacity = values.grain > EPS ? clamp((values.grain / 25) * 0.34, 0, 0.38) : 0;

  return {
    colorMatrix,
    redCurve: toTable(luts.r),
    greenCurve: toTable(luts.g),
    blueCurve: toTable(luts.b),
    sharpness,
    sharpenKernel,
    vignetteOpacity,
    grainOpacity,
  };
}

export function buildFfmpegColorFilter(raw?: Record<string, string | number>): string {
  const values = normalizeColorGradingValues(raw);
  const filters: string[] = [];

  const eqParts: string[] = [];
  if (Math.abs(values.brightness) >= EPS) eqParts.push(`brightness=${formatNum(values.brightness, 3)}`);
  if (Math.abs(values.contrast - 1) >= EPS) eqParts.push(`contrast=${formatNum(values.contrast, 3)}`);
  if (Math.abs(values.saturation - 1) >= EPS) eqParts.push(`saturation=${formatNum(values.saturation, 3)}`);
  if (Math.abs(values.gamma - 1) >= EPS) eqParts.push(`gamma=${formatNum(values.gamma, 3)}`);
  if (eqParts.length) filters.push(`eq=${eqParts.join(":")}`);

  if (hasToneCurve(values)) {
    const ys = buildToneCurveY(values);
    const points = CURVE_XS.map((x, idx) => `${formatNum(x, 2)}/${formatNum(ys[idx]!, 4)}`).join(" ");
    filters.push(`curves=master='${points}'`);
  }

  if (hasColorBalance(values)) {
    const cb = computeColorBalance(values);
    const cbEntries: [string, number][] = [
      ["rs", cb.rs], ["gs", cb.gs], ["bs", cb.bs],
      ["rm", cb.rm], ["gm", cb.gm], ["bm", cb.bm],
      ["rh", cb.rh], ["gh", cb.gh], ["bh", cb.bh],
    ];
    const cbParts = cbEntries
      .filter(([, val]) => Math.abs(val) >= EPS)
      .map(([key, val]) => `${key}=${formatNum(val, 4)}`);
    if (cbParts.length) filters.push(`colorbalance=${cbParts.join(":")}`);
  }

  if (Math.abs(values.hue) >= EPS) {
    filters.push(`hue=h=${Math.round(values.hue)}`);
  }

  if (values.sharpness > EPS) {
    filters.push(`unsharp=5:5:${formatNum(values.sharpness, 2)}`);
  }

  if (values.vignette > EPS) {
    const { angle } = computeVignetteParams(values.vignette);
    filters.push(`vignette=angle=${formatNum(angle, 4)}`);
  }

  if (values.grain > EPS) {
    filters.push(`noise=alls=${Math.round(values.grain)}:allf=t+u`);
  }

  return filters.length ? filters.join(",") : "null";
}

export function applyColorGradingToImageData(imageData: ImageData, raw?: Record<string, string | number>): ImageData {
  const values = normalizeColorGradingValues(raw);
  if (isDefaultColorGrading(values)) return imageData;

  const { data, width, height } = imageData;
  const totalPixels = width * height;
  if (!totalPixels) return imageData;

  const needMatrix =
    Math.abs(values.brightness) >= EPS
    || Math.abs(values.contrast - 1) >= EPS
    || Math.abs(values.saturation - 1) >= EPS
    || Math.abs(values.hue) >= EPS;

  const luts = buildChannelLuts(values, 256);
  const lutR = new Uint8Array(256);
  const lutG = new Uint8Array(256);
  const lutB = new Uint8Array(256);
  for (let i = 0; i < 256; i++) {
    lutR[i] = Math.round(clamp(luts.r[i]!, 0, 1) * 255);
    lutG[i] = Math.round(clamp(luts.g[i]!, 0, 1) * 255);
    lutB[i] = Math.round(clamp(luts.b[i]!, 0, 1) * 255);
  }

  if (needMatrix) {
    const { m, offset } = buildLinearColorMatrix(values);
    const [m0, m1, m2, m3, m4, m5, m6, m7, m8] = m;
    const off255 = offset * 255 + 0.5;
    for (let i = 0; i < data.length; i += 4) {
      const r0 = data[i]!;
      const g0 = data[i + 1]!;
      const b0 = data[i + 2]!;
      const rv = m0 * r0 + m1 * g0 + m2 * b0 + off255;
      const gv = m3 * r0 + m4 * g0 + m5 * b0 + off255;
      const bv = m6 * r0 + m7 * g0 + m8 * b0 + off255;
      data[i] = lutR[rv <= 0 ? 0 : rv >= 255 ? 255 : rv | 0]!;
      data[i + 1] = lutG[gv <= 0 ? 0 : gv >= 255 ? 255 : gv | 0]!;
      data[i + 2] = lutB[bv <= 0 ? 0 : bv >= 255 ? 255 : bv | 0]!;
    }
  } else {
    for (let i = 0; i < data.length; i += 4) {
      data[i] = lutR[data[i]!]!;
      data[i + 1] = lutG[data[i + 1]!]!;
      data[i + 2] = lutB[data[i + 2]!]!;
    }
  }

  // Fast unrolled 3x3 unsharp mask when sharpness > 0
  if (values.sharpness > EPS && width >= 3 && height >= 3) {
    const src = new Uint8ClampedArray(data);
    const amount = values.sharpness * 0.65;
    const rowStride = width * 4;
    for (let y = 1; y < height - 1; y++) {
      const rowOffset = y * rowStride;
      for (let x = 1; x < width - 1; x++) {
        const idx = rowOffset + x * 4;
        const up = idx - rowStride;
        const dn = idx + rowStride;

        const rC = src[idx]!;
        const rBlur = (
          src[up - 4]! + (src[up]! << 1) + src[up + 4]! +
          (src[idx - 4]! << 1) + (rC << 2) + (src[idx + 4]! << 1) +
          src[dn - 4]! + (src[dn]! << 1) + src[dn + 4]!
        ) * 0.0625;
        data[idx] = rC + (rC - rBlur) * amount + 0.5;

        const gC = src[idx + 1]!;
        const gBlur = (
          src[up - 3]! + (src[up + 1]! << 1) + src[up + 5]! +
          (src[idx - 3]! << 1) + (gC << 2) + (src[idx + 5]! << 1) +
          src[dn - 3]! + (src[dn + 1]! << 1) + src[dn + 5]!
        ) * 0.0625;
        data[idx + 1] = gC + (gC - gBlur) * amount + 0.5;

        const bC = src[idx + 2]!;
        const bBlur = (
          src[up - 2]! + (src[up + 2]! << 1) + src[up + 6]! +
          (src[idx - 2]! << 1) + (bC << 2) + (src[idx + 6]! << 1) +
          src[dn - 2]! + (src[dn + 2]! << 1) + src[dn + 6]!
        ) * 0.0625;
        data[idx + 2] = bC + (bC - bBlur) * amount + 0.5;
      }
    }
  }

  // Radial vignette (precomputed d^2 -> cos^4 LUT) + deterministic inline film grain
  const useVignette = values.vignette > EPS;
  const useGrain = values.grain > EPS;
  if (useVignette || useGrain) {
    const { angle } = computeVignetteParams(values.vignette);
    const vignetteLut = useVignette ? new Float32Array(1025) : undefined;
    if (vignetteLut) {
      for (let i = 0; i <= 1024; i++) {
        const c = Math.cos(angle * Math.sqrt(i / 1024));
        const c2 = c * c;
        vignetteLut[i] = c2 * c2;
      }
    }
    const cx = (width - 1) * 0.5;
    const cy = (height - 1) * 0.5;
    const invMaxR = 1 / Math.max(1, Math.hypot(cx, cy));
    const dx2 = new Float32Array(width);
    for (let x = 0; x < width; x++) {
      const dx = (x - cx) * invMaxR;
      dx2[x] = dx * dx;
    }
    const grainScale = values.grain * 1.45 * 2.3283064365386963e-10;
    let seed = (0x9e3779b9 ^ Math.imul(width, 73856093) ^ Math.imul(height, 19349663)) >>> 0 || 1;

    for (let y = 0; y < height; y++) {
      const dy = (y - cy) * invMaxR;
      const dySq = dy * dy;
      const rowOffset = y * width * 4;
      for (let x = 0; x < width; x++) {
        const idx = rowOffset + x * 4;
        let r = data[idx]!;
        let g = data[idx + 1]!;
        let b = data[idx + 2]!;
        if (vignetteLut) {
          const d2 = dx2[x]! + dySq;
          const factor = vignetteLut[d2 >= 1 ? 1024 : (d2 * 1024) | 0]!;
          r *= factor;
          g *= factor;
          b *= factor;
        }
        if (useGrain) {
          seed ^= seed << 13;
          seed ^= seed >>> 17;
          seed ^= seed << 5;
          const u1 = seed >>> 0;
          seed ^= seed << 13;
          seed ^= seed >>> 17;
          seed ^= seed << 5;
          const delta = (u1 - (seed >>> 0)) * grainScale;
          r += delta;
          g += delta;
          b += delta;
        }
        data[idx] = r + 0.5;
        data[idx + 1] = g + 0.5;
        data[idx + 2] = b + 0.5;
      }
    }
  }

  return imageData;
}

export function computeColorGradingHistogram(
  pixels: Uint8ClampedArray,
  raw?: Record<string, string | number>,
  original = false,
): RgbHistogramData {
  const rBins = new Uint32Array(256);
  const gBins = new Uint32Array(256);
  const bBins = new Uint32Array(256);
  const lumaBins = new Uint32Array(256);
  const values = normalizeColorGradingValues(raw);
  const identity = original || isDefaultColorGrading(values);

  if (identity) {
    for (let i = 0; i < pixels.length; i += 4) {
      const r = pixels[i]!;
      const g = pixels[i + 1]!;
      const b = pixels[i + 2]!;
      rBins[r]!++;
      gBins[g]!++;
      bBins[b]!++;
      lumaBins[Math.min(255, Math.round(0.299 * r + 0.587 * g + 0.114 * b))]!++;
    }
  } else {
    const { m, offset } = buildLinearColorMatrix(values);
    const [m0, m1, m2, m3, m4, m5, m6, m7, m8] = m;
    const off255 = offset * 255;
    const luts = buildChannelLuts(values, 256);
    const lutR = new Uint8Array(256);
    const lutG = new Uint8Array(256);
    const lutB = new Uint8Array(256);
    for (let i = 0; i < 256; i++) {
      lutR[i] = Math.round(clamp(luts.r[i]!, 0, 1) * 255);
      lutG[i] = Math.round(clamp(luts.g[i]!, 0, 1) * 255);
      lutB[i] = Math.round(clamp(luts.b[i]!, 0, 1) * 255);
    }
    for (let i = 0; i < pixels.length; i += 4) {
      const r0 = pixels[i]!;
      const g0 = pixels[i + 1]!;
      const b0 = pixels[i + 2]!;
      const r = lutR[clamp(Math.round(m0 * r0 + m1 * g0 + m2 * b0 + off255), 0, 255)]!;
      const g = lutG[clamp(Math.round(m3 * r0 + m4 * g0 + m5 * b0 + off255), 0, 255)]!;
      const b = lutB[clamp(Math.round(m6 * r0 + m7 * g0 + m8 * b0 + off255), 0, 255)]!;
      rBins[r]!++;
      gBins[g]!++;
      bBins[b]!++;
      lumaBins[Math.min(255, Math.round(0.299 * r + 0.587 * g + 0.114 * b))]!++;
    }
  }

  // Ignore extreme 0 / 255 clipping spikes when normalizing vertical height so midtones stay readable
  let max = 1;
  for (let i = 2; i < 254; i++) {
    const peak = Math.max(rBins[i]!, gBins[i]!, bBins[i]!);
    if (peak > max) max = peak;
  }
  const edgePeak = Math.max(rBins[0]!, gBins[0]!, bBins[0]!, rBins[255]!, gBins[255]!, bBins[255]!);
  if (max <= 1 && edgePeak > max) max = edgePeak;

  return { r: rBins, g: gBins, b: bBins, luma: lumaBins, max };
}

export function drawRgbHistogram(canvas: HTMLCanvasElement, histogram: RgbHistogramData) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cssWidth = canvas.clientWidth || 168;
  const cssHeight = canvas.clientHeight || 44;
  const targetWidth = Math.max(1, Math.round(cssWidth * dpr));
  const targetHeight = Math.max(1, Math.round(cssHeight * dpr));
  if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
    canvas.width = targetWidth;
    canvas.height = targetHeight;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssWidth, cssHeight);

  // Subtle quartile guides (25% / 50% / 75%)
  ctx.strokeStyle = "rgba(148, 163, 184, 0.18)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const frac of [0.25, 0.5, 0.75]) {
    const x = Math.round(cssWidth * frac) + 0.5;
    ctx.moveTo(x, 2);
    ctx.lineTo(x, cssHeight - 2);
  }
  ctx.stroke();

  const drawChannel = (bins: Uint32Array, fill: string, stroke: string) => {
    ctx.beginPath();
    ctx.moveTo(0, cssHeight);
    for (let i = 0; i < 256; i++) {
      const x = (i / 255) * cssWidth;
      const ratio = Math.min(1, bins[i]! / histogram.max);
      // Slight gamma compression makes subtle tonal tails legible like DaVinci scopes
      const h = Math.pow(ratio, 0.78) * (cssHeight - 3);
      ctx.lineTo(x, cssHeight - h);
    }
    ctx.lineTo(cssWidth, cssHeight);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  };

  ctx.save();
  ctx.globalCompositeOperation = "screen";
  drawChannel(histogram.r, "rgba(239, 68, 68, 0.36)", "rgba(248, 113, 113, 0.8)");
  drawChannel(histogram.g, "rgba(34, 197, 94, 0.34)", "rgba(74, 222, 128, 0.8)");
  drawChannel(histogram.b, "rgba(59, 130, 246, 0.38)", "rgba(96, 165, 250, 0.85)");
  ctx.restore();
}
