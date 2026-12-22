import { markMessages } from "@toonflow/i18n/vue";
import { z } from "@toonflow/nodes-scaffold/runtime";

export type LightingPresetCategoryId = "cinema" | "studio" | "mood";
export type LightingHardness = "soft" | "natural" | "hard" | "volumetric";
export type LightingColorGrade =
  | ""
  | "kodak2383"
  | "fujiChrome"
  | "hkVintage"
  | "jpCream"
  | "blackGold"
  | "cyberNeon"
  | "ecomClean";

export const lightingPresetCategories = markMessages([
  { id: "cinema", label: "影视布光", tabLabel: "影视布光" },
  { id: "studio", label: "棚拍人像电商", tabLabel: "棚拍电商" },
  { id: "mood", label: "氛围风格", tabLabel: "氛围风格" },
] as const);

export const lightingHardnessOptions = markMessages([
  { value: "soft", label: "柔光", desc: "柔光箱" },
  { value: "natural", label: "自然", desc: "自然光" },
  { value: "hard", label: "硬光", desc: "聚光硬光" },
  { value: "volumetric", label: "体积光", desc: "体积光束" },
] as const);

export const lightingColorGradeOptions = markMessages([
  { value: "", label: "原色自然" },
  { value: "kodak2383", label: "柯达 2383 青橙" },
  { value: "fujiChrome", label: "富士胶片" },
  { value: "hkVintage", label: "港风绿橙" },
  { value: "jpCream", label: "日系奶油" },
  { value: "blackGold", label: "黑金奢品" },
  { value: "cyberNeon", label: "赛博霓虹" },
  { value: "ecomClean", label: "电商净白" },
] as const);

export const lightingKelvinSwatches = markMessages([
  { kelvin: "2700K", label: "2700K 暖烛光", color: "#ffaa55" },
  { kelvin: "3200K", label: "3200K 钨丝暖", color: "#ffd099" },
  { kelvin: "4500K", label: "4500K 柔暖白", color: "#ffebd2" },
  { kelvin: "5600K", label: "5600K 标准日光", color: "#ffffff" },
  { kelvin: "7500K", label: "7500K 阴天冷白", color: "#cce0ff" },
  { kelvin: "9500K", label: "9500K 冰蓝冷光", color: "#72a7ff" },
] as const);

export interface LightingPreset {
  readonly id: string;
  readonly label: string;
  readonly category: LightingPresetCategoryId;
  readonly prompt: string;
  readonly settings: Partial<LightingSettings>;
}

export const lightingPresets = markMessages([
  // 影视布光 (Cinema)
  {
    id: "rembrandt",
    label: "伦勃朗光",
    category: "cinema",
    prompt: "classic Rembrandt chiaroscuro lighting with a 45-degree elevated side key forming a small luminous triangle on the shadowed cheek, sculpted facial modeling and rich cinematic tonal depth",
    settings: { azimuth: -45, elevation: 40, brightness: 58, lightColor: "#ffebd2", rimLight: false, hardness: "natural", ambient: 30, colorGrade: "" },
  },
  {
    id: "split",
    label: "劈裂光·强戏剧",
    category: "cinema",
    prompt: "dramatic 90-degree side split illumination dividing the subject cleanly into a luminous lit half and a deep shadow half for intense theatrical tension",
    settings: { azimuth: -90, elevation: 10, brightness: 65, lightColor: "#ffffff", rimLight: false, hardness: "hard", ambient: 15, colorGrade: "" },
  },
  {
    id: "tyndall",
    label: "丁达尔体积光",
    category: "cinema",
    prompt: "directional diagonal shafts of volumetric Tyndall light cutting through delicate atmospheric haze with luminous air scatter and layered spatial depth",
    settings: { azimuth: -60, elevation: 50, brightness: 72, lightColor: "#ffebd2", rimLight: true, rimAzimuth: -140, rimElevation: 35, rimBrightness: 60, rimColor: "#ffd099", hardness: "volumetric", ambient: 40, colorGrade: "" },
  },
  {
    id: "noir",
    label: "暗影悬疑",
    category: "cinema",
    prompt: "restrained low-key illumination, dense shadow areas and selective highlights for a tense monochromatic cinematic mood",
    settings: { azimuth: -90, elevation: 30, brightness: 15, lightColor: "#ffffff", rimLight: false, hardness: "hard", ambient: 15, colorGrade: "" },
  },
  {
    id: "steel",
    label: "冷灰银幕",
    category: "cinema",
    prompt: "muted steel-blue and slate-grey cinematic lighting, controlled saturation, crisp tonal separation and subtle cool shadows",
    settings: { azimuth: 45, elevation: 25, brightness: 40, lightColor: "#b7c9db", rimLight: false, hardness: "natural", ambient: 35, colorGrade: "" },
  },
  {
    id: "blue",
    label: "冰蓝背光",
    category: "cinema",
    prompt: "a cool blue backlight separating the silhouette from the scene, restrained frontal fill and a luminous atmospheric edge",
    settings: { azimuth: 0, elevation: 20, brightness: 25, lightColor: "#ffffff", rimLight: true, rimAzimuth: -180, rimElevation: 20, rimBrightness: 70, rimColor: "#72a7ff", hardness: "natural", ambient: 30, colorGrade: "" },
  },
  // 棚拍人像电商 (Studio)
  {
    id: "butterfly",
    label: "蝴蝶光·美妆",
    category: "studio",
    prompt: "glamorous beauty butterfly illumination centered above the camera axis, casting a delicate symmetrical butterfly shadow beneath the nose with flattering silky skin highlights",
    settings: { azimuth: 0, elevation: 45, brightness: 70, lightColor: "#ffebd2", rimLight: true, rimAzimuth: -180, rimElevation: 30, rimBrightness: 45, rimColor: "#ffffff", hardness: "soft", ambient: 68, colorGrade: "jpCream" },
  },
  {
    id: "ecomStudio",
    label: "电商棚拍三点光",
    category: "studio",
    prompt: "clean commercial three-point studio illumination with broad wrap-around diffused key, lifted clean shadows, crisp edge separation and accurate neutral color fidelity",
    settings: { azimuth: -35, elevation: 30, brightness: 75, lightColor: "#ffffff", rimLight: true, rimAzimuth: 145, rimElevation: 25, rimBrightness: 60, rimColor: "#cce0ff", hardness: "soft", ambient: 75, colorGrade: "ecomClean" },
  },
  {
    id: "blackGold",
    label: "黑金奢品光",
    category: "studio",
    prompt: "high-contrast luxury editorial lighting with sculpted warm golden specular highlights, deep obsidian shadows and refined metallic rim separation",
    settings: { azimuth: -55, elevation: 35, brightness: 48, lightColor: "#ffd099", rimLight: true, rimAzimuth: 135, rimElevation: 25, rimBrightness: 72, rimColor: "#ffaa55", hardness: "hard", ambient: 20, colorGrade: "blackGold" },
  },
  {
    id: "portrait",
    label: "经典肖像",
    category: "studio",
    prompt: "a sculpted portrait key light from the upper side, a small triangular highlight on the shadowed cheek and rich painterly tonal depth",
    settings: { azimuth: -45, elevation: 35, brightness: 50, lightColor: "#ffffff", rimLight: false, hardness: "soft", ambient: 45, colorGrade: "" },
  },
  {
    id: "golden",
    label: "金色柔光",
    category: "studio",
    prompt: "gentle late-afternoon golden light, smooth luminous skin highlights and delicate warm reflections with natural shadow detail",
    settings: { azimuth: -45, elevation: 15, brightness: 65, lightColor: "#ffd28a", rimLight: false, hardness: "soft", ambient: 55, colorGrade: "" },
  },
  // 氛围风格 (Mood)
  {
    id: "wongKarWai",
    label: "港风绿橙",
    category: "mood",
    prompt: "moody 1990s Hong Kong cinema illumination blending warm tungsten-amber key glow with emerald-green shadow atmosphere and nostalgic nocturnal allure",
    settings: { azimuth: -65, elevation: 15, brightness: 52, lightColor: "#ffaa55", rimLight: true, rimAzimuth: 140, rimElevation: 15, rimBrightness: 55, rimColor: "#5ee8a0", hardness: "natural", ambient: 35, colorGrade: "hkVintage" },
  },
  {
    id: "jpMorning",
    label: "日系清透晨光",
    category: "mood",
    prompt: "fresh translucent Japanese morning window illumination with airy cool-neutral highlights, open soft shadows and delicate pastel purity",
    settings: { azimuth: 40, elevation: 25, brightness: 78, lightColor: "#cce0ff", rimLight: false, hardness: "soft", ambient: 78, colorGrade: "jpCream" },
  },
  {
    id: "film",
    label: "柔曝胶片",
    category: "mood",
    prompt: "airy high-key exposure with gently faded highlights, broad soft illumination and a subtle analogue-film finish",
    settings: { azimuth: 0, elevation: 25, brightness: 85, lightColor: "#fff3dd", rimLight: false, hardness: "soft", ambient: 65, colorGrade: "" },
  },
  {
    id: "sunset",
    label: "暮色暖调",
    category: "mood",
    prompt: "low amber sunset illumination, elongated soft shadows and warm nostalgic color with a dreamy dusk atmosphere",
    settings: { azimuth: -120, elevation: 10, brightness: 65, lightColor: "#ffad69", rimLight: true, rimAzimuth: 150, rimElevation: 10, rimBrightness: 50, rimColor: "#ffc078", hardness: "natural", ambient: 45, colorGrade: "" },
  },
  {
    id: "neon",
    label: "霓虹夜色",
    category: "mood",
    prompt: "contrasting cyan and pink light spilling across existing surfaces, vivid nocturnal color separation and a futuristic urban mood",
    settings: { azimuth: 90, elevation: 10, brightness: 55, lightColor: "#52e5ec", rimLight: true, rimAzimuth: -135, rimElevation: 15, rimBrightness: 65, rimColor: "#ff67ca", hardness: "natural", ambient: 35, colorGrade: "cyberNeon" },
  },
] as const);

const lightingSchema = z.object({
  azimuth: z.number().finite().transform(value => ((value + 180) % 360 + 360) % 360 - 180).catch(0),
  elevation: z.number().finite().transform(value => Math.max(-90, Math.min(90, value))).catch(0),
  brightness: z.number().finite().transform(value => Math.max(0, Math.min(100, value))).catch(50),
  lightColor: z.string().regex(/^(#[\da-f]{6})?$/i).transform(value => value ? value.toLowerCase() : "#ffffff").catch("#ffffff"),
  rimLight: z.boolean().catch(false),
  rimAzimuth: z.number().finite().transform(value => ((value + 180) % 360 + 360) % 360 - 180).catch(-180),
  rimElevation: z.number().finite().transform(value => Math.max(-90, Math.min(90, value))).catch(20),
  rimBrightness: z.number().finite().transform(value => Math.max(0, Math.min(100, value))).catch(50),
  rimColor: z.string().regex(/^(#[\da-f]{6})?$/i).transform(value => value ? value.toLowerCase() : "#ffffff").catch("#ffffff"),
  hardness: z.enum(["soft", "natural", "hard", "volumetric"]).catch("natural"),
  ambient: z.number().finite().transform(value => Math.max(0, Math.min(100, value))).catch(50),
  colorGrade: z.enum(["", "kodak2383", "fujiChrome", "hkVintage", "jpCream", "blackGold", "cyberNeon", "ecomClean"]).catch(""),
  preset: z.string().refine(value => !value || lightingPresets.some(item => item.id === value)).catch(""),
  smartMode: z.boolean().catch(false),
  smartDesc: z.string().catch(""),
  model: z.string().catch(""),
  size: z.string().catch(""),
  ratio: z.string().catch(""),
});
export type LightingSettings = z.infer<typeof lightingSchema>;

export function readLightingSettings(value: unknown): LightingSettings {
  return lightingSchema.parse(value && typeof value === "object" && !Array.isArray(value) ? value : {});
}

export function getLightingPosition(azimuth: number, elevation: number) {
  const settings = readLightingSettings({ azimuth, elevation });
  const horizontal = settings.azimuth * Math.PI / 180;
  const vertical = settings.elevation * Math.PI / 180;
  return {
    x: Math.cos(vertical) * Math.sin(horizontal),
    y: Math.sin(vertical),
    z: Math.cos(vertical) * Math.cos(horizontal),
  };
}

export function getLightingDirection(azimuth: number, elevation: number, source: "key" | "rim" = "key") {
  const settings = readLightingSettings({ azimuth, elevation });
  const position = getLightingPosition(settings.azimuth, settings.elevation);
  const side = settings.azimuth < 0 ? "LEFT" : "RIGHT";
  const rear = Math.abs(settings.azimuth) > 90;
  const horizontal = settings.azimuth === 0 ? "on the reference-camera side of the subject"
    : settings.azimuth === -180 ? "behind the subject, opposite the reference camera"
      : Math.abs(settings.azimuth) === 90 ? `directly to reference-image ${side} of the subject`
        : `${rear ? "behind the subject" : "on the reference-camera side"}, toward reference-image ${side}`;
  const vertical = settings.elevation === 0 ? "at subject-center height"
    : `${Math.abs(settings.elevation)} degrees ${settings.elevation > 0 ? "above" : "below"} the horizontal plane through the subject center`;
  const placement = Math.abs(settings.elevation) === 90
    ? `directly ${settings.elevation > 0 ? "above" : "below"} the subject center`
    : `${horizontal}, ${vertical}`;
  const effect = rear && Math.abs(settings.elevation) < 90
    ? "This is backlighting: illuminate surfaces facing this rear source and visible silhouette edges, not frontal fill from the camera side."
    : "Illuminate surfaces facing this source; shadows fall away from the source according to the scene geometry.";
  return `Place the unseen ${source} light source ${placement}, at azimuth ${settings.azimuth} degrees and elevation ${settings.elevation} degrees. Its normalized source position is (${Number(position.x.toFixed(3))}, ${Number(position.y.toFixed(3))}, ${Number(position.z.toFixed(3))}), where +X is reference-image RIGHT, +Y is UP and +Z points toward the original camera. Light travels FROM this position TOWARD the subject center, not in the named source-side direction. ${effect}`;
}

const HARDNESS_PROMPTS: Record<LightingHardness, string> = {
  soft: "broad diffused illumination with silky smooth shadow transitions, gentle highlight roll-off and flattering wrap-around falloff",
  natural: "balanced natural light quality with organic shadow edges and authentic surface micro-contrast",
  hard: "focused crisp directional illumination casting sharply defined shadows, punchy specular highlights and sculpted dramatic modeling",
  volumetric: "atmospheric volumetric shafts of light with subtle airborne haze scatter, luminous beams and layered spatial depth",
};

const COLOR_GRADE_PROMPTS: Record<Exclude<LightingColorGrade, "">, string> = {
  kodak2383: "cinematic Kodak 2383 film print color rendition with cool teal-cyan shadows, warm golden-amber highlights and rich theatrical contrast",
  fujiChrome: "Fujifilm Classic Chrome editorial color tone with understated restrained saturation, crisp shadow density and refined documentary neutrality",
  hkVintage: "vintage 1990s Hong Kong cinema color atmosphere with emerald-green shadow cast, warm amber-orange highlights and nostalgic analog depth",
  jpCream: "airy Japanese cream pastel color grading with luminous delicate skin tones, clean lifted highlights and gentle low-contrast transparency",
  blackGold: "high-fashion black-and-gold luxury color grading with deep velvety obsidian blacks, warm metallic gold highlights and polished contrast",
  cyberNeon: "vivid cyberpunk nocturnal color grading with electric cyan-blue shadows, vibrant magenta-pink highlights and punchy chroma separation",
  ecomClean: "crisp commercial studio color balance with clean neutral whites, true-to-life product and skin tones and sparkling clarity",
};

function getAmbientFillPrompt(ambient: number) {
  if (ambient <= 20) return "minimal ambient shadow fill creating a dramatic high key-to-fill contrast ratio (8:1) with deep sculpted shadows";
  if (ambient <= 40) return "restrained ambient shadow fill with a cinematic 4:1 contrast ratio and rich dark tones retaining subtle detail";
  if (ambient <= 60) return "balanced ambient fill maintaining a natural 2:1 key-to-fill ratio with clean readable shadow detail";
  if (ambient <= 80) return "generous soft ambient fill with low contrast ratio, lifted open shadows and smooth tonal gradation";
  return "bright enveloping ambient fill softening shadows evenly across the scene for an open high-key studio finish";
}

export function buildLightingPrompt(value: LightingSettings) {
  const settings = readLightingSettings(value);
  const consistencyPrompt = [
    "Relight the reference image {{ref 1}} while keeping its original scene, composition, viewpoint and background geometry intact",
    "Retain every person's identity, facial features, hairstyle, clothing, pose and ongoing action",
    "Keep the original subject count, placement and relationships; do not introduce or remove people or objects",
    "Treat all lighting descriptions as illumination effects only; never depict lamps, spotlights, softboxes, reflectors, candles, torches or any lighting equipment",
    "Limit edits to illumination direction, intensity, light quality, ambient fill ratio, color, shadow, contrast and color grading atmosphere",
  ].join(". ");
  const presetPrompt = lightingPresets.find(item => item.id === settings.preset)?.prompt ?? "";
  const smartDesc = settings.smartMode ? settings.smartDesc.trim() : "";
  const lightDirectionPrompt = getLightingDirection(settings.azimuth, settings.elevation);
  const brightnessPrompt = [
    "very subdued exposure with deep shadows and only faint highlights",
    "restrained brightness with soft highlights and readable dark tones",
    "balanced exposure with natural midtones and preserved highlight detail",
    "bright illumination with open shadows and luminous midtones",
    "intense high-key exposure with radiant highlights and a light overall tone",
  ][Math.min(4, Math.floor(settings.brightness / 20))];
  const hardnessPrompt = HARDNESS_PROMPTS[settings.hardness];
  const ambientPrompt = getAmbientFillPrompt(settings.ambient);
  const colorGradePrompt = settings.colorGrade ? COLOR_GRADE_PROMPTS[settings.colorGrade] : "";
  const rimLightPrompt = settings.rimLight
    ? `use an independent source for rim and edge highlights where its specified position permits; do not move this source to the opposite side to create a rim; ${getLightingDirection(settings.rimAzimuth, settings.rimElevation, "rim")}; rim intensity ${Math.round(settings.rimBrightness)}%${settings.rimColor ? `, tinted toward ${settings.rimColor}` : ""}`
    : "";
  const lightColorPrompt = settings.lightColor ? `tint the key illumination toward ${settings.lightColor}, keeping the subject's original surface colors recognizable` : "";
  const lightingMeta = `[relight key azimuth:${Math.round(settings.azimuth)}deg elevation:${Math.round(settings.elevation)}deg intensity:${Math.round(settings.brightness)}% hardness:${settings.hardness} ambient:${Math.round(settings.ambient)}%${settings.colorGrade ? ` grade:${settings.colorGrade}` : ""} rim:${settings.rimLight ? `on azimuth:${Math.round(settings.rimAzimuth)}deg elevation:${Math.round(settings.rimElevation)}deg intensity:${Math.round(settings.rimBrightness)}% color:${settings.rimColor || "neutral"}` : "off"}]`;
  return [
    consistencyPrompt,
    presetPrompt,
    smartDesc,
    lightDirectionPrompt,
    brightnessPrompt,
    hardnessPrompt,
    ambientPrompt,
    colorGradePrompt,
    rimLightPrompt,
    lightColorPrompt,
    lightingMeta,
  ].filter(Boolean).join(", ");
}
