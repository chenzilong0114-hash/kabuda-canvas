import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { writeAtomicSync } from "@toonflow/file";
import { getKabudaGatewayOrigin } from "./kabudaBootstrap";
import type { ModelData } from "./types";

export const KABUDA_CATALOG_VERSION = "2.14.0";
export const kabudaGatewayOrigin = getKabudaGatewayOrigin();
export const kabudaStudioUrl = `${kabudaGatewayOrigin}/`;
export const kabudaRechargeShopUrl = "https://wzyp.cn/shop/VU18KPD5";

export type KabudaVideoPricing = {
  mode: "flat" | "perSec";
  defaultRate: number;
  byRes?: Record<string, number>;
  byResWithRefVideo?: Record<string, number>;
  refVideoMultiplier?: number;
  byMotionQuality?: Record<string, number>;
  tips?: string;
};

export type KabudaImageModel = {
  id: string;
  label: string;
  type: "image";
  mode: Array<string | string[]>;
  imageRatios: string[];
  imageSizes: string[];
  rules?: Array<Record<string, unknown>>;
  unitRmb: number;
  summary: string;
  tags: string[];
};

export type KabudaVideoModel = {
  id: string;
  label: string;
  type: "video";
  audio: boolean | "optional";
  mode: Array<string | string[]>;
  durationResolutionMap: Array<{ duration: number[]; resolution: string[]; ratio?: string[] }>;
  rules?: Array<Record<string, unknown>>;
  perCall: boolean;
  unitRmb: number;
  pricing?: KabudaVideoPricing;
  summary: string;
  tags: string[];
};

export type KabudaAudioModel = {
  id: string;
  label: string;
  type: "audio";
  unitRmb: number;
  priceUnit: string;
  summary: string;
  tags: string[];
  voices?: Array<{ title: string; voice: string }>;
  rules?: Array<Record<string, unknown>>;
};

export type KabudaChatModel = {
  id: string;
  label: string;
  inputRmb: number;
  outputRmb: number;
  contextWindow: number;
  maxOutputTokens: number;
  tier: string;
  vision: boolean;
  tags: string[];
  summary: string;
};

export type KabudaCatalogManifest = {
  schemaVersion: 1;
  catalogVersion: string;
  updatedAt: string;
  imageModels: KabudaImageModel[];
  videoModels: KabudaVideoModel[];
  audioModels: KabudaAudioModel[];
  chatModels: KabudaChatModel[];
};

// 8 款御三家与行业最常用旗舰生图模型（人民币明码一口价）
export const kabudaImageModels: KabudaImageModel[] = [
  {
    id: "banana-3",
    label: "Google 纳米香蕉 3（8K旗舰 · 14图锁脸 · 透明底 · ¥0.27/张）",
    type: "image" as const,
    mode: ["text", "singleImage", "multiReference"],
    imageRatios: ["1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3", "4:5", "5:4", "21:9", "1:4", "4:1", "1:8", "8:1"],
    imageSizes: ["1K", "2K", "4K", "8K"],
    rules: [
      {
        type: "select",
        field: "background",
        title: "背景模式",
        value: "auto",
        options: [
          { label: "自动（默认）", value: "auto" },
          { label: "透明背景 PNG（透明底）", value: "transparent" },
          { label: "不透明背景", value: "opaque" },
        ],
      },
      {
        type: "select",
        field: "thinkingLevel",
        title: "思考强度",
        value: "",
        options: [
          { label: "默认", value: "" },
          { label: "极速 minimal", value: "minimal" },
          { label: "均衡 medium", value: "medium" },
          { label: "深度思考 high", value: "high" },
        ],
      },
      {
        type: "switch",
        field: "web_search",
        title: "联网参考（实时信息/人物服装查证）",
        value: false,
      },
    ],
    unitRmb: 0.27,
    summary: "Google 最新一代 8K 视觉一致性天花板（仅 ¥0.27/张），支持 1K–8K、14 种画幅、14 图锁脸与原生透明背景 PNG / 联网参考。",
    tags: ["¥0.27/张", "8K旗舰", "14图锁脸", "透明底"],
  },
  {
    id: "banana-pro",
    label: "Google 纳米香蕉 Pro（4K商业摄影 · ¥0.23/张）",
    type: "image" as const,
    mode: ["text", "singleImage", "multiReference"],
    imageRatios: ["1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3", "4:5", "5:4", "21:9"],
    imageSizes: ["1K", "2K", "4K"],
    unitRmb: 0.23,
    summary: "Google 商业摄影级 4K 旗舰（仅 ¥0.23/张，4K 比官方省 72%），写实光影质感与多参考图融合极佳。",
    tags: ["¥0.23/张", "4K省72%", "商业摄影"],
  },
  {
    id: "banana-2.1",
    label: "Google 纳米香蕉 2.1（4K角色定妆 · ¥0.22/张）",
    type: "image" as const,
    mode: ["text", "singleImage", "multiReference"],
    imageRatios: ["1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3", "4:5", "5:4"],
    imageSizes: ["1K", "2K", "4K"],
    rules: [
      {
        type: "select",
        field: "thinkingLevel",
        title: "思考强度",
        value: "",
        options: [
          { label: "默认", value: "" },
          { label: "极速 minimal", value: "minimal" },
          { label: "均衡 medium", value: "medium" },
          { label: "深度思考 high", value: "high" },
        ],
      },
      {
        type: "switch",
        field: "web_search",
        title: "联网参考",
        value: false,
      },
    ],
    unitRmb: 0.22,
    summary: "高颜值角色三视图与连续分镜生图主力（仅 ¥0.22/张，4K 比官方省 73%），支持 14 图保持角色五官与服装零漂移。",
    tags: ["¥0.22/张", "4K省73%", "角色定妆"],
  },
  {
    id: "gpt-image-2.6-sunburst-特价",
    label: "OpenAI GPT Image 2.6 Sunburst（4K同价 · 透明底 · ¥0.09/张 · 省92%）",
    type: "image" as const,
    mode: ["text", "singleImage", "multiReference"],
    imageRatios: ["1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3"],
    imageSizes: ["1K", "2K", "4K"],
    rules: [
      {
        type: "select",
        field: "background",
        title: "背景模式",
        value: "auto",
        options: [
          { label: "自动（默认）", value: "auto" },
          { label: "透明背景 PNG（透明底）", value: "transparent" },
          { label: "不透明背景", value: "opaque" },
        ],
      },
      {
        type: "select",
        field: "output_format",
        title: "输出格式",
        value: "png",
        options: [
          { label: "PNG（支持透明底）", value: "png" },
          { label: "WebP", value: "webp" },
          { label: "JPEG（透明底自动转 PNG）", value: "jpeg" },
        ],
      },
      {
        type: "select",
        field: "quality",
        title: "画质档位",
        value: "",
        options: [
          { label: "默认", value: "" },
          { label: "高品质 high", value: "high" },
          { label: "标准 medium", value: "medium" },
        ],
      },
    ],
    unitRmb: 0.09,
    summary: "OpenAI 最新 2.6 增强精修版，1K/2K/4K 全档位同价仅 ¥0.09/张（比官方 4K 立省 92%–97%），支持多图参考改图与原生透明背景 PNG。",
    tags: ["4K仅¥0.09", "比官方省92%", "透明底"],
  },
  {
    id: "gpt-image-2.6-flare-特价",
    label: "OpenAI GPT Image 2.6 Flare（4K极速同价 · 透明底 · ¥0.09/张）",
    type: "image" as const,
    mode: ["text", "singleImage", "multiReference"],
    imageRatios: ["1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3"],
    imageSizes: ["1K", "2K", "4K"],
    rules: [
      {
        type: "select",
        field: "background",
        title: "背景模式",
        value: "auto",
        options: [
          { label: "自动（默认）", value: "auto" },
          { label: "透明背景 PNG（透明底）", value: "transparent" },
          { label: "不透明背景", value: "opaque" },
        ],
      },
      {
        type: "select",
        field: "output_format",
        title: "输出格式",
        value: "png",
        options: [
          { label: "PNG（支持透明底）", value: "png" },
          { label: "WebP", value: "webp" },
          { label: "JPEG（透明底自动转 PNG）", value: "jpeg" },
        ],
      },
      {
        type: "select",
        field: "quality",
        title: "画质档位",
        value: "",
        options: [
          { label: "默认", value: "" },
          { label: "高品质 high", value: "high" },
          { label: "标准 medium", value: "medium" },
        ],
      },
    ],
    unitRmb: 0.09,
    summary: "OpenAI 最新 2.6 极速标准版，1K/2K/4K 全档位同价仅 ¥0.09/张（比官方 4K 立省 92%–97%），支持批量换景与透明背景 PNG。",
    tags: ["4K仅¥0.09", "比官方省92%", "透明底"],
  },
  {
    id: "tt-image-2.6",
    label: "TT Image 2.6（透明底/SVG矢量/GIF动图 · ¥0.065/张）",
    type: "image" as const,
    mode: ["text", "singleImage", "multiReference"],
    imageRatios: ["1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3", "5:4", "4:5", "2:1", "1:2", "21:9", "9:21"],
    imageSizes: ["1K", "2K", "4K"],
    rules: [
      {
        type: "select",
        field: "background",
        title: "背景模式",
        value: "auto",
        options: [
          { label: "自动（默认）", value: "auto" },
          { label: "透明背景 PNG/WebP（透明底）", value: "transparent" },
          { label: "不透明背景", value: "opaque" },
        ],
      },
      {
        type: "select",
        field: "output_format",
        title: "输出格式（全格式同价 ¥0.065）",
        value: "png",
        options: [
          { label: "PNG（支持透明底）", value: "png" },
          { label: "SVG 矢量图（同价）", value: "svg" },
          { label: "GIF 动图（同价）", value: "gif" },
          { label: "WebP", value: "webp" },
          { label: "JPEG（透明底自动转 PNG）", value: "jpeg" },
        ],
      },
      {
        type: "select",
        field: "quality",
        title: "画质档位",
        value: "",
        options: [
          { label: "默认", value: "" },
          { label: "高品质 high", value: "high" },
          { label: "标准 medium", value: "medium" },
        ],
      },
    ],
    unitRmb: 0.065,
    summary: "全场超低成本生图王（仅 ¥0.065/张），支持最多 16 张参考图、精准中英文海报排版、透明背景 PNG 立绘及同价 SVG 矢量 / GIF 动图。",
    tags: ["全场最低¥0.065", "透明底", "SVG矢量", "GIF动图"],
  },
  {
    id: "muse-image",
    label: "Muse Image（16画幅超宽长图 · ¥0.10/张）",
    type: "image" as const,
    mode: ["text", "singleImage", "multiReference"],
    imageRatios: ["1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3", "5:4", "4:5", "21:9", "2:1", "1:2", "1:4", "4:1", "1:8", "8:1"],
    imageSizes: ["1K", "2K"],
    unitRmb: 0.1,
    summary: "支持含 4:1 / 8:1 超宽横幅与超长竖图在内的 16 种画幅及最多 10 张参考图，仅 ¥0.10/张。",
    tags: ["¥0.10/张", "16种画幅", "超宽长图"],
  },
  {
    id: "doubao-seedream-5-5-261028",
    label: "字节即梦 Seedream 5.5（2K中文海报 · ¥0.33/张）",
    type: "image" as const,
    mode: ["text", "singleImage", "multiReference"],
    imageRatios: ["1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3", "21:9"],
    imageSizes: ["2K"],
    unitRmb: 0.33,
    summary: "字节最新即梦 5.5 固定 2K 超清直出（仅 ¥0.33/张），支持 10 图参考，中式美学与中文海报光影表现顶级。",
    tags: ["¥0.33/张", "中文海报", "2K直出"],
  },
];

// 26 款全明星在线视频模型（星河 15 款含即梦 2.6 按条/按秒双策略、Muse 60s 视频参考、万相 HappyWan 45s、海螺 H3 12档 + G18 11 款 · 支持云端热更新 · 人民币透明计费）
export const kabudaVideoModels: KabudaVideoModel[] = [
  {
    id: "kling-motion-control-v3",
    label: "可灵 动作控制 V3（视频复刻 · 1图+1动作视频 · ¥0.89/秒起）",
    type: "video" as const,
    audio: true,
    mode: [["imageReference:1", "videoReference:1"]],
    durationResolutionMap: [
      { duration: [3, 5, 8, 10, 15, 20, 30], resolution: ["720P"], ratio: ["16:9", "9:16"] },
    ],
    rules: [
      {
        type: "select",
        field: "motion_quality",
        title: "生成质量",
        value: "std",
        options: [
          { label: "标准（约 ¥0.89/秒）", value: "std" },
          { label: "高品质（约 ¥1.19/秒）", value: "pro" },
        ],
      },
      {
        type: "select",
        field: "character_orientation",
        title: "人物朝向",
        value: "video",
        options: [
          { label: "跟随动作视频（最长 30 秒）", value: "video" },
          { label: "跟随角色图（最长 10 秒）", value: "image" },
        ],
      },
      {
        type: "switch",
        field: "keep_original_sound",
        title: "保留动作视频原声",
        value: true,
      },
    ],
    perCall: false,
    unitRmb: 0.89,
    pricing: {
      mode: "perSec",
      defaultRate: 0.89,
      byMotionQuality: { std: 0.89, pro: 1.19 },
      tips: "可灵动作控制约 ¥{rate}/秒 × {sec} 秒（按动作视频实际时长精准实结，失败 100% 退费）",
    },
    summary: "深度动作捕捉复刻：上传 1 张角色图 + 1 段 3–30 秒单人连续动作视频，让图中人物 1:1 复刻原视频的肢体动作与微表情，可保留原声；标准约 ¥0.89/秒、高品质约 ¥1.19/秒，按实结。",
    tags: ["动作控制", "视频复刻", "微表情", "按实结"],
  },
  {
    id: "wan2.2-animate-mix",
    label: "万相 视频换人（原场景不变只换主角 · 免提示词 · ¥0.42/秒起）",
    type: "video" as const,
    audio: true,
    mode: [["imageReference:1", "videoReference:1"]],
    durationResolutionMap: [
      { duration: [3, 5, 8, 10, 15, 20, 30], resolution: ["720P"], ratio: ["16:9", "9:16"] },
    ],
    rules: [
      {
        type: "select",
        field: "motion_quality",
        title: "生成质量",
        value: "wan-std",
        options: [
          { label: "标准（约 ¥0.42/秒）", value: "wan-std" },
          { label: "专业（约 ¥0.63/秒）", value: "wan-pro" },
        ],
      },
    ],
    perCall: false,
    unitRmb: 0.42,
    pricing: {
      mode: "perSec",
      defaultRate: 0.42,
      byMotionQuality: { "wan-std": 0.42, "wan-pro": 0.63 },
      tips: "万相视频换人约 ¥{rate}/秒 × {sec} 秒（按参考视频实际时长精准实结，失败 100% 退费）",
    },
    summary: "一键视频换人：上传 1 张人物图 + 1 段单人连续镜头视频，原视频的动作、灯光、运镜与场景完全保留，只把主角换成你的人物，无需写提示词；标准约 ¥0.42/秒、专业约 ¥0.63/秒，按实结。",
    tags: ["视频换人", "视频复刻", "免提示词", "按实结"],
  },
  {
    id: "seedance-2.6-guanfang-anmiao",
    label: "即梦 Seedance 2.6 官方按秒全能（30图10视10音 · 4K · 含视频约¥1.91/秒）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", ["imageReference:30", "videoReference:10", "audioReference:10"]],
    durationResolutionMap: [
      { duration: [4, 5, 8, 10, 15, 20, 30], resolution: ["720P", "1080P", "4K"], ratio: ["16:9", "9:16", "1:1", "4:3", "3:4", "21:9"] },
    ],
    perCall: false,
    unitRmb: 0.96,
    pricing: {
      mode: "perSec",
      defaultRate: 0.96,
      byRes: { "720P": 0.96, "1080P": 2.35, "4K": 3.64 },
      byResWithRefVideo: { "720P": 1.91, "1080P": 2.35, "4K": 3.64 },
      tips: "即梦 2.6 官方按秒约 ¥{rate}/秒 × {sec} 秒（按实际多退少补，失败 100% 退费）",
    },
    summary: "即梦 2.6 官方全能按秒版（4–30 秒，720P/1080P/4K），支持最多 30 图 + 10 视频 + 10 音频参考；720P 无视频约 ¥0.79–0.96/秒、带参考视频约 ¥1.91/秒，按实际扣费多退少补。",
    tags: ["2.6官方按秒", "30图10视10音", "4K", "按实结"],
  },
  {
    id: "seedance-2.6-guanfang",
    label: "即梦 Seedance 2.6 官方满血旗舰（免人像认证 · 编辑/延长 · 4K · ¥2.40/秒起）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", ["imageReference:30", "videoReference:10", "audioReference:10"]],
    durationResolutionMap: [
      { duration: [4, 5, 8, 10, 15, 20, 30], resolution: ["720P", "1080P", "4K"], ratio: ["16:9", "9:16", "1:1", "4:3", "3:4", "21:9"] },
    ],
    rules: [
      {
        type: "select",
        field: "_quan_neng_mode",
        title: "视频参考模式",
        value: "quan_neng",
        options: [
          { label: "全能参考（默认）", value: "quan_neng" },
          { label: "编辑视频（主体替换/局部重绘，自动时长）", value: "edit" },
          { label: "延长视频（前向/后向续写串联）", value: "extend" },
        ],
      },
      {
        type: "switch",
        field: "web_search",
        title: "联网搜索（实时热点/人物参考）",
        value: false,
      },
    ],
    perCall: false,
    unitRmb: 2.4,
    pricing: {
      mode: "perSec",
      defaultRate: 2.4,
      byRes: { "720P": 2.4, "1080P": 5.93, "4K": 9.56 },
      byResWithRefVideo: { "720P": 3.31, "1080P": 5.93, "4K": 9.56 },
      tips: "即梦 2.6 官方满血约 ¥{rate}/秒 × {sec} 秒（支持编辑/延长/免人像认证，按实际多退少补）",
    },
    summary: "即梦 2.6 官方满血全形态旗舰（4–30 秒，720P/1080P/4K），30 图 + 10 视 + 10 音免人像认证，原生支持视频编辑/局部重绘、延长与联网搜索；720P 无视频约 ¥2.40/秒、带视频约 ¥3.31/秒按实结。",
    tags: ["2.6满血旗舰", "免人像认证", "视频编辑", "4K"],
  },
  {
    id: "jimeng-seedance-2.6-pro",
    label: "即梦 Seedance 2.6 Pro 一口价（720P ¥9 / 1080P ¥12 · 30图10视10音）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", ["imageReference:30", "videoReference:10", "audioReference:10"]],
    durationResolutionMap: [
      { duration: [4, 5, 8, 10, 15, 20, 30], resolution: ["720P", "1080P"], ratio: ["16:9", "9:16"] },
    ],
    perCall: true,
    unitRmb: 9,
    pricing: {
      mode: "flat",
      defaultRate: 9,
      byRes: { "720P": 9, "1080P": 12 },
      tips: "即梦 2.6 Pro 4-30 秒一口价：720P ¥9/条 · 1080P ¥12/条（30图10视10音，参考视频 0 加价）",
    },
    summary: "即梦 2.6 旗舰按条一口价（4–30 秒同价：720P ¥9/条 · 1080P ¥12/条，跑满 30 秒折低至 ¥0.30/秒），支持最多 30 图 + 10 视频 + 10 音频参考且参考视频 0 加价。",
    tags: ["2.6 Pro一口价", "720P ¥9 / 1080P ¥12", "30图10视10音"],
  },
  {
    id: "jimeng-seedance-2.6",
    label: "即梦 Seedance 2.6 图音按秒（720P · 30图10音 · ¥0.80/秒）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", ["imageReference:30", "audioReference:10"]],
    durationResolutionMap: [
      { duration: [5, 8, 10, 15, 20, 30], resolution: ["720P"], ratio: ["16:9", "9:16"] },
    ],
    perCall: false,
    unitRmb: 0.8,
    pricing: { mode: "perSec", defaultRate: 0.8 },
    summary: "字节即梦 2.6 图音按秒版（5–30 秒，720P ¥0.80/秒），支持最多 30 图 + 10 音频参考；如需传入参考视频请选用 jimeng-seedance-2.6-pro（一口价 ¥9起）或 seedance-2.6-guanfang-anmiao。",
    tags: ["2.6按秒", "30图10音", "¥0.80/秒"],
  },
  {
    id: "jimeng-seedance-2.6-flash",
    label: "即梦 Seedance 2.6 Flash 一口价（480P ¥3含视频 / 720P ¥6.6 · 4-30s）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", ["imageReference:10", "videoReference:5", "audioReference:5"]],
    durationResolutionMap: [
      { duration: [4, 5, 8, 10, 15, 20, 30], resolution: ["480P", "720P"], ratio: ["16:9", "9:16"] },
    ],
    perCall: true,
    unitRmb: 3,
    pricing: {
      mode: "flat",
      defaultRate: 6.6,
      byRes: { "480P": 3, "720P": 6.6 },
      tips: "即梦 2.6 Flash 4-30 秒一口价：480P ¥3/条（10图5音5视频），720P ¥6.6/条（10图5音）",
    },
    summary: "即梦 2.6 Flash 双分辨率一口价（4–30 秒）：选 480P 仅 ¥3/条且支持 10 图 + 5 音 + 5 视频（跑满 30 秒折 ¥0.10/秒）；选 720P 为 ¥6.6/条（10 图 + 5 音）。",
    tags: ["480P ¥3含5视", "720P ¥6.6", "30s一口价"],
  },
  {
    id: "jimeng-seedance-2.6-flash-s",
    label: "即梦 Seedance 2.6 Flash 按秒（480P ¥0.20含视频 / 720P ¥0.30 · 4-30s）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", ["imageReference:10", "videoReference:5", "audioReference:5"]],
    durationResolutionMap: [
      { duration: [4, 5, 8, 10, 15, 20, 30], resolution: ["480P", "720P"], ratio: ["16:9", "9:16"] },
    ],
    perCall: false,
    unitRmb: 0.2,
    pricing: {
      mode: "perSec",
      defaultRate: 0.3,
      byRes: { "480P": 0.2, "720P": 0.3 },
      tips: "即梦 2.6 Flash 按秒：480P ¥0.20/秒（10图5音5视频），720P ¥0.30/秒（10图5音）",
    },
    summary: "即梦 2.6 Flash 双分辨率按秒版（4–30 秒）：选 480P 仅 ¥0.20/秒且支持 10 图 + 5 音 + 5 视频（5 秒试镜仅 ¥1）；选 720P 仅 ¥0.30/秒（10 图 + 5 音）。",
    tags: ["480P ¥0.20含5视", "720P ¥0.30/秒", "短镜试镜王"],
  },
  {
    id: "muse-video",
    label: "Muse Video 60s 旗舰（30图10视10音 · 6画幅 · ¥0.12/秒）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", ["imageReference:30", "videoReference:10", "audioReference:10"]],
    durationResolutionMap: [
      { duration: [5, 8, 10, 15, 20, 30, 45, 60], resolution: ["720P"], ratio: ["16:9", "9:16", "1:1", "4:3", "3:4", "21:9"] },
    ],
    perCall: false,
    unitRmb: 0.12,
    pricing: {
      mode: "perSec",
      defaultRate: 0.12,
      tips: "Muse 60s 旗舰 ¥0.12/秒 × {sec} 秒（30图10视10音 · 6画幅 · 失败 100% 退费）",
    },
    summary: "星河 Muse 60 秒超长电影感全能旗舰（5–60 秒，720P，6 种画幅），支持最多 30 图 + 10 参考视频 + 10 音频融合参考，仅 ¥0.12/秒超值出片。",
    tags: ["¥0.12/秒", "最长60秒", "30图10视10音", "6画幅"],
  },
  {
    id: "muse-video-v2",
    label: "Muse Video V2 60s（20图5视5音 · 6画幅 · ¥0.12/秒）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", ["imageReference:20", "videoReference:5", "audioReference:5"]],
    durationResolutionMap: [
      { duration: [5, 8, 10, 15, 20, 30, 45, 60], resolution: ["720P"], ratio: ["16:9", "9:16", "1:1", "4:3", "3:4", "21:9"] },
    ],
    perCall: false,
    unitRmb: 0.12,
    pricing: {
      mode: "perSec",
      defaultRate: 0.12,
      tips: "Muse V2 60s ¥0.12/秒 × {sec} 秒（20图5视5音 · 6画幅 · 失败 100% 退费）",
    },
    summary: "星河 Muse2 第二代 60 秒长镜视频模型（5–60 秒，720P，6 种画幅），支持最多 20 图 + 5 参考视频 + 5 音频参考，仅 ¥0.12/秒。",
    tags: ["Muse V2", "最长60秒", "20图5视5音", "¥0.12/秒"],
  },
  {
    id: "happywan-video",
    label: "万相 HappyWan Prime 45s（50图10视10音 · 720P ¥0.60/秒）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", ["imageReference:50", "videoReference:10", "audioReference:10"]],
    durationResolutionMap: [
      { duration: [4, 5, 8, 10, 15, 20, 30, 45], resolution: ["480P", "720P", "1080P"], ratio: ["16:9", "9:16"] },
    ],
    perCall: false,
    unitRmb: 0.6,
    pricing: {
      mode: "perSec",
      defaultRate: 0.6,
      byRes: { "480P": 0.4, "720P": 0.6, "1080P": 1.2 },
      refVideoMultiplier: 2,
      tips: "万相 Prime：480P ¥0.40 / 720P ¥0.60 / 1080P ¥1.20 每秒（带参考视频按参考时长等额加价，失败 100% 退费）",
    },
    summary: "阿里万相 HappyWan Prime 全分辨率 4–45 秒超长叙事旗舰（480P ¥0.40 / 720P ¥0.60 / 1080P ¥1.20 每秒），支持最多 50 图 + 10 视 + 10 音（带参考视频按参考时长等额加价）。",
    tags: ["最长45秒", "50图10视10音", "480P-1080P"],
  },
  {
    id: "happywan-new",
    label: "万相 HappyWan 轻量版 45s（50图10音 · 480P ¥0.30/秒起）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", ["imageReference:50", "audioReference:10"]],
    durationResolutionMap: [
      { duration: [4, 5, 8, 10, 15, 20, 30, 45], resolution: ["480P", "720P", "1080P"], ratio: ["16:9", "9:16"] },
    ],
    perCall: false,
    unitRmb: 0.5,
    pricing: {
      mode: "perSec",
      defaultRate: 0.5,
      byRes: { "480P": 0.3, "720P": 0.5, "1080P": 0.9 },
      tips: "万相轻量版：480P ¥0.30 / 720P ¥0.50 / 1080P ¥0.90 每秒（50图10音，失败 100% 退费）",
    },
    summary: "阿里万相 HappyWan 轻量按秒版（4–45 秒，480P ¥0.30 / 720P ¥0.50 / 1080P ¥0.90 每秒），支持最多 50 图 + 10 音频参考，不含参考视频更省钱。",
    tags: ["480P ¥0.30起", "最长45秒", "50图10音"],
  },
  {
    id: "minimax-hailuo-h3",
    label: "海螺 MiniMax H3（12档 480P–2K · 9图3音 · ¥0.10/秒起）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", ["imageReference:9", "audioReference:3"]],
    durationResolutionMap: [
      {
        duration: [3, 4, 5, 6, 8, 10, 12, 15],
        resolution: ["480P", "608P", "704P", "720P", "768P", "896P", "1080P", "1088P", "1280P", "1440P", "1536P", "2K"],
        ratio: ["16:9", "9:16"],
      },
    ],
    perCall: false,
    unitRmb: 0.1,
    pricing: {
      mode: "perSec",
      defaultRate: 0.12,
      byRes: {
        "480P": 0.1,
        "608P": 0.1,
        "704P": 0.12,
        "720P": 0.12,
        "768P": 0.12,
        "896P": 0.12,
        "1080P": 0.14,
        "1088P": 0.14,
        "1280P": 0.14,
        "1440P": 0.16,
        "1536P": 0.16,
        "2K": 0.16,
      },
      tips: "海螺 H3：480P-608P ¥0.10 / 704P-896P ¥0.12 / 1080P-1280P ¥0.14 / 1440P-2K ¥0.16 每秒（支持 Seed）",
    },
    summary: "海螺 H3 新版（3–15 秒，12 档分辨率 480P–2K），480P/608P ¥0.10、704P–896P ¥0.12、1080P–1280P ¥0.14、1440P–2K ¥0.16 每秒，支持 9 图 + 3 音频与固定 Seed。",
    tags: ["¥0.10/秒起", "12档 480P–2K", "9图3音"],
  },
  {
    id: "video-erase",
    label: "AI 视频去水印 / 去字幕（按实结 · 低至¥0.03-0.10/秒）",
    type: "video" as const,
    audio: true,
    mode: [["videoReference:1"]],
    durationResolutionMap: [
      { duration: [5, 10, 15, 30, 60], resolution: ["720p", "1080p", "4k"], ratio: ["16:9", "9:16"] },
    ],
    rules: [
      {
        type: "select",
        field: "erase_mode",
        title: "擦除模式",
        value: "watermark",
        options: [
          { label: "自动去水印 / 台标 Logo", value: "watermark" },
          { label: "自动去硬字幕", value: "subtitle" },
        ],
      },
    ],
    perCall: false,
    unitRmb: 0.1,
    pricing: { mode: "perSec", defaultRate: 0.1 },
    summary: "AI 自动识别并擦除视频台标、Logo、半透明水印或硬字幕，原片画质无损，最高支持 4K 源片，按实结低至 ¥0.03–0.10/秒。",
    tags: ["低至¥0.03/秒", "去水印去字幕", "最高4K源片"],
  },
  {
    id: "gk-video-3.5",
    label: "xAI Grok Video 3.5（首帧有声物理运镜 · ¥0.15/秒）",
    type: "video" as const,
    audio: true,
    mode: ["singleImage"],
    durationResolutionMap: [
      { duration: [3, 5, 8, 10, 12, 15], resolution: ["480p", "720p"], ratio: ["16:9", "9:16", "1:1", "3:2", "2:3"] },
    ],
    perCall: false,
    unitRmb: 0.15,
    pricing: { mode: "perSec", defaultRate: 0.15 },
    summary: "xAI Grok 新一代首帧/图生有声视频（1–15 秒，480P/720P），物理运镜连贯自然，仅 ¥0.15/秒（10 秒仅 ¥1.5）。",
    tags: ["¥0.15/秒", "首帧驱动", "自带音效"],
  },
  {
    id: "jimeng-seedance-2.5-flash",
    label: "即梦 Seedance 2.5 Flash 全能（480P ¥0.30 / 720P ¥0.56/秒）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", ["imageReference:10", "videoReference:5", "audioReference:5"]],
    durationResolutionMap: [
      { duration: [4, 5, 8, 10, 15, 20, 30], resolution: ["480P", "720P"], ratio: ["16:9", "9:16"] },
    ],
    perCall: false,
    unitRmb: 0.56,
    pricing: { mode: "perSec", defaultRate: 0.56, byRes: { "480P": 0.3, "720P": 0.56 } },
    summary: "即梦 2.5 极速全能按秒版（4–30 秒，480P ¥0.30/秒 · 720P ¥0.56/秒），支持 10 图 + 5 视频 + 5 音频且参考视频 0 加价。",
    tags: ["480P ¥0.30 / 720P ¥0.56", "10图5视5音", "参考视频0加价"],
  },
  {
    id: "pixverse-v6-shouweizhen",
    label: "PixVerse V6（首尾帧动作特效 · ¥0.37/秒）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", "endFrameOptional"],
    durationResolutionMap: [
      { duration: [3, 6, 9, 12, 15], resolution: ["540P", "720P", "1080P"], ratio: ["16:9", "9:16", "1:1", "4:3", "3:4", "21:9"] },
    ],
    perCall: false,
    unitRmb: 0.37,
    pricing: { mode: "perSec", defaultRate: 0.37 },
    summary: "PixVerse V6 文生 / 首帧 / 首尾帧一体（3–15 秒，最高 1080P 有声），擅长大幅度动作与转场特效，¥0.37/秒。",
    tags: ["¥0.37/秒", "首尾帧衔接", "动作特效"],
  },
  {
    id: "viduq4-preview",
    label: "生数 Vidu Q4（漫剧角色高一致 · 最高4K · ¥0.42/秒）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", "endFrameOptional", ["imageReference:7", "audioReference:1"]],
    durationResolutionMap: [
      { duration: [3, 5, 8, 10, 12], resolution: ["540p", "720p", "1080p", "2K", "4K"], ratio: ["16:9", "9:16", "1:1", "4:3", "3:4"] },
    ],
    perCall: false,
    unitRmb: 0.42,
    pricing: { mode: "perSec", defaultRate: 0.42 },
    summary: "生数 Vidu Q4 漫剧与影视视频旗舰（3–12 秒，最高 4K），多参考图跨镜头角色一致性极强，¥0.42/秒。",
    tags: ["¥0.42/秒", "角色高一致", "最高4K"],
  },
  {
    id: "kling-v4.5-preview",
    label: "快手可灵 Kling V4.5 Preview（最长45s · 480p 约¥0.68/秒）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", "endFrameOptional"],
    durationResolutionMap: [
      { duration: [3, 5, 8, 10, 15, 20, 30, 45], resolution: ["480p", "1080p"], ratio: ["16:9", "9:16", "1:1", "21:9", "4:3", "3:4"] },
    ],
    perCall: false,
    unitRmb: 0.7,
    pricing: { mode: "perSec", defaultRate: 0.7, byRes: { "480P": 0.7, "1080P": 2.8 } },
    summary: "快手最新可灵 4.5 旗舰（3–45 秒自带原生声音），支持文生与首尾帧，480p 样片约 ¥0.68/秒可一键转 1080p 正片。",
    tags: ["最长45秒原生音", "480p试镜省返工", "可灵4.5最新"],
  },
  {
    id: "jimeng-seedance-2.5",
    label: "即梦 Seedance 2.5 全能按秒（30图10视10音 · ¥0.72/秒）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", ["imageReference:30", "videoReference:10", "audioReference:10"]],
    durationResolutionMap: [
      { duration: [5, 8, 10, 15, 20, 30], resolution: ["720P"], ratio: ["16:9", "9:16"] },
    ],
    perCall: false,
    unitRmb: 0.72,
    pricing: { mode: "perSec", defaultRate: 0.72 },
    summary: "字节即梦 Seedance 2.5 全能参考按秒版（5–30 秒，720P ¥0.72/秒），支持最多 30 图 + 10 视 + 10 音参考。",
    tags: ["¥0.72/秒", "30图10视10音", "5-30秒"],
  },
  {
    id: "jimeng-seedance-2.5-face",
    label: "即梦 Seedance 2.5 真人过脸（按秒不卡脸 · 720P ¥0.80/秒）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", ["imageReference:30", "audioReference:10"]],
    durationResolutionMap: [
      { duration: [5, 8, 10, 15, 20, 30], resolution: ["720P"], ratio: ["16:9", "9:16"] },
    ],
    perCall: false,
    unitRmb: 0.8,
    pricing: { mode: "perSec", defaultRate: 0.8 },
    summary: "即梦 Seedance 2.5 真人不卡脸按秒版（5–30 秒，720P ¥0.80/秒），支持最多 30 图 + 10 音频参考，真人出镜免卡脸。",
    tags: ["不卡脸按秒", "¥0.80/秒", "30图10音频"],
  },
  {
    id: "kling-v4-flash",
    label: "快手可灵 Kling V4 Flash（视频运镜参考 · ¥1.24/秒）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", ["imageReference:1", "videoReference:1"]],
    durationResolutionMap: [
      { duration: [3, 5, 8, 10, 12, 15], resolution: ["720p"], ratio: ["16:9", "9:16", "1:1", "21:9"] },
    ],
    perCall: false,
    unitRmb: 1.24,
    pricing: { mode: "perSec", defaultRate: 1.24 },
    summary: "快手可灵 4.0 电影级运镜与光影（3–15 秒，720P，¥1.24/秒），支持文生、首帧图生与参考视频运镜融合。",
    tags: ["可灵4.0", "视频运镜参考", "¥1.24/秒"],
  },
  {
    id: "omni_flash-10s",
    label: "Google Omni Flash 10s（有声一口价 · ¥1.4/条）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", ["imageReference:6"]],
    durationResolutionMap: [
      { duration: [10], resolution: ["720p"], ratio: ["16:9", "9:16"] },
    ],
    perCall: true,
    unitRmb: 1.4,
    pricing: { mode: "flat", defaultRate: 1.4, tips: "10 秒有声一口价 ¥1.4/条（折 ¥0.14/秒）" },
    summary: "Google 原生多模态 10 秒有声视频一口价仅 ¥1.4/条（折合仅 ¥0.14/秒），支持多参考图。",
    tags: ["10秒仅¥1.4", "折¥0.14/秒", "Google御三家"],
  },
  {
    id: "jimeng-seedance-2.0-fast",
    label: "即梦 Seedance 2.0 极速特惠（4-15秒一口价 · ¥2/条）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", ["imageReference:9"]],
    durationResolutionMap: [
      { duration: [4, 5, 8, 10, 12, 15], resolution: ["720P"], ratio: ["16:9", "9:16", "1:1", "4:3", "3:4", "21:9"] },
    ],
    perCall: true,
    unitRmb: 2,
    pricing: { mode: "flat", defaultRate: 2, tips: "4-15 秒一口价 ¥2/条（跑满 15 秒折 ¥0.133/秒）" },
    summary: "即梦 Seedance 2.0 极速一口价特惠版（720P，4–15 秒同价 ¥2/条，跑满 15 秒折 ¥0.133/秒），支持 6 种画幅与 9 图参考。",
    tags: ["一口价¥2/条", "6种画幅", "9图参考"],
  },
  {
    id: "jimeng-seedance-2.5-flash-c",
    label: "即梦 Seedance 2.5 Flash 一口价（4-30秒 · 30图10视10音 · ¥8/条）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", ["imageReference:30", "videoReference:10", "audioReference:10"]],
    durationResolutionMap: [
      { duration: [4, 5, 8, 10, 15, 20, 30], resolution: ["720P"], ratio: ["16:9", "9:16"] },
    ],
    perCall: true,
    unitRmb: 8,
    pricing: { mode: "flat", defaultRate: 8, tips: "4-30 秒 720P 一口价 ¥8/条（含 30图10视10音）" },
    summary: "即梦 2.5 Flash 720P 一口价（4–30 秒统一 ¥8/条，跑满 30 秒折 ¥0.267/秒），支持 30 图 + 10 视频 + 10 音频参考。",
    tags: ["30秒一口价¥8", "最长30秒", "30图10视10音"],
  },
  {
    id: "jimeng-seedance-2.5-pro",
    label: "即梦 Seedance 2.5 满血原生人脸（5-30秒一口价 · ¥10/条）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", ["imageReference:30", "videoReference:10", "audioReference:10"]],
    durationResolutionMap: [
      { duration: [5, 8, 10, 15, 20, 30], resolution: ["720P"], ratio: ["16:9", "9:16"] },
    ],
    perCall: true,
    unitRmb: 10,
    pricing: { mode: "flat", defaultRate: 10, tips: "5-30 秒满血原生人脸一口价 ¥10/条（30图10视10音，折 ¥0.33/秒）" },
    summary: "即梦 Seedance 2.5 满血原生人脸一口价（720P，5–30 秒 ¥10/条，折 ¥0.33/秒），支持 30 图 + 10 视 + 10 音，30 秒精品成片旗舰。",
    tags: ["原生人脸", "30秒仅¥10/条", "折¥0.33/秒"],
  },
];

// 4 款精选音频与音乐模型（人民币明码实结）
export const kabudaAudioModels: KabudaAudioModel[] = [
  {
    id: "suno-v6",
    label: "Suno V6 音乐旗舰（一次出2首 · ¥1.1/次）",
    type: "audio" as const,
    unitRmb: 1.1,
    priceUnit: " 元/次",
    summary: "Suno 最新 V6 旗舰作曲（V6 / V6 Wild / V6 Mini），输入风格或歌词即可生成完整人声歌曲或纯音乐，¥1.1/次出 2 首（仅 ¥0.55/首）。",
    tags: ["¥1.1出2首", "仅¥0.55/首", "Suno V6"],
    rules: [
      {
        type: "select",
        field: "mv",
        title: "Suno 版本",
        value: "v6",
        options: [
          { label: "V6 标准版（推荐）", value: "v6" },
          { label: "V6 Wild 创意奔放版", value: "v6-wild" },
          { label: "V6 Mini 轻量快速版", value: "v6-mini" },
        ],
      },
      {
        type: "select",
        field: "make_instrumental",
        title: "生成模式",
        value: "song",
        options: [
          { label: "人声歌曲（自动或按歌词演唱）", value: "song" },
          { label: "纯音乐 / 纯器乐 BGM", value: "instrumental" },
        ],
      },
      {
        type: "select",
        field: "vocal_gender",
        title: "人声性别",
        value: "auto",
        options: [
          { label: "自动", value: "auto" },
          { label: "男声", value: "m" },
          { label: "女声", value: "f" },
        ],
      },
      {
        type: "input",
        field: "lyrics",
        title: "自定义歌词（可选，留空自动作词）",
        value: "",
        props: { type: "textarea", placeholder: "可选：支持 [Verse]/[Chorus] 结构标记" },
      },
    ],
  },
  {
    id: "suno-v4.5",
    label: "Suno V4.5 音乐经典（最长4分钟 · ¥1.0/次）",
    type: "audio" as const,
    unitRmb: 1.0,
    priceUnit: " 元/次",
    summary: "Suno 4.5（chirp-v4-5）高稳定编曲模型，最长 4 分钟、支持人声/纯音乐与 256kbps 高音质，仅 ¥1.0/次。",
    tags: ["¥1.0/次", "最长4分钟", "高音质可选"],
    rules: [
      {
        type: "select",
        field: "mv",
        title: "Suno 版本",
        value: "chirp-v4-5",
        options: [
          { label: "V4.5（默认最强）", value: "chirp-v4-5" },
          { label: "V4", value: "chirp-v4" },
          { label: "V3.5", value: "chirp-v3-5" },
        ],
      },
      {
        type: "select",
        field: "make_instrumental",
        title: "生成模式",
        value: "song",
        options: [
          { label: "人声歌曲", value: "song" },
          { label: "纯音乐 BGM", value: "instrumental" },
        ],
      },
      {
        type: "select",
        field: "vocal_gender",
        title: "人声性别",
        value: "auto",
        options: [
          { label: "自动", value: "auto" },
          { label: "男声", value: "m" },
          { label: "女声", value: "f" },
        ],
      },
      {
        type: "input",
        field: "lyrics",
        title: "自定义歌词（可选）",
        value: "",
        props: { type: "textarea", placeholder: "可选：留空则 AI 根据提示词自动作词" },
      },
    ],
  },
  {
    id: "music-2.5+",
    label: "MiniMax 海螺音乐 2.5+（人声+纯音乐 · ¥2.8/次）",
    type: "audio" as const,
    unitRmb: 2.8,
    priceUnit: " 元/次",
    summary: "MiniMax 海螺旗舰音乐生成 2.5+，同时支持人声歌曲（14+ 曲式标签）与纯器乐 BGM 模式，专业级混音，¥2.8/次。",
    tags: ["¥2.8/次", "人声+纯音乐", "MiniMax旗舰"],
    rules: [
      {
        type: "select",
        field: "is_instrumental",
        title: "生成模式",
        value: "instrumental",
        options: [
          { label: "纯音乐 / 器乐 BGM（仅需风格描述）", value: "instrumental" },
          { label: "人声歌曲（需填下方歌词）", value: "song" },
        ],
      },
      {
        type: "input",
        field: "lyrics",
        title: "歌曲歌词（人声模式填写）",
        value: "",
        props: { type: "textarea", placeholder: "支持 [Verse]/[Chorus]/[Bridge] 曲式标签" },
      },
    ],
  },
  {
    id: "speech-2.8",
    label: "MiniMax 海螺语音 2.8 HD（高清配音 · ¥0.13/百字）",
    type: "audio" as const,
    unitRmb: 0.13,
    priceUnit: " 元/百字",
    summary: "MiniMax 海螺 2.8 高清语音合成（HD 档位），支持专属克隆音色与语速/语调/情绪/音效精调，按字数实扣仅 ¥0.13/百字。",
    tags: ["¥0.13/百字", "HD高清配音", "情绪语速可调"],
    voices: [
      { title: "粉色包包主播（高清永久音色）", voice: "LK_10888890_1791634357" },
    ],
    rules: [
      {
        type: "select",
        field: "emotion",
        title: "情绪风格",
        value: "auto",
        options: [
          { label: "自动", value: "auto" },
          { label: "开心", value: "happy" },
          { label: "平静", value: "calm" },
          { label: "悲伤", value: "sad" },
          { label: "愤怒", value: "angry" },
          { label: "惊讶", value: "surprised" },
        ],
      },
      {
        type: "select",
        field: "speed",
        title: "语速倍率",
        value: "1",
        options: [
          { label: "0.75x 慢速", value: "0.75" },
          { label: "1.0x 正常", value: "1" },
          { label: "1.25x 稍快", value: "1.25" },
          { label: "1.5x 快速", value: "1.5" },
        ],
      },
    ],
  },
];

// 19 款「御三家最新 + 国产顶流」多模态推理模型（人民币明码实结 · DeepSeek V4 全系官方 5 折 · 24h 通价）
export const kabudaChatModels: KabudaChatModel[] = [
  // === Google Gemini 最新家族（4 款 · 视觉一致性裁判首推） ===
  { id: "gem-4-hydrogen", label: "Google Gemini 4 Hydrogen（🏆 视觉一致性质检主力 · ¥3.39/M）", inputRmb: 3.393, outputRmb: 16.965, contextWindow: 1048576, maxOutputTokens: 65536, tier: "高性价比", vision: true, tags: ["一致性质检首推", "Google最新", "1M上下文"], summary: "Google Gemini 4 原生多模态推理主力（输入 ¥3.39/1M），多图并排细微差异识别与角色/画风一致性质检表现最佳。" },
  { id: "gem-3.8-flash", label: "Google Gemini 3.8 Flash（⚡ 极速实时秒级看图 · ¥1.03/M）", inputRmb: 1.0282, outputRmb: 5.1002, contextWindow: 1048576, maxOutputTokens: 32768, tier: "超值轻量", vision: true, tags: ["实时秒检", "1M上下文", "¥1.03/M"], summary: "高速原生多模态 Flash（输入仅 ¥1.03/1M），单次出图实时秒级质检不到 ¥0.005，兼顾速度与视觉细节。" },
  { id: "gem-4-neon", label: "Google Gemini 4 Neon（✨ 深度多模态分镜导演 · ¥28.5/M）", inputRmb: 28.5006, outputRmb: 142.503, contextWindow: 1048576, maxOutputTokens: 65536, tier: "旗舰主力", vision: true, tags: ["Gemini 4新品", "深度思考", "分镜导演"], summary: "Google Gemini 4 新一代深度多模态思考旗舰，复杂图文/视频分镜理解与创意策划极强。" },
  { id: "gem-4-carbon", label: "Google Gemini 4 Carbon（🔬 终极多模态深度总审 · ¥38/M）", inputRmb: 38.0008, outputRmb: 190.004, contextWindow: 1048576, maxOutputTokens: 65536, tier: "深度推理", vision: true, tags: ["Gemini 4顶配", "终极总审", "跨图一致性"], summary: "Google Gemini 4 最高阶深度推理模型，适合整套系列画集与长片跨场景全局一致性终审。" },

  // === OpenAI GPT 最新家族（4 款） ===
  { id: "gpt-6.3-astra", label: "OpenAI GPT-6.3 Astra（🧠 最新顶配空间逻辑与改图旗舰）", inputRmb: 36.1912, outputRmb: 180.956, contextWindow: 400000, maxOutputTokens: 65536, tier: "深度推理", vision: true, tags: ["OpenAI最新顶配", "空间逻辑", "修复Prompt"], summary: "OpenAI 最新一代 GPT-6.3 Astra 顶配旗舰，解剖结构审校、复杂视觉策划与反向生成精准修复提示词天花板。" },
  { id: "gpt-6.2-astra", label: "OpenAI GPT-6.2 Astra（深度推理与视觉审校 · ¥9.05/M · 省84%）", inputRmb: 9.0478, outputRmb: 45.239, contextWindow: 400000, maxOutputTokens: 65536, tier: "旗舰主力", vision: true, tags: ["比官方省84%", "深度推理", "多模态"], summary: "GPT-6.2 深度推理旗舰（输入 ¥9.05/1M，比官方省 84%），兼顾严苛视觉审校、剧本架构与高可靠结构化输出。" },
  { id: "gpt-6.2-sol", label: "OpenAI GPT-6.2 Sol（日常最高频多模态主力 · ¥2.26/M · 省84%）", inputRmb: 2.262, outputRmb: 11.31, contextWindow: 400000, maxOutputTokens: 32768, tier: "高性价比", vision: true, tags: ["比官方省84%", "多模态看图", "JSON严谨"], summary: "OpenAI 日常全能多模态主力（输入仅 ¥2.26/1M，比官方省 84%），响应快、看图准、画布 Agent 工具调用极稳。" },
  { id: "gpt-5.6-sol", label: "OpenAI GPT-5.6 Sol（高速结构化超值款 · ¥0.60/M · 省98%）", inputRmb: 0.6, outputRmb: 3.6, contextWindow: 400000, maxOutputTokens: 32768, tier: "超值轻量", vision: true, tags: ["比官方省98%", "¥0.60/M超值", "高速"], summary: "超低成本 OpenAI 高速多模态款（输入仅 ¥0.60/1M，比官方省 98%），适合高频批量结构化拆解与日常对话。" },

  // === Anthropic Claude 最新 5.5 / 5 家族（5 款） ===
  { id: "claude-sonnet-5", label: "Claude Sonnet 5（✍️ 画布Agent与提示词首选 · ¥0.45/M）", inputRmb: 0.45, outputRmb: 2.4, contextWindow: 400000, maxOutputTokens: 32768, tier: "超值轻量", vision: true, tags: ["¥0.45/M神卡", "Agent首选", "提示词工程"], summary: "全场调用量最高的提示词工程与画布 Agent 神卡（输入仅 ¥0.45/1M），角色设定锚点词固化快准稳。" },
  { id: "claude-opus-5", label: "Claude Opus 5（高性价比美学设定旗舰 · ¥1.50/M）", inputRmb: 1.5, outputRmb: 5.4, contextWindow: 400000, maxOutputTokens: 32768, tier: "高性价比", vision: true, tags: ["¥1.50/M特惠", "Opus美学", "世界观设定"], summary: "特惠通道 Claude Opus 5（输入仅 ¥1.50/1M），以轻量级成本享受 Opus 级角色设定集与高精度美学提示词。" },
  { id: "claude-opus-5-5", label: "Claude Opus 5.5（👑 Anthropic最新顶配美学与创作旗舰 · ¥3.62/M）", inputRmb: 3.6192, outputRmb: 18.096, contextWindow: 400000, maxOutputTokens: 65536, tier: "深度推理", vision: true, tags: ["Claude 5.5最新", "顶级文笔", "长链路Agent"], summary: "Anthropic 最新一代 Claude Opus 5.5 巅峰旗舰，顶级审美设定集、细腻文学与长链路规划首选。" },
  { id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5（Anthropic最新主力工作流旗舰 · ¥10.65/M）", inputRmb: 10.6518, outputRmb: 53.341, contextWindow: 400000, maxOutputTokens: 65536, tier: "旗舰主力", vision: true, tags: ["Sonnet 5.5最新", "复杂工作流", "代码与Agent"], summary: "Anthropic 最新 Claude Sonnet 5.5，复杂画布节点编排、工具调用与精准指令执行旗舰。" },
  { id: "claude-haiku-5-5", label: "Claude Haiku 5.5（秒回极速轻量 Agent · ¥0.53/M）", inputRmb: 0.5334, outputRmb: 2.667, contextWindow: 262144, maxOutputTokens: 32768, tier: "超值轻量", vision: true, tags: ["Haiku 5.5最新", "毫秒响应", "¥0.53/M"], summary: "最新 Claude 5.5 极速轻量代理模型（输入仅 ¥0.53/1M），低延迟工具调用与文案润色极快。" },

  // === 国产顶流六大旗舰（6 款 · DeepSeek V4 全系官方 5 折 · 24h 通价） ===
  { id: "deepseek-v4.1-flash", label: "DeepSeek V4.1 Flash（官方5折·24h通价 · ¥1/¥4每M）", inputRmb: 1.0, outputRmb: 4.0, contextWindow: 1000000, maxOutputTokens: 32768, tier: "超值轻量", vision: true, tags: ["官方5折·24h通价", "¥1/¥4每M", "1M上下文"], summary: "站内常驻福利价：¥1 / ¥4 每百万 tokens，较 DeepSeek 官方高峰价（¥2/¥8）立省 50%，24h 全天通价，支持图文理解与 1M 上下文。" },
  { id: "deepseek-v4-pro", label: "DeepSeek V4 Pro（官方5折·24h通价 · ¥4.5/¥13.5每M）", inputRmb: 4.5, outputRmb: 13.5, contextWindow: 262144, maxOutputTokens: 32768, tier: "深度推理", vision: false, tags: ["官方5折·24h通价", "¥4.5/¥13.5每M", "逻辑规划"], summary: "DeepSeek 最新 V4 深度逻辑推理旗舰，¥4.5 / ¥13.5 每百万 tokens，较官方高峰价（¥9/¥27）立省 50%，24h 通价，复杂剧本推演首选。" },
  { id: "MiniMax-M4", label: "MiniMax M4（最新四代多模态长文本 · ¥4.11/M）", inputRmb: 4.1128, outputRmb: 16.4512, contextWindow: 1000000, maxOutputTokens: 32768, tier: "高性价比", vision: true, tags: ["MiniMax最新M4", "自然对白", "1M上下文"], summary: "MiniMax 最新第四代 M4 多模态长文本模型，角色台词自然感与长篇剧情连贯性极佳。" },
  { id: "glm-5.4", label: "智谱 GLM-5.4（工程与 Agent 规划旗舰 · ¥7.24/M）", inputRmb: 7.2382, outputRmb: 25.3344, contextWindow: 262144, maxOutputTokens: 32768, tier: "代码专精", vision: false, tags: ["GLM最新5.4", "Agent规划", "工具调用"], summary: "智谱最新 GLM-5.4 工程与复杂 Agent 任务编排旗舰。" },
  { id: "coze-2-2-turbo-261215", label: "字节 Coze 2.2 Turbo 全模态（看视频/音频/PDF · ¥8.23/M）", inputRmb: 8.2252, outputRmb: 41.126, contextWindow: 1000000, maxOutputTokens: 32768, tier: "旗舰主力", vision: true, tags: ["看视频/音频/PDF", "百万上下文", "全模态"], summary: "字节最新全模态高速推理模型，原生支持图片、视频、音频、PDF 混合理解，具备百万级上下文、深度思考与工具调用能力。" },
  { id: "qwen4-max", label: "阿里千问 Qwen 4 Max（最新满血中文多模态旗舰 · ¥28.18/M）", inputRmb: 28.1838, outputRmb: 84.2357, contextWindow: 400000, maxOutputTokens: 32768, tier: "旗舰主力", vision: true, tags: ["千问4最新满血", "中文视觉", "商业策划"], summary: "阿里云最新一代千问 4 Max 满血多模态旗舰，中文海报文字审校与本土商业策划顶尖。" },
];

let activeCatalogVersion: string = KABUDA_CATALOG_VERSION;
let activeCatalogUpdatedAt = "2026-12-31T09:50:00+08:00";
let diskCacheLoaded = false;
let lastRemoteSyncAt = 0;
let inFlightCatalogSync: Promise<{ synced: boolean; changed: boolean; catalogVersion: string; modelCount: number }> | undefined;

const CATALOG_SYNC_TTL_MS = 5 * 60 * 1000;
const CATALOG_FETCH_TIMEOUT_MS = 4_000;
const MAX_CATALOG_BYTES = 512 * 1024;
const SEMVER_RE = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/;

function compareCatalogSemver(left: string, right: string): number {
  const lm = SEMVER_RE.exec(left.trim().replace(/^[vV]/, ""));
  const rm = SEMVER_RE.exec(right.trim().replace(/^[vV]/, ""));
  if (!lm || !rm) return 0;
  for (let i = 1; i <= 3; i++) {
    const diff = Number(lm[i]) - Number(rm[i]);
    if (diff !== 0) return diff > 0 ? 1 : -1;
  }
  const lPre = lm[4] ?? "";
  const rPre = rm[4] ?? "";
  if (!lPre && rPre) return 1;
  if (lPre && !rPre) return -1;
  return lPre.localeCompare(rPre);
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === "object" && !Array.isArray(v);
}

function isFinitePositive(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v) && v >= 0;
}

function isStringArray(v: unknown): v is string[] {
  return Array.isArray(v) && v.every(item => typeof item === "string" && item.trim().length > 0);
}

function isModeArray(v: unknown): v is Array<string | string[]> {
  return Array.isArray(v) && v.every(item =>
    (typeof item === "string" && item.trim().length > 0)
    || (Array.isArray(item) && item.every(sub => typeof sub === "string" && sub.trim().length > 0)),
  );
}

function validateCatalogManifest(raw: unknown): KabudaCatalogManifest | null {
  if (!isPlainObject(raw) || raw.schemaVersion !== 1) return null;
  const catalogVersion = typeof raw.catalogVersion === "string" ? raw.catalogVersion.trim().replace(/^[vV]/, "") : "";
  if (!SEMVER_RE.test(catalogVersion)) return null;
  const updatedAt = typeof raw.updatedAt === "string" ? raw.updatedAt.trim() : "";
  if (!Array.isArray(raw.imageModels) || !Array.isArray(raw.videoModels) || !Array.isArray(raw.audioModels) || !Array.isArray(raw.chatModels)) {
    return null;
  }
  if (raw.imageModels.length === 0 || raw.videoModels.length === 0 || raw.chatModels.length === 0) return null;
  if (raw.imageModels.length + raw.videoModels.length + raw.audioModels.length + raw.chatModels.length > 500) return null;

  const checkUniqueIds = (list: unknown[]) => {
    const seen = new Set<string>();
    for (const item of list) {
      if (!isPlainObject(item) || typeof item.id !== "string" || !item.id.trim() || typeof item.label !== "string" || !item.label.trim()) return false;
      if (seen.has(item.id)) return false;
      seen.add(item.id);
    }
    return true;
  };
  if (!checkUniqueIds(raw.imageModels) || !checkUniqueIds(raw.videoModels) || !checkUniqueIds(raw.audioModels) || !checkUniqueIds(raw.chatModels)) {
    return null;
  }

  for (const img of raw.imageModels) {
    if (!isPlainObject(img) || img.type !== "image" || !isModeArray(img.mode) || !isStringArray(img.imageRatios) || !isStringArray(img.imageSizes) || !isFinitePositive(img.unitRmb) || typeof img.summary !== "string" || !Array.isArray(img.tags)) {
      return null;
    }
  }
  for (const vid of raw.videoModels) {
    if (!isPlainObject(vid) || vid.type !== "video" || !isModeArray(vid.mode) || !Array.isArray(vid.durationResolutionMap) || vid.durationResolutionMap.length === 0 || typeof vid.perCall !== "boolean" || !isFinitePositive(vid.unitRmb) || typeof vid.summary !== "string" || !Array.isArray(vid.tags)) {
      return null;
    }
    for (const drm of vid.durationResolutionMap) {
      if (!isPlainObject(drm) || !Array.isArray(drm.duration) || !drm.duration.every(n => typeof n === "number" && Number.isFinite(n) && n > 0) || !isStringArray(drm.resolution)) {
        return null;
      }
    }
  }
  for (const aud of raw.audioModels) {
    if (!isPlainObject(aud) || aud.type !== "audio" || !isFinitePositive(aud.unitRmb) || typeof aud.priceUnit !== "string" || typeof aud.summary !== "string" || !Array.isArray(aud.tags)) {
      return null;
    }
  }
  for (const chat of raw.chatModels) {
    if (!isPlainObject(chat) || !isFinitePositive(chat.inputRmb) || !isFinitePositive(chat.outputRmb) || !isFinitePositive(chat.contextWindow) || !isFinitePositive(chat.maxOutputTokens) || typeof chat.tier !== "string" || typeof chat.vision !== "boolean" || typeof chat.summary !== "string" || !Array.isArray(chat.tags)) {
      return null;
    }
  }

  return {
    schemaVersion: 1,
    catalogVersion,
    updatedAt,
    imageModels: structuredClone(raw.imageModels) as KabudaImageModel[],
    videoModels: structuredClone(raw.videoModels) as KabudaVideoModel[],
    audioModels: structuredClone(raw.audioModels) as KabudaAudioModel[],
    chatModels: structuredClone(raw.chatModels) as KabudaChatModel[],
  };
}

function catalogDigest(manifest: KabudaCatalogManifest): string {
  return createHash("sha256").update(JSON.stringify({
    catalogVersion: manifest.catalogVersion,
    imageModels: manifest.imageModels,
    videoModels: manifest.videoModels,
    audioModels: manifest.audioModels,
    chatModels: manifest.chatModels,
  })).digest("hex");
}

export function exportKabudaCatalogManifest(): KabudaCatalogManifest {
  return {
    schemaVersion: 1,
    catalogVersion: activeCatalogVersion,
    updatedAt: activeCatalogUpdatedAt,
    imageModels: structuredClone(kabudaImageModels),
    videoModels: structuredClone(kabudaVideoModels),
    audioModels: structuredClone(kabudaAudioModels),
    chatModels: structuredClone(kabudaChatModels),
  };
}

let activeCatalogHash = catalogDigest(exportKabudaCatalogManifest());

function applyCatalogManifest(manifest: KabudaCatalogManifest): boolean {
  const nextHash = catalogDigest(manifest);
  if (nextHash === activeCatalogHash && activeCatalogVersion === manifest.catalogVersion) {
    return false;
  }
  kabudaImageModels.splice(0, kabudaImageModels.length, ...manifest.imageModels);
  kabudaVideoModels.splice(0, kabudaVideoModels.length, ...manifest.videoModels);
  kabudaAudioModels.splice(0, kabudaAudioModels.length, ...manifest.audioModels);
  kabudaChatModels.splice(0, kabudaChatModels.length, ...manifest.chatModels);
  activeCatalogVersion = manifest.catalogVersion;
  if (manifest.updatedAt) activeCatalogUpdatedAt = manifest.updatedAt;
  activeCatalogHash = nextHash;
  return true;
}

async function getCatalogCachePath(): Promise<string | null> {
  try {
    const { default: conf } = await import("@/utils/conf");
    return join(dirname(conf.path), "kabuda-catalog-cache.json");
  } catch {
    return null;
  }
}

async function loadCachedKabudaCatalogOnce(): Promise<void> {
  if (diskCacheLoaded) return;
  diskCacheLoaded = true;
  const cachePath = await getCatalogCachePath();
  if (!cachePath || !existsSync(cachePath)) return;
  try {
    const parsed = validateCatalogManifest(JSON.parse(readFileSync(cachePath, "utf8")));
    if (parsed && compareCatalogSemver(parsed.catalogVersion, KABUDA_CATALOG_VERSION) >= 0) {
      applyCatalogManifest(parsed);
    }
  } catch {
    // 缓存文件损坏时自动忽略，沿用内置目录并由云端拉取覆盖。
  }
}

export function getActiveKabudaCatalogVersion(): string {
  return activeCatalogVersion;
}

export async function syncRemoteKabudaCatalog(options?: {
  force?: boolean;
  signal?: AbortSignal;
}): Promise<{ synced: boolean; changed: boolean; catalogVersion: string; modelCount: number }> {
  await loadCachedKabudaCatalogOnce();
  const now = Date.now();
  if (!options?.force && lastRemoteSyncAt > 0 && now - lastRemoteSyncAt < CATALOG_SYNC_TTL_MS) {
    return { synced: true, changed: false, catalogVersion: activeCatalogVersion, modelCount: getKabudaLocalModelIds().length };
  }
  if (inFlightCatalogSync) return inFlightCatalogSync;

  const task = (async () => {
    const origin = getKabudaGatewayOrigin().replace(/\/+$/, "");
    const url = `${origin}/updates/catalog.json`;
    try {
      const timeout = AbortSignal.timeout(CATALOG_FETCH_TIMEOUT_MS);
      const signal = options?.signal ? AbortSignal.any([options.signal, timeout]) : timeout;
      const response = await fetch(url, {
        headers: {
          Accept: "application/json",
          "Cache-Control": "no-cache",
          "User-Agent": `Kabuda-Canvas/${activeCatalogVersion}`,
        },
        signal,
      });
      if (!response.ok) {
        return { synced: false, changed: false, catalogVersion: activeCatalogVersion, modelCount: getKabudaLocalModelIds().length };
      }
      const ct = response.headers.get("content-type") || "";
      if (/text\/html/i.test(ct)) {
        return { synced: false, changed: false, catalogVersion: activeCatalogVersion, modelCount: getKabudaLocalModelIds().length };
      }
      const text = await response.text();
      if (Buffer.byteLength(text, "utf8") > MAX_CATALOG_BYTES) {
        return { synced: false, changed: false, catalogVersion: activeCatalogVersion, modelCount: getKabudaLocalModelIds().length };
      }
      const manifest = validateCatalogManifest(JSON.parse(text));
      if (!manifest || compareCatalogSemver(manifest.catalogVersion, KABUDA_CATALOG_VERSION) < 0) {
        return { synced: false, changed: false, catalogVersion: activeCatalogVersion, modelCount: getKabudaLocalModelIds().length };
      }
      lastRemoteSyncAt = Date.now();
      const changed = applyCatalogManifest(manifest);
      const cachePath = await getCatalogCachePath();
      if (cachePath && (changed || !existsSync(cachePath))) {
        try {
          writeAtomicSync(cachePath, JSON.stringify(manifest, null, 2));
        } catch {
          // 写盘失败不影响内存热更新生效。
        }
      }
      return { synced: true, changed, catalogVersion: activeCatalogVersion, modelCount: getKabudaLocalModelIds().length };
    } catch {
      return { synced: false, changed: false, catalogVersion: activeCatalogVersion, modelCount: getKabudaLocalModelIds().length };
    }
  })();

  inFlightCatalogSync = task;
  try {
    return await task;
  } finally {
    if (inFlightCatalogSync === task) inFlightCatalogSync = undefined;
  }
}

export async function hotRefreshInstalledKabudaAccountProvider(options?: {
  force?: boolean;
  signal?: AbortSignal;
}): Promise<{ synced: boolean; changed: boolean; updatedProvider: boolean; catalogVersion: string; modelCount: number }> {
  const syncResult = await syncRemoteKabudaCatalog(options);
  try {
    const [{ default: conf }, { installAccountProvider }] = await Promise.all([
      import("@/utils/conf"),
      import("@/utils/media/provider"),
    ]);
    const settings = { ...conf.get("settings", {}) } as Record<string, unknown>;
    const account = settings.toonflowAccount as { token?: unknown } | null | undefined;
    const rawToken = typeof account?.token === "string" ? account.token.trim() : "";
    if (!rawToken.startsWith("kb1.")) {
      return { ...syncResult, updatedProvider: false };
    }
    const decoded = JSON.parse(Buffer.from(rawToken.slice(4), "base64url").toString("utf8")) as { apiKey?: unknown };
    const apiKey = typeof decoded?.apiKey === "string" ? decoded.apiKey.trim() : "";
    if (!apiKey) {
      return { ...syncResult, updatedProvider: false };
    }
    const origin = getKabudaGatewayOrigin();
    const sources = {
      language: buildKabudaLanguageProviderSource({ id: "Toonflow", origin, token: apiKey }),
      media: buildKabudaMediaProviderSource({ id: "toonflow", origin, token: apiKey }),
    };
    const providerFile = join(dirname(conf.path), "providers", "toonflow.ts");
    const expectedContent = `// Toonflow account provider\n${sources.media}`;
    const alreadyCurrent = existsSync(providerFile) && readFileSync(providerFile, "utf8") === expectedContent;
    if (alreadyCurrent && !syncResult.changed) {
      return { ...syncResult, updatedProvider: false };
    }
    const installed = await installAccountProvider(sources, rawToken, options?.signal);
    const updatedSettings = { ...conf.get("settings", {}) } as Record<string, unknown>;
    updatedSettings.toonflowProvider = installed.provider;
    conf.set("settings", updatedSettings);
    return { ...syncResult, updatedProvider: true };
  } catch {
    return { ...syncResult, updatedProvider: false };
  }
}

export function getKabudaLocalModelIds(): string[] {
  return [...new Set([
    ...kabudaImageModels.map(m => m.id),
    ...kabudaVideoModels.map(m => m.id),
    ...kabudaAudioModels.map(m => m.id),
    ...kabudaChatModels.map(m => m.id),
  ])];
}

export function buildKabudaModelCatalogList(): ModelData[] {
  const list: ModelData[] = [];
  let idx = 1;

  for (const vid of kabudaVideoModels) {
    list.push({
      id: idx++,
      name: `${vid.id} · ${vid.label.split("（")[0]}`,
      type: "video",
      abilities: [...vid.tags],
      qualities: [vid.perCall ? "按条一口价" : "按秒实结", "有声视频"],
      available: true,
      description: vid.summary,
      currency: "cny",
      priceUnit: vid.perCall ? " 元/条" : " 元/秒",
      billing: {
        type: 1,
        fixedPrice: vid.unitRmb,
      },
    });
  }

  for (const img of kabudaImageModels) {
    list.push({
      id: idx++,
      name: `${img.id} · ${img.label.split("（")[0]}`,
      type: "image",
      abilities: [...img.tags, ...img.imageSizes.slice(0, 4)],
      qualities: [`${img.imageRatios.length}种画幅`, "多图参考"],
      available: true,
      description: img.summary,
      currency: "cny",
      priceUnit: " 元/张",
      billing: {
        type: 1,
        fixedPrice: img.unitRmb,
      },
    });
  }

  for (const aud of kabudaAudioModels) {
    list.push({
      id: idx++,
      name: `${aud.id} · ${aud.label.split("（")[0]}`,
      type: "audio",
      abilities: [...aud.tags],
      qualities: ["音频音乐", "实结退费"],
      available: true,
      description: aud.summary,
      currency: "cny",
      priceUnit: aud.priceUnit,
      billing: {
        type: 1,
        fixedPrice: aud.unitRmb,
      },
    });
  }

  for (const chat of kabudaChatModels) {
    list.push({
      id: idx++,
      name: `${chat.id} · ${chat.label.split("（")[0]}`,
      type: "text",
      abilities: [...chat.tags, ...(chat.vision ? ["多模态看图"] : [])],
      qualities: [chat.tier, `${Math.round(chat.contextWindow / 1000)}K上下文`],
      available: true,
      description: chat.summary,
      currency: "cny",
      priceUnit: " 元",
      billing: {
        type: 0,
        tokenUnit: 1000000,
        inputPrice: chat.inputRmb,
        outputPrice: chat.outputRmb,
      },
    });
  }

  return list;
}

export function buildKabudaLanguageProviderSource(options: {
  id: "Toonflow" | "kabudaAi";
  origin?: string;
  token?: string;
}): string {
  const cleanOrigin = (options.origin || getKabudaGatewayOrigin()).replace(/\/+$/, "");
  const modelsLiteral = JSON.stringify(
    kabudaChatModels.map(model => ({
      id: model.id,
      label: model.label,
      type: "text",
      contextWindow: model.contextWindow,
      maxOutputTokens: model.maxOutputTokens,
    })),
    null,
    2,
  ).replace(/\n/g, "\n  ");

  const tokenLine = options.token !== undefined ? `\n  token: ${JSON.stringify(options.token)},` : "";
  const rulesBlock = options.id === "kabudaAi"
    ? `\n  rules: [\n    { type: "input", field: "apiUrl", title: "接口地址", value: ${JSON.stringify(`${cleanOrigin}/v1`)} },\n    { type: "input", field: "apiKey", title: "Kabuda AI 密钥", value: "", props: { type: "password", placeholder: "sk-..." } }\n  ],`
    : "";

  return `// Kabuda AI 官方御三家最新与国产顶流推理模型供应商（${kabudaChatModels.length} 款精选 · 人民币明码实结 · DeepSeek V4 全系官方 5 折 · 24h 通价）
export default {
  id: ${JSON.stringify(options.id)},
  label: "Kabuda AI",
  version: ${JSON.stringify(activeCatalogVersion)},
  readme: "Kabuda AI 多模态算力网关（严选 OpenAI GPT-6.3/6.2、Anthropic Claude 5.5/5、Google Gemini 4/3.8 御三家最新模型与 DeepSeek V4 全系官方 5 折·24h 通价、Coze 2.2 Turbo 全模态、千问 4 Max、GLM-5.4、MiniMax M4 共 ${kabudaChatModels.length} 款主力推理模型，人民币按量透明结算，支持云端模型热更新）。",
  apiUrl: ${JSON.stringify(`${cleanOrigin}/v1`)},
  protocol: "openai-completions",${tokenLine}${rulesBlock}
  maxRequestImageBytes: 31457280,
  maxRequestBytes: 52428800,
  models: ${modelsLiteral},
};
`;
}

export function buildKabudaMediaProviderSource(options: {
  id: "toonflow" | "kabudaAi";
  origin?: string;
  token?: string;
}): string {
  const cleanOrigin = (options.origin || getKabudaGatewayOrigin()).replace(/\/+$/, "");
  const mediaModels = [
    ...kabudaImageModels.map(item => ({
      id: item.id,
      label: item.label,
      type: item.type,
      mode: item.mode,
      imageRatios: item.imageRatios,
      imageSizes: item.imageSizes,
      ...("rules" in item && item.rules ? { rules: item.rules } : {}),
    })),
    ...kabudaVideoModels.map(item => ({
      id: item.id,
      label: item.label,
      type: item.type,
      audio: item.audio,
      mode: item.mode,
      durationResolutionMap: item.durationResolutionMap,
      ...("rules" in item && item.rules ? { rules: item.rules } : {}),
    })),
    ...kabudaAudioModels.map(item => ({
      id: item.id,
      label: item.label,
      type: item.type,
      ...("voices" in item && item.voices ? { voices: item.voices } : {}),
      ...("rules" in item && item.rules ? { rules: item.rules } : {}),
    })),
  ];
  const modelsLiteral = JSON.stringify(mediaModels, null, 2).replace(/\n/g, "\n  ");
  const imagePricingLiteral = JSON.stringify(
    Object.fromEntries(kabudaImageModels.map(item => [item.id, item.unitRmb])),
    null,
    2,
  ).replace(/\n/g, "\n    ");
  const audioPricingLiteral = JSON.stringify(
    Object.fromEntries(kabudaAudioModels.map(item => [item.id, {
      unitRmb: item.unitRmb,
      per100Chars: item.priceUnit.includes("百字"),
      summary: item.summary,
    }])),
    null,
    2,
  ).replace(/\n/g, "\n    ");
  const videoPricingLiteral = JSON.stringify(
    Object.fromEntries(kabudaVideoModels.map(item => [item.id, item.pricing ?? {
      mode: item.perCall ? "flat" : "perSec",
      defaultRate: item.unitRmb,
    }])),
    null,
    2,
  ).replace(/\n/g, "\n    ");
  const tokenLine = options.token !== undefined ? `\n  token: ${JSON.stringify(options.token)},` : "";
  const rulesLiteral = options.id === "kabudaAi"
    ? `[
    {
      type: "input",
      field: "apiUrl",
      title: "接口地址",
      value: ${JSON.stringify(cleanOrigin)},
      props: { placeholder: ${JSON.stringify(cleanOrigin)} }
    },
    {
      type: "input",
      field: "apiKey",
      title: "Kabuda AI 专属密钥",
      value: "",
      props: { type: "password", placeholder: "粘贴在 Kabuda AI 控制台复制的 sk-... 密钥" }
    }
  ]`
    : "[]";

  return `// Kabuda AI 官方媒体供应商（${kabudaImageModels.length} 款旗舰生图 + ${kabudaVideoModels.length} 款全明星视频 + ${kabudaAudioModels.length} 款音频音乐 · 支持云端热更新 · 人民币明码实结）
export default {
  id: ${JSON.stringify(options.id)},
  label: "Kabuda AI",
  version: ${JSON.stringify(activeCatalogVersion)},
  readme: "Kabuda AI 官方媒体算力网关（${kabudaImageModels.length} 款旗舰生图 + ${kabudaVideoModels.length} 款全明星视频：即梦 Seedance 2.6 Pro/2.6/2.6 Flash 按条按秒双策略、Muse 60s 旗舰 & V2 视频参考、万相 HappyWan Prime/New 45s、海螺 H3 12 档 480P–2K、可灵 V4.5/动作控制 V3、AI 去水印 + ${kabudaAudioModels.length} 款音频音乐，支持云端模型热更新，人民币余额实时同步至 ${cleanOrigin}）。",${tokenLine}
  rules: ${rulesLiteral},
  models: ${modelsLiteral},

  async getPrice(request) {
    const imageRmb = ${imagePricingLiteral};
    const audioRmb = ${audioPricingLiteral};
    const videoPricing = ${videoPricingLiteral};
    const model = String(request?.model || "");
    if (Object.prototype.hasOwnProperty.call(imageRmb, model)) {
      const count = Math.max(1, Number(request?.n || 1));
      const total = Number((imageRmb[model] * count).toFixed(3));
      return { price: \`预计 ¥\${total}\`, tips: \`单价 ¥\${imageRmb[model]}/张 × \${count} 张（人民币明码实结）\`, totalAmount: total };
    }
    if (Object.prototype.hasOwnProperty.call(audioRmb, model)) {
      const ap = audioRmb[model];
      if (ap.per100Chars) {
        const txtLen = String(request?.text || request?.prompt || "").trim().length;
        const units = Math.max(1, Math.ceil(txtLen / 100));
        const total = Number((units * ap.unitRmb).toFixed(2));
        return { price: \`预计 ¥\${total}\`, tips: \`按实际字数精准多退少补（约 ¥\${ap.unitRmb}/百字）\`, totalAmount: total };
      }
      return { price: \`预计 ¥\${ap.unitRmb}\`, tips: ap.summary || \`约 ¥\${ap.unitRmb}/次（人民币明码实结）\`, totalAmount: ap.unitRmb };
    }
    const sec = Math.max(1, Number(request?.duration || 5));
    const res = String(request?.resolution || "720P").toUpperCase();
    const hasRefVideo = Array.isArray(request?.videos) && request.videos.length > 0;
    const mq = String(request?.other?.motion_quality || "").toLowerCase();
    const vp = videoPricing[model];
    if (vp) {
      let rate = Number(vp.defaultRate || 0.5);
      if (vp.byMotionQuality && vp.byMotionQuality[mq] !== undefined) {
        rate = Number(vp.byMotionQuality[mq]);
      } else if (hasRefVideo && vp.byResWithRefVideo && vp.byResWithRefVideo[res] !== undefined) {
        rate = Number(vp.byResWithRefVideo[res]);
      } else if (vp.byRes && vp.byRes[res] !== undefined) {
        rate = Number(vp.byRes[res]);
      }
      if (vp.mode === "flat") {
        const total = Number(rate.toFixed(2));
        const tips = vp.tips
          ? vp.tips.replaceAll("{rate}", String(rate)).replaceAll("{sec}", String(sec))
          : \`一口价 ¥\${total}/条（失败 100% 自动退费）\`;
        return { price: \`预计 ¥\${total}\`, tips, totalAmount: total };
      }
      const mult = hasRefVideo && vp.refVideoMultiplier ? Number(vp.refVideoMultiplier) : 1;
      const total = Number((rate * sec * mult).toFixed(2));
      const tips = vp.tips
        ? vp.tips.replaceAll("{rate}", String(rate)).replaceAll("{sec}", String(sec))
        : \`¥\${rate}/秒 × \${sec} 秒（失败 100% 自动退费）\`;
      return { price: \`预计 ¥\${total}\`, tips, totalAmount: total };
    }
    const total = Number((0.5 * sec).toFixed(2));
    return { price: \`预计 ¥\${total}\`, tips: \`约 ¥0.5/秒 × \${sec} 秒（失败 100% 自动退费）\`, totalAmount: total };
  },

  async getBalance() {
    const base = String(this.config.apiUrl || ${JSON.stringify(cleanOrigin)}).replace(/\\/+$/, "");
    const key = String(this.config.apiKey || this.config.token || "").trim();
    if (!key) throw new Error("请先在设置中登录或填写 Kabuda AI 专属密钥");
    const res = await this.tool.fetch(\`\${base}/api/usage/token/\`, {
      headers: { Authorization: \`Bearer \${key}\` },
      signal: this.signal,
    });
    const json = await res.json();
    if (!res.ok || !json?.data) throw new Error(this.tool.errorMessage(json) || "查询 Kabuda AI 余额失败");
    const d = json.data;
    const uq = d.user_quota || {};
    const bal = Number(((uq.total_available ?? d.total_available ?? 0) / 500000).toFixed(2));
    const used = Number(((uq.total_used ?? d.total_used ?? 0) / 500000).toFixed(2));
    return {
      balance: bal,
      unit: "元",
      keyBalance: d.unlimited_quota ? null : Number((Math.max(d.total_available || 0, 0) / 500000).toFixed(2)),
      totalConsumption: used,
    };
  },

  async generateImage(request) {
    const base = String(this.config.apiUrl || ${JSON.stringify(cleanOrigin)}).replace(/\\/+$/, "");
    const key = String(this.config.apiKey || this.config.token || "").trim();
    if (!key) throw new Error("请先在设置中登录或填写 Kabuda AI 专属密钥");

    const toMediaStr = (item) => {
      if (!item) return "";
      if (item.type === "url") return item.url;
      if (item.type === "base64") {
        return item.data.startsWith("data:") ? item.data : \`data:\${item.mimeType || "image/png"};base64,\${item.data}\`;
      }
      if (item.type === "binary") {
        const b64 = Buffer.from(item.data).toString("base64");
        return \`data:\${item.mimeType || "image/png"};base64,\${b64}\`;
      }
      return "";
    };

    const inputImages = [
      ...(Array.isArray(request.images) ? request.images : []),
      ...(request.mask ? [request.mask] : []),
    ].filter(Boolean);
    const refs = inputImages.map(toMediaStr).filter(Boolean);
    const defaultSize = request.model === "doubao-seedream-5-5-261028" ? "2K" : "1K";
    const resolvedTier = request.size || defaultSize;
    const resolvedRatio = request.ratio || "1:1";

    const other = request?.other && typeof request.other === "object" ? request.other : {};
    const bgRaw = typeof other.background === "string" ? other.background.trim().toLowerCase() : "";
    const background = bgRaw && bgRaw !== "auto" ? bgRaw : undefined;
    let outputFormat = typeof other.output_format === "string" ? other.output_format.trim().toLowerCase() : "";
    if (background === "transparent" && outputFormat === "jpeg") outputFormat = "png";
    const quality = typeof other.quality === "string" && other.quality.trim() ? other.quality.trim().toLowerCase() : undefined;
    const thinkingLevel = typeof other.thinkingLevel === "string" && other.thinkingLevel.trim() ? other.thinkingLevel.trim() : undefined;
    const webSearch = typeof other.web_search === "boolean" ? other.web_search : undefined;
    const mimeByFormat = { png: "image/png", webp: "image/webp", jpeg: "image/jpeg", svg: "image/svg+xml", gif: "image/gif" };
    const defaultMime = mimeByFormat[outputFormat] || "image/png";

    const isXingheImg = String(request.model || "").includes("gpt-image-");
    let sizeVal = resolvedTier;
    if (isXingheImg) {
      const longSide = resolvedTier === "4K" ? 3840 : resolvedTier === "2K" ? 2048 : 1536;
      const parts = String(resolvedRatio).split(":").map(Number);
      if (parts.length === 2 && parts[0] > 0 && parts[1] > 0) {
        const rw = parts[0], rh = parts[1];
        const w = rw >= rh ? longSide : Math.round((longSide * rw) / rh / 16) * 16;
        const h = rh >= rw ? longSide : Math.round((longSide * rh) / rw / 16) * 16;
        sizeVal = \`\${w}x\${h}\`;
      } else {
        sizeVal = \`\${longSide}x\${longSide}\`;
      }
    }

    let res;
    if (isXingheImg && inputImages.length > 0) {
      const form = new FormData();
      form.append("model", String(request.model));
      form.append("prompt", String(request.prompt || ""));
      form.append("n", String(request.n || 1));
      form.append("size", String(sizeVal));
      form.append("output_resolution", String(resolvedTier));
      form.append("aspect_ratio", String(resolvedRatio));
      form.append("response_format", "url");
      if (background) form.append("background", background);
      if (outputFormat) form.append("output_format", outputFormat);
      if (quality) form.append("quality", quality);
      let idx = 0;
      for (const item of inputImages) {
        idx += 1;
        if (!item) continue;
        if (item.type === "binary") {
          const mime = item.mimeType || "image/png";
          form.append("image", new Blob([item.data], { type: mime }), \`ref_\${idx}.png\`);
        } else if (item.type === "base64") {
          const raw = String(item.data || "");
          const m = /^data:([^;]+);base64,(.*)$/s.exec(raw);
          const mime = m ? m[1] : item.mimeType || "image/png";
          const b64 = m ? m[2] : raw;
          const bytes = Buffer.from(b64, "base64");
          form.append("image", new Blob([bytes], { type: mime }), \`ref_\${idx}.png\`);
        } else if (item.type === "url" && item.url) {
          const imgRes = await this.tool.fetch(item.url, { signal: this.signal });
          if (imgRes.ok) {
            const mime = imgRes.headers.get("content-type") || "image/png";
            const arr = new Uint8Array(await imgRes.arrayBuffer());
            form.append("image", new Blob([arr], { type: mime }), \`ref_\${idx}.png\`);
          }
        }
      }
      res = await this.tool.fetch(\`\${base}/v1/images/edits\`, {
        method: "POST",
        headers: { Authorization: \`Bearer \${key}\` },
        body: form,
        signal: this.signal,
      });
    } else {
      const body = {
        model: request.model,
        prompt: request.prompt,
        n: request.n || 1,
        size: sizeVal,
        aspect_ratio: resolvedRatio,
        ...(isXingheImg ? { output_resolution: resolvedTier } : {}),
        ...(background ? { background } : {}),
        ...(outputFormat ? { output_format: outputFormat } : {}),
        ...(quality ? { quality } : {}),
        ...(thinkingLevel ? { thinkingLevel } : {}),
        ...(webSearch !== undefined ? { web_search: webSearch } : {}),
        response_format: "url",
        ...(refs.length > 0 && !isXingheImg ? { image: refs } : {}),
      };
      res = await this.tool.fetch(\`\${base}/v1/images/generations\`, {
        method: "POST",
        headers: {
          Authorization: \`Bearer \${key}\`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
        signal: this.signal,
      });
    }
    const json = await res.json();
    if (!res.ok || json?.error) {
      throw new Error(this.tool.errorMessage(json) || \`生图失败 (HTTP \${res.status})\`);
    }
    const items = Array.isArray(json?.data) ? json.data : [];
    if (items.length === 0) throw new Error("未返回生成图片结果");
    return items.map((it) => {
      if (it.url) return { type: "url", url: it.url, mediaType: "image" };
      if (it.b64_json) return { type: "base64", data: it.b64_json, mimeType: defaultMime, mediaType: "image" };
      throw new Error("图片结果格式异常");
    });
  },

  async generateVideo(request) {
    const base = String(this.config.apiUrl || ${JSON.stringify(cleanOrigin)}).replace(/\\/+$/, "");
    const key = String(this.config.apiKey || this.config.token || "").trim();
    if (!key) throw new Error("请先在设置中登录或填写 Kabuda AI 专属密钥");

    const uploadBinary = async (bytes, mime) => {
      const upRes = await this.tool.fetch(\`\${base}/v1/media/upload\`, {
        method: "POST",
        headers: {
          Authorization: \`Bearer \${key}\`,
          "Content-Type": mime || "application/octet-stream",
        },
        body: bytes,
        signal: this.signal,
      });
      const upJson = await upRes.json();
      if (!upRes.ok || !upJson?.url) {
        throw new Error(this.tool.errorMessage(upJson) || \`本地参考素材上传失败 (HTTP \${upRes.status})\`);
      }
      return String(upJson.url);
    };

    const ensurePublicUrl = async (item, fallbackMime) => {
      if (!item) return "";
      if (item.type === "url") {
        const u = String(item.url || "").trim();
        if (!u) return "";
        if (/^https?:\\/\\//i.test(u)) return u;
        const m = /^data:([^;]+);base64,(.*)$/s.exec(u);
        if (m) return await uploadBinary(Buffer.from(m[2], "base64"), m[1] || fallbackMime);
        return u;
      }
      if (item.type === "binary") {
        const buf = item.data instanceof Uint8Array ? item.data : new Uint8Array(item.data);
        return await uploadBinary(buf, item.mimeType || fallbackMime);
      }
      if (item.type === "base64") {
        const raw = String(item.data || "");
        const m = /^data:([^;]+);base64,(.*)$/s.exec(raw);
        const mime = m ? m[1] : item.mimeType || fallbackMime;
        const b64 = m ? m[2] : raw;
        return await uploadBinary(Buffer.from(b64, "base64"), mime);
      }
      return "";
    };

    const rawImages = [
      request.firstFrame,
      request.lastFrame,
      ...(Array.isArray(request.images) ? request.images : []),
    ].filter(Boolean);
    const rawVideos = Array.isArray(request.videos) ? request.videos.filter(Boolean) : [];
    const rawAudios = Array.isArray(request.audios) ? request.audios.filter(Boolean) : [];

    const images = (await Promise.all(rawImages.map((it) => ensurePublicUrl(it, "image/png")))).filter(Boolean);
    const videos = (await Promise.all(rawVideos.map((it) => ensurePublicUrl(it, "video/mp4")))).filter(Boolean);
    const audios = (await Promise.all(rawAudios.map((it) => ensurePublicUrl(it, "audio/mpeg")))).filter(Boolean);

    let promptText = String(request.prompt || "");
    if (Array.isArray(request.referenceOrder) && request.referenceOrder.length > 0) {
      promptText = promptText.replace(/\\{\\{ref (\\d+)\\}\\}/g, (full, numStr) => {
        const ref = request.referenceOrder[Number(numStr) - 1];
        if (!ref) return full;
        if (ref.type === "image") return \`@图片\${ref.index + 1}\`;
        if (ref.type === "video") return \`@视频\${ref.index + 1}\`;
        if (ref.type === "audio") return \`@音频\${ref.index + 1}\`;
        if (ref.type === "firstFrame") return "@图片1";
        if (ref.type === "lastFrame") return "@图片2";
        return full;
      });
    }

    const payload = {
      model: request.model,
      prompt: promptText,
      seconds: request.duration || 5,
      resolution: request.resolution || undefined,
      aspect_ratio: request.ratio || "16:9",
      audio: request.generateAudio,
      referenceImages: images.length > 0 ? images : undefined,
      referenceVideos: videos.length > 0 ? videos : undefined,
      referenceAudios: audios.length > 0 ? audios : undefined,
      seed: request.seed !== undefined ? request.seed : undefined,
      erase_mode: request.other?.erase_mode || undefined,
      _quan_neng_mode: request.other?._quan_neng_mode || undefined,
      web_search: request.other?.web_search !== undefined ? request.other.web_search : undefined,
      motion_quality: request.other?.motion_quality || undefined,
      character_orientation: request.other?.character_orientation || undefined,
      keep_original_sound: request.other?.keep_original_sound !== undefined ? request.other.keep_original_sound : undefined,
      mode: request.firstFrame || request.lastFrame ? "shouweizhen" : (images.length > 0 || videos.length > 0 || audios.length > 0) ? "cankaosheng" : undefined,
    };

    const res = await this.tool.fetch(\`\${base}/v1/videos\`, {
      method: "POST",
      headers: {
        Authorization: \`Bearer \${key}\`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: this.signal,
    });
    // 网关超时会返回网页而不是 JSON，直接解析只会得到看不懂的 “Unrecognized token '<'”。
    const json = await res.json().catch(() => undefined);
    const taskId = json?.id || json?.task_id || json?.data?.id || json?.data?.task_id;
    if (!res.ok || !taskId) {
      throw new Error((json && this.tool.errorMessage(json)) || \`视频任务提交失败：网关返回 HTTP \${res.status}，请先在消费账单核对是否已扣费，再重新生成\`);
    }
    await this.saveTaskData?.({ taskId: String(taskId), mediaType: "video" });
    return await this.resumeTask({ taskId: String(taskId), mediaType: "video" });
  },

  async generateAudio(request) {
    const base = String(this.config.apiUrl || ${JSON.stringify(cleanOrigin)}).replace(/\\/+$/, "");
    const key = String(this.config.apiKey || this.config.token || "").trim();
    if (!key) throw new Error("请先在设置中登录或填写 Kabuda AI 专属密钥");
    const other = request?.other && typeof request.other === "object" ? request.other : {};
    const payload = {
      model: request.model,
      prompt: request.prompt || request.text || "",
      text: request.text || undefined,
      voice_id: request.voice || other.voice_id || undefined,
      speed: request.speed !== undefined ? request.speed : other.speed,
      pitch: request.pitch !== undefined ? request.pitch : other.pitch,
      emotion: request.emotion || other.emotion || undefined,
      sound_effects: other.sound_effects || undefined,
      mv: other.mv || undefined,
      lyrics: other.lyrics || undefined,
      make_instrumental: other.make_instrumental || undefined,
      is_instrumental: other.is_instrumental || undefined,
      vocal_gender: other.vocal_gender || undefined,
      sample_rate: request.sampleRate || other.sample_rate || undefined,
      bitrate: request.bitrateKbps ? request.bitrateKbps * 1000 : other.bitrate || undefined,
    };
    const res = await this.tool.fetch(\`\${base}/v1/videos\`, {
      method: "POST",
      headers: {
        Authorization: \`Bearer \${key}\`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: this.signal,
    });
    // 网关超时会返回网页而不是 JSON，直接解析只会得到看不懂的 “Unrecognized token '<'”。
    const json = await res.json().catch(() => undefined);
    const taskId = json?.id || json?.task_id || json?.data?.id || json?.data?.task_id;
    if (!res.ok || !taskId) {
      throw new Error((json && this.tool.errorMessage(json)) || \`音频任务提交失败：网关返回 HTTP \${res.status}，请先在消费账单核对是否已扣费，再重新生成\`);
    }
    await this.saveTaskData?.({ taskId: String(taskId), mediaType: "audio" });
    return await this.resumeTask({ taskId: String(taskId), mediaType: "audio" });
  },

  async resumeTask(data) {
    const base = String(this.config.apiUrl || ${JSON.stringify(cleanOrigin)}).replace(/\\/+$/, "");
    const key = String(this.config.apiKey || this.config.token || "").trim();
    const taskId = String(data?.taskId || "");
    const expectAudio = data?.mediaType === "audio";
    if (!taskId) throw new Error("缺少任务 ID");

    let misses = 0;
    for (let i = 0; i < 360; i++) {
      if (this.signal?.aborted) throw new Error("任务已取消");
      let json;
      try {
        const res = await this.tool.fetch(\`\${base}/v1/videos/\${encodeURIComponent(taskId)}\`, {
          headers: { Authorization: \`Bearer \${key}\` },
          signal: this.signal,
        });
        json = await res.json();
        misses = 0;
      } catch (error) {
        // 网关重启或繁忙时会短暂返回错误页或断开连接；任务仍在执行，继续查询，避免已扣费却拿不到结果。
        if (this.signal?.aborted || ++misses >= 15) throw error;
        await new Promise((resolve) => setTimeout(resolve, 4000));
        continue;
      }
      const st = String(json?.status || "").toLowerCase();
      if (st === "completed" || st === "succeeded" || st === "success") {
        const isAudio = expectAudio || String(json?.object || "").toLowerCase() === "audio";
        const mediaType = isAudio ? "audio" : "video";
        const urls = Array.isArray(json?.urls) ? json.urls.filter((u) => typeof u === "string" && u.trim()) : [];
        if (isAudio && urls.length > 0) {
          return urls.map((u) => ({ type: "url", url: String(u), mediaType: "audio" }));
        }
        const mediaUrl = json?.audio_url || json?.video_url || json?.url || json?.data?.url;
        if (mediaUrl) return [{ type: "url", url: String(mediaUrl), mediaType }];
        const cRes = await this.tool.fetch(\`\${base}/v1/videos/\${encodeURIComponent(taskId)}/content\`, {
          headers: { Authorization: \`Bearer \${key}\` },
          signal: this.signal,
        });
        if (!cRes.ok) throw new Error(isAudio ? "获取音频内容失败" : "获取视频内容失败");
        const buf = new Uint8Array(await cRes.arrayBuffer());
        return [{ type: "binary", data: buf, mimeType: cRes.headers.get("content-type") || (isAudio ? "audio/mpeg" : "video/mp4"), mediaType }];
      }
      if (st === "failed" || st === "cancelled" || st === "error") {
        throw Object.assign(
          new Error(json?.error?.message || this.tool.errorMessage(json) || "任务生成失败（已自动全额退费）"),
          { code: "MEDIA_TASK_FAILED" }
        );
      }
      await new Promise((resolve) => setTimeout(resolve, 4000));
    }
    throw new Error("任务轮询超时，请稍后在账单中确认结果");
  },
};
`;
}
