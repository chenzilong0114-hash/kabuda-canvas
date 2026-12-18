import { getKabudaGatewayOrigin } from "./kabudaBootstrap";
import type { ModelData } from "./types";

export const kabudaGatewayOrigin = getKabudaGatewayOrigin();
export const kabudaStudioUrl = `${kabudaGatewayOrigin}/`;
export const kabudaRechargeShopUrl = "https://wzyp.cn/shop/VU18KPD5";

// 8 款御三家与行业最常用旗舰生图模型（1 积分 = ¥0.10）
export const kabudaImageModels = [
  {
    id: "banana-3",
    label: "Google 纳米香蕉 3（8K旗舰 · 14图锁脸 · 2.7积分/张）",
    type: "image" as const,
    mode: ["text", "singleImage", "multiReference"],
    imageRatios: ["1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3", "4:5", "5:4", "21:9", "1:4", "4:1", "1:8", "8:1"],
    imageSizes: ["1K", "2K", "4K", "8K"],
    unitPoints: 2.7,
    summary: "Google 最新一代 8K 视觉一致性天花板，支持 1K–8K 输出、14 种画幅与 14 图参考，多角色锁脸首选。",
    tags: ["8K旗舰", "14图锁脸", "2.7积分/张"],
  },
  {
    id: "banana-pro",
    label: "Google 纳米香蕉 Pro（4K商业摄影 · 2.3积分/张）",
    type: "image" as const,
    mode: ["text", "singleImage", "multiReference"],
    imageRatios: ["1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3", "4:5", "5:4", "21:9"],
    imageSizes: ["1K", "2K", "4K"],
    unitPoints: 2.3,
    summary: "Google 商业摄影级 4K 旗舰，写实光影质感与多参考图融合极佳，适合高端 KV 与商业人像。",
    tags: ["商业摄影", "4K超清", "2.3积分/张"],
  },
  {
    id: "banana-2.1",
    label: "Google 纳米香蕉 2.1（4K角色定妆 · 2.2积分/张）",
    type: "image" as const,
    mode: ["text", "singleImage", "multiReference"],
    imageRatios: ["1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3", "4:5", "5:4"],
    imageSizes: ["1K", "2K", "4K"],
    unitPoints: 2.2,
    summary: "高颜值角色三视图与连续分镜生图模型，支持最多 14 张参考图保持人物五官与服装一致。",
    tags: ["角色定妆", "14图参考", "2.2积分/张"],
  },
  {
    id: "gpt-image-2.6-sunburst-特价",
    label: "OpenAI GPT Image 2.6 Sunburst（4K精修同价 · 0.9积分/张）",
    type: "image" as const,
    mode: ["text", "singleImage", "multiReference"],
    imageRatios: ["1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3"],
    imageSizes: ["1K", "2K", "4K"],
    unitPoints: 0.9,
    summary: "OpenAI 最新 2.6 增强精修版，1K/2K/4K 全档位同价仅 0.9 积分/张，多参考图改图与电影构图首选。",
    tags: ["4K同价", "多图精修", "0.9积分/张"],
  },
  {
    id: "gpt-image-2.6-flare-特价",
    label: "OpenAI GPT Image 2.6 Flare（4K极速同价 · 0.9积分/张）",
    type: "image" as const,
    mode: ["text", "singleImage", "multiReference"],
    imageRatios: ["1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3"],
    imageSizes: ["1K", "2K", "4K"],
    unitPoints: 0.9,
    summary: "OpenAI 最新 2.6 极速标准版，1K/2K/4K 全档位同价仅 0.9 积分/张，适合高并发分镜与商品换景抽卡。",
    tags: ["4K同价", "极速出图", "0.9积分/张"],
  },
  {
    id: "tt-image-2.6",
    label: "TT Image 2.6（文字排版/透明底 · 0.65积分/张）",
    type: "image" as const,
    mode: ["text", "singleImage", "multiReference"],
    imageRatios: ["1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3", "5:4", "4:5", "2:1", "1:2", "21:9", "9:21"],
    imageSizes: ["1K", "2K", "4K"],
    unitPoints: 0.65,
    summary: "全场超低成本生图王，支持最多 16 张参考图，中英文海报排版与透明背景 PNG 立绘资产表现极佳。",
    tags: ["16图参考", "文字排版", "透明背景"],
  },
  {
    id: "muse-image",
    label: "Muse Image（16画幅超宽长图 · 1.0积分/张）",
    type: "image" as const,
    mode: ["text", "singleImage", "multiReference"],
    imageRatios: ["1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3", "5:4", "4:5", "21:9", "2:1", "1:2", "1:4", "4:1", "1:8", "8:1"],
    imageSizes: ["1K", "2K"],
    unitPoints: 1.0,
    summary: "支持含 4:1 / 8:1 超宽横幅与超长竖图在内的 16 种画幅及最多 10 张参考图，仅 1.0 积分/张。",
    tags: ["16种画幅", "超宽长图", "1.0积分/张"],
  },
  {
    id: "doubao-seedream-5-5-261028",
    label: "字节即梦 Seedream 5.5（2K中文海报 · 3.3积分/张）",
    type: "image" as const,
    mode: ["text", "singleImage", "multiReference"],
    imageRatios: ["1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3", "21:9"],
    imageSizes: ["2K"],
    unitPoints: 3.3,
    summary: "字节最新即梦 5.5 高清生图，固定 2K 直出，支持 10 图参考，中式美学与中文海报光影表现顶级。",
    tags: ["中文海报", "2K直出", "3.3积分/张"],
  },
];

// 18 款全明星在线视频模型（1 积分 = ¥0.10）
export const kabudaVideoModels = [
  {
    id: "minimax-hailuo-h3",
    label: "海螺 MiniMax H3（480P-1440P · 1.0积分/秒）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", ["imageReference:9", "audioReference:3"]],
    durationResolutionMap: [
      { duration: [3, 4, 5, 6, 8, 10, 12, 15], resolution: ["480P", "768P", "1088P", "1440P"], ratio: ["16:9", "9:16"] },
    ],
    perCall: false,
    unitPoints: 1.0,
    summary: "海螺 MiniMax H3 多分辨率按秒主力（480P–1440P，3–15 秒），支持 9 图 + 3 音频与固定 Seed，仅 1.0 积分/秒。",
    tags: ["1.0积分/秒", "480P-1440P", "9图3音频"],
  },
  {
    id: "video-erase",
    label: "AI 视频去水印 / 去字幕（按实结 · 约0.3-1积分/秒）",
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
    unitPoints: 1.0,
    summary: "AI 自动识别并擦除视频台标、Logo、半透明水印或硬字幕，原片其余画面无损保留，最高支持 4K 源片，按实结仅约 0.3–1.0 积分/秒。",
    tags: ["实结0.3-1.0积分/秒", "去水印去字幕", "最高4K源片"],
  },
  {
    id: "gk-video-3.5",
    label: "xAI Grok Video 3.5（首帧有声物理运镜 · 1.5积分/秒）",
    type: "video" as const,
    audio: true,
    mode: ["singleImage"],
    durationResolutionMap: [
      { duration: [3, 5, 8, 10, 12, 15], resolution: ["480p", "720p"], ratio: ["16:9", "9:16", "1:1", "3:2", "2:3"] },
    ],
    perCall: false,
    unitPoints: 1.5,
    summary: "xAI Grok 新一代首帧/图生有声视频（1–15 秒，480P/720P），物理运镜连贯自然，仅 1.5 积分/秒。",
    tags: ["1.5积分/秒", "首帧驱动", "自带音效"],
  },
  {
    id: "muse-video",
    label: "Muse Video 30s 长镜（720P · 2.2积分/秒）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage"],
    durationResolutionMap: [
      { duration: [4, 5, 8, 10, 15, 20, 30], resolution: ["720p"], ratio: ["16:9", "9:16"] },
    ],
    perCall: false,
    unitPoints: 2.2,
    summary: "海外电影感长镜视频模型（720P，4–30 秒），支持文生与参考图驱动，2.2 积分/秒实惠出片。",
    tags: ["2.2积分/秒", "最长30秒", "电影光影"],
  },
  {
    id: "wan3.0",
    label: "阿里万相 Wan 3.0 全形态（首尾帧/参考生 · 3.0积分/秒起）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", "endFrameOptional", ["imageReference:6"]],
    durationResolutionMap: [
      { duration: [3, 5, 8, 10, 15, 20, 30], resolution: ["480P", "720P", "1080P"], ratio: ["16:9", "9:16", "1:1", "4:3", "3:4"] },
    ],
    perCall: false,
    unitPoints: 3.0,
    summary: "阿里云万相 3.0 文生 / 首尾帧 / 多图参考全形态一体（2–30 秒，480P–1080P 有声直出），中文分镜极佳。",
    tags: ["3.0积分/秒起", "首尾帧/参考生", "最长30秒"],
  },
  {
    id: "jimeng-seedance-2.5-flash",
    label: "即梦 Seedance 2.5 Flash 全能（480P 2.4 / 720P 3.6积分/秒）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", ["imageReference:10", "videoReference:5", "audioReference:5"]],
    durationResolutionMap: [
      { duration: [4, 5, 8, 10, 15, 20, 30], resolution: ["480P", "720P"], ratio: ["16:9", "9:16"] },
    ],
    perCall: false,
    unitPoints: 3.6,
    summary: "即梦 2.5 极速全能按秒新低价（4–30 秒，480P 仅 2.4 积分/秒 · 720P 3.6 积分/秒），支持 10 图 + 5 视频 + 5 音频且参考视频 0 加价。",
    tags: ["480P 2.4 / 720P 3.6", "10图5视5音", "参考视频0加价"],
  },
  {
    id: "pixverse-v6-shouweizhen",
    label: "PixVerse V6（首尾帧动作特效 · 3.7积分/秒）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", "endFrameOptional"],
    durationResolutionMap: [
      { duration: [3, 6, 9, 12, 15], resolution: ["540P", "720P", "1080P"], ratio: ["16:9", "9:16", "1:1", "4:3", "3:4", "21:9"] },
    ],
    perCall: false,
    unitPoints: 3.7,
    summary: "PixVerse V6 文生 / 首帧 / 首尾帧一体（3–15 秒，最高 1080P 有声），擅长大幅度动作与转场特效。",
    tags: ["3.7积分/秒", "首尾帧衔接", "动作特效"],
  },
  {
    id: "viduq4-preview",
    label: "生数 Vidu Q4（漫剧角色高一致 · 最高4K · 4.2积分/秒）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", "endFrameOptional", ["imageReference:7", "audioReference:1"]],
    durationResolutionMap: [
      { duration: [3, 5, 8, 10, 12], resolution: ["540p", "720p", "1080p", "2K", "4K"], ratio: ["16:9", "9:16", "1:1", "4:3", "3:4"] },
    ],
    perCall: false,
    unitPoints: 4.2,
    summary: "生数 Vidu Q4 漫剧与影视视频旗舰（3–12 秒，最高 4K），多参考图跨镜头角色一致性极强。",
    tags: ["4.2积分/秒", "角色高一致", "最高4K"],
  },
  {
    id: "happywan-video",
    label: "万相 HappyWan 45s 超长全能（720P 5.0积分/秒）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", ["imageReference:50", "videoReference:10", "audioReference:10"]],
    durationResolutionMap: [
      { duration: [4, 5, 8, 10, 15, 20, 30, 45], resolution: ["480P", "720P", "1080P"], ratio: ["16:9", "9:16"] },
    ],
    perCall: false,
    unitPoints: 5.0,
    summary: "阿里万相 HappyWan 全分辨率 4–45 秒超长叙事视频（480P 3.6 / 720P 5.0 / 1080P 6.0 积分/秒），支持 50 图 + 10 视 + 10 音全能参考。",
    tags: ["最长45秒", "50图10视10音", "480P-1080P"],
  },
  {
    id: "kling-v4.5-preview",
    label: "快手可灵 Kling V4.5 Preview（最长45s · 480p 约6.8积分/秒）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", "endFrameOptional"],
    durationResolutionMap: [
      { duration: [3, 5, 8, 10, 15, 20, 30, 45], resolution: ["480p", "1080p"], ratio: ["16:9", "9:16", "1:1", "21:9", "4:3", "3:4"] },
    ],
    perCall: false,
    unitPoints: 7.0,
    summary: "快手最新可灵 4.5 旗舰（3–45 秒自带原生声音），支持文生与首尾帧，480p 样片约 6.8 积分/秒可一键转 1080p 正片。",
    tags: ["最长45秒原生音", "480p试镜转1080p", "可灵4.5最新"],
  },
  {
    id: "jimeng-seedance-2.5",
    label: "即梦 Seedance 2.5 全能按秒（30图10视10音 · 7.2积分/秒）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", ["imageReference:30", "videoReference:10", "audioReference:10"]],
    durationResolutionMap: [
      { duration: [5, 8, 10, 15, 20, 30], resolution: ["720P"], ratio: ["16:9", "9:16"] },
    ],
    perCall: false,
    unitPoints: 7.2,
    summary: "字节即梦 Seedance 2.5 全能参考按秒版（5–30 秒，720P 7.2 积分/秒），支持最多 30 图 + 10 视 + 10 音参考。",
    tags: ["7.2积分/秒", "30图10视10音", "5-30秒"],
  },
  {
    id: "jimeng-seedance-2.5-face",
    label: "即梦 Seedance 2.5 真人过脸（按秒不卡脸 · 720P 8.0积分/秒）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", ["imageReference:30", "audioReference:10"]],
    durationResolutionMap: [
      { duration: [5, 8, 10, 15, 20, 30], resolution: ["720P"], ratio: ["16:9", "9:16"] },
    ],
    perCall: false,
    unitPoints: 8.0,
    summary: "即梦 Seedance 2.5 真人不卡脸按秒版（5–30 秒，720P 8.0 积分/秒），支持最多 30 图 + 10 音频参考，真人出镜免卡脸。",
    tags: ["不卡脸按秒", "8.0积分/秒", "30图10音频"],
  },
  {
    id: "kling-v4-flash",
    label: "快手可灵 Kling V4 Flash（视频运镜参考 · 12.4积分/秒）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", ["imageReference:1", "videoReference:1"]],
    durationResolutionMap: [
      { duration: [3, 5, 8, 10, 12, 15], resolution: ["720p"], ratio: ["16:9", "9:16", "1:1", "21:9"] },
    ],
    perCall: false,
    unitPoints: 12.4,
    summary: "快手可灵 4.0 电影级运镜与光影（3–15 秒，720P），支持文生、首帧图生与参考视频运镜融合。",
    tags: ["可灵4.0", "视频运镜参考", "12.4积分/秒"],
  },
  {
    id: "omni_flash-10s",
    label: "Google Omni Flash 10s（有声一口价 · 14积分/次）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", ["imageReference:6"]],
    durationResolutionMap: [
      { duration: [10], resolution: ["720p"], ratio: ["16:9", "9:16"] },
    ],
    perCall: true,
    unitPoints: 14,
    summary: "Google 原生多模态 10 秒有声视频一口价（14 积分/次，折合仅 1.4 积分/秒），支持多参考图。",
    tags: ["一口价14积分", "10秒有声", "Google御三家"],
  },
  {
    id: "jimeng-seedance-2.0-fast",
    label: "即梦 Seedance 2.0 极速特惠（4-15秒一口价 · 20积分/次）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", ["imageReference:9"]],
    durationResolutionMap: [
      { duration: [4, 5, 8, 10, 12, 15], resolution: ["720P"], ratio: ["16:9", "9:16", "1:1", "4:3", "3:4", "21:9"] },
    ],
    perCall: true,
    unitPoints: 20,
    summary: "即梦 Seedance 2.0 极速一口价特惠版（720P，4–15 秒同价 20 积分/次），支持 6 种画幅与 9 图参考。",
    tags: ["一口价20积分", "6种画幅", "9图参考"],
  },
  {
    id: "happywan-20s",
    label: "万相 HappyWan 40s 一口价（参考视频0加价 · 50积分/次）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", ["imageReference:50", "videoReference:10", "audioReference:10"]],
    durationResolutionMap: [
      { duration: [4, 5, 8, 10, 15, 20, 30, 40], resolution: ["720P"], ratio: ["16:9", "9:16"] },
    ],
    perCall: true,
    unitPoints: 50,
    summary: "原 20 秒免费升级至最长 40 秒一口价（50 积分/次，720P，折 ¥0.125/秒），支持 50 图 + 10 视 + 10 音且参考视频 0 加价。",
    tags: ["40s一口价50积分", "50图10视10音", "参考视频0加价"],
  },
  {
    id: "jimeng-seedance-2.5-flash-c",
    label: "即梦 Seedance 2.5 Flash 一口价（4-30秒 · 70积分/次）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", ["imageReference:10", "videoReference:5", "audioReference:5"]],
    durationResolutionMap: [
      { duration: [4, 5, 8, 10, 15, 20, 30], resolution: ["720P"], ratio: ["16:9", "9:16"] },
    ],
    perCall: true,
    unitPoints: 70,
    summary: "即梦 2.5 Flash 720P 超值一口价（4–30 秒统一 70 积分/次），支持 10 图 + 5 视频 + 5 音频参考，20–30 秒长镜头最划算。",
    tags: ["一口价70积分", "最长30秒", "10图5视5音"],
  },
  {
    id: "jimeng-seedance-2.5-pro",
    label: "即梦 Seedance 2.5 满血原生人脸（5-30秒一口价 · 100积分/次）",
    type: "video" as const,
    audio: true,
    mode: ["text", "singleImage", ["imageReference:30", "videoReference:10", "audioReference:10"]],
    durationResolutionMap: [
      { duration: [5, 8, 10, 15, 20, 30], resolution: ["720P"], ratio: ["16:9", "9:16"] },
    ],
    perCall: true,
    unitPoints: 100,
    summary: "即梦 Seedance 2.5 满血原生人脸一口价（720P，5–30 秒 100 积分/次），支持 30 图 + 10 视 + 10 音，30 秒长镜成片旗舰。",
    tags: ["原生人脸", "一口价100积分", "30秒长镜"],
  },
];

// 4 款精选音频与音乐模型（1 积分 = ¥0.10）
export const kabudaAudioModels = [
  {
    id: "suno-v6",
    label: "Suno V6 音乐旗舰（一次出2首 · 约11积分/次）",
    type: "audio" as const,
    unitPoints: 11,
    priceUnit: " 积分/次",
    summary: "Suno 最新 V6 旗舰作曲（V6 / V6 Wild / V6 Mini），输入风格或歌词即可生成完整人声歌曲或纯音乐，一次输出 2 首，仅约 10–11 积分/次。",
    tags: ["一次出2首", "11积分/次", "Suno V6"],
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
    label: "Suno V4.5 音乐经典（最长4分钟 · 约10积分/次）",
    type: "audio" as const,
    unitPoints: 10,
    priceUnit: " 积分/次",
    summary: "Suno 4.5（chirp-v4-5）高稳定编曲模型，最长 4 分钟、支持人声/纯音乐与 256kbps 高音质，仅约 9–10 积分/次。",
    tags: ["最长4分钟", "10积分/次", "高音质可选"],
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
    label: "MiniMax 海螺音乐 2.5+（人声+纯音乐 · 约28积分/次）",
    type: "audio" as const,
    unitPoints: 28,
    priceUnit: " 积分/次",
    summary: "MiniMax 海螺旗舰音乐生成 2.5+，同时支持人声歌曲（14+ 曲式标签）与纯器乐 BGM 模式，专业级混音，约 27–28 积分/次。",
    tags: ["人声+纯音乐", "28积分/次", "MiniMax旗舰"],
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
    label: "MiniMax 海螺语音 2.8 HD（高清配音 · 约1.3积分/百字）",
    type: "audio" as const,
    unitPoints: 1.3,
    priceUnit: " 积分/百字",
    summary: "MiniMax 海螺 2.8 高清语音合成（HD 档位），支持专属克隆音色与语速/语调/情绪/音效精调，按字数实扣（约 1.25–1.3 积分/百字）。",
    tags: ["HD高清配音", "情绪语速可调", "按字数实结"],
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

// 19 款「御三家最新 + 国产顶流」多模态推理模型（含 DeepSeek V4 全系官方 5 折 · 24h 通价 · 1 积分 = ¥0.10）
export const kabudaChatModels = [
  // === Google Gemini 最新家族（4 款 · 视觉一致性裁判首推） ===
  { id: "gem-4-hydrogen", label: "Google Gemini 4 Hydrogen（🏆 视觉一致性质检主力 · 33.9积分/M）", inputPoints: 33.93, outputPoints: 169.65, contextWindow: 1048576, maxOutputTokens: 65536, tier: "高性价比", vision: true, tags: ["一致性质检首推", "Google最新", "1M上下文"], summary: "Google Gemini 4 原生多模态推理主力，多图并排细微差异识别与角色/画风一致性质检表现最佳。" },
  { id: "gem-3.8-flash", label: "Google Gemini 3.8 Flash（⚡ 极速实时秒级看图 · 10.3积分/M）", inputPoints: 10.28, outputPoints: 51.0, contextWindow: 1048576, maxOutputTokens: 32768, tier: "超值轻量", vision: true, tags: ["实时秒检", "1M上下文", "10.3积分/M"], summary: "高速原生多模态 Flash，单次出图实时秒级质检不到 0.05 积分，兼顾速度与视觉细节。" },
  { id: "gem-4-neon", label: "Google Gemini 4 Neon（✨ 深度多模态分镜导演 · 285积分/M）", inputPoints: 285.01, outputPoints: 1425.03, contextWindow: 1048576, maxOutputTokens: 65536, tier: "旗舰主力", vision: true, tags: ["Gemini 4新品", "深度思考", "分镜导演"], summary: "Google Gemini 4 新一代深度多模态思考旗舰，复杂图文/视频分镜理解与创意策划极强。" },
  { id: "gem-4-carbon", label: "Google Gemini 4 Carbon（🔬 终极多模态深度总审 · 380积分/M）", inputPoints: 380.01, outputPoints: 1900.04, contextWindow: 1048576, maxOutputTokens: 65536, tier: "深度推理", vision: true, tags: ["Gemini 4顶配", "终极总审", "跨图一致性"], summary: "Google Gemini 4 最高阶深度推理模型，适合整套系列画集与长片跨场景全局一致性终审。" },

  // === OpenAI GPT 最新家族（4 款） ===
  { id: "gpt-6.3-astra", label: "OpenAI GPT-6.3 Astra（🧠 最新顶配空间逻辑与改图旗舰）", inputPoints: 361.91, outputPoints: 1809.56, contextWindow: 400000, maxOutputTokens: 65536, tier: "深度推理", vision: true, tags: ["OpenAI最新顶配", "空间逻辑", "修复Prompt"], summary: "OpenAI 最新一代 GPT-6.3 Astra 顶配旗舰，解剖结构审校、复杂视觉策划与反向生成精准修复提示词天花板。" },
  { id: "gpt-6.2-astra", label: "OpenAI GPT-6.2 Astra（深度推理与视觉审校旗舰 · 90.5积分/M）", inputPoints: 90.48, outputPoints: 452.39, contextWindow: 400000, maxOutputTokens: 65536, tier: "旗舰主力", vision: true, tags: ["OpenAI旗舰", "深度推理", "多模态"], summary: "GPT-6.2 深度推理旗舰，兼顾严苛视觉审校、剧本架构与高可靠结构化输出。" },
  { id: "gpt-6.2-sol", label: "OpenAI GPT-6.2 Sol（日常最高频多模态主力 · 22.6积分/M）", inputPoints: 22.62, outputPoints: 113.1, contextWindow: 400000, maxOutputTokens: 32768, tier: "高性价比", vision: true, tags: ["OpenAI日常主力", "多模态看图", "JSON严谨"], summary: "OpenAI 日常全能多模态主力，响应快、看图准、画布 Agent 工具调用极稳。" },
  { id: "gpt-5.6-sol", label: "OpenAI GPT-5.6 Sol（高速结构化超值款 · 6.0积分/M）", inputPoints: 6.0, outputPoints: 36.0, contextWindow: 400000, maxOutputTokens: 32768, tier: "超值轻量", vision: true, tags: ["6积分/M超值", "OpenAI轻量", "高速"], summary: "超低成本 OpenAI 高速多模态款，适合高频批量结构化拆解与日常对话。" },

  // === Anthropic Claude 最新 5.5 / 5 家族（5 款） ===
  { id: "claude-sonnet-5", label: "Claude Sonnet 5（✍️ 画布Agent与提示词首选 · 4.5积分/M）", inputPoints: 4.5, outputPoints: 24.0, contextWindow: 400000, maxOutputTokens: 32768, tier: "超值轻量", vision: true, tags: ["4.5积分/M神卡", "Agent首选", "提示词工程"], summary: "全场调用量最高的提示词工程与画布 Agent 神卡，角色设定锚点词固化快准稳。" },
  { id: "claude-opus-5", label: "Claude Opus 5（高性价比美学设定旗舰 · 15积分/M）", inputPoints: 15.0, outputPoints: 54.0, contextWindow: 400000, maxOutputTokens: 32768, tier: "高性价比", vision: true, tags: ["15积分/M特惠", "Opus美学", "世界观设定"], summary: "特惠通道 Claude Opus 5，以轻量级积分成本享受 Opus 级角色设定集与高精度美学提示词。" },
  { id: "claude-opus-5-5", label: "Claude Opus 5.5（👑 Anthropic最新顶配美学与创作旗舰 · 36.2积分/M）", inputPoints: 36.19, outputPoints: 180.96, contextWindow: 400000, maxOutputTokens: 65536, tier: "深度推理", vision: true, tags: ["Claude 5.5最新", "顶级文笔", "长链路Agent"], summary: "Anthropic 最新一代 Claude Opus 5.5 巅峰旗舰，顶级审美设定集、细腻文学与长链路规划首选。" },
  { id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5（Anthropic最新主力工作流旗舰 · 106.5积分/M）", inputPoints: 106.52, outputPoints: 533.41, contextWindow: 400000, maxOutputTokens: 65536, tier: "旗舰主力", vision: true, tags: ["Sonnet 5.5最新", "复杂工作流", "代码与Agent"], summary: "Anthropic 最新 Claude Sonnet 5.5，复杂画布节点编排、工具调用与精准指令执行旗舰。" },
  { id: "claude-haiku-5-5", label: "Claude Haiku 5.5（秒回极速轻量 Agent · 5.3积分/M）", inputPoints: 5.33, outputPoints: 26.67, contextWindow: 262144, maxOutputTokens: 32768, tier: "超值轻量", vision: true, tags: ["Haiku 5.5最新", "毫秒响应", "5.3积分/M"], summary: "最新 Claude 5.5 极速轻量代理模型，低延迟工具调用与文案润色极快。" },

  // === 国产顶流六大旗舰（6 款 · DeepSeek V4 全系官方 5 折 · 24h 通价） ===
  { id: "deepseek-v4.1-flash", label: "DeepSeek V4.1 Flash（官方5折·24h通价 · 10/40积分/M）", inputPoints: 10.0, outputPoints: 40.0, contextWindow: 1000000, maxOutputTokens: 32768, tier: "超值轻量", vision: true, tags: ["官方5折·24h通价", "图文输入", "1M上下文"], summary: "站内常驻福利价：DeepSeek 官方 5 折 · 24h 通价，输入 10 / 输出 40 积分每百万（¥1/¥4，全天享官方闲时价），支持图文理解与 1M 上下文。" },
  { id: "deepseek-v4-pro", label: "DeepSeek V4 Pro（官方5折·24h通价 · 45/135积分/M）", inputPoints: 45.0, outputPoints: 135.0, contextWindow: 262144, maxOutputTokens: 32768, tier: "深度推理", vision: false, tags: ["官方5折·24h通价", "深度推理", "逻辑规划"], summary: "DeepSeek 最新 V4 深度逻辑推理旗舰，官方 5 折 · 24h 通价（输入 45 / 输出 135 积分每百万，¥4.5/¥13.5），复杂工作流拆解与剧本推演首选。" },
  { id: "MiniMax-M4", label: "MiniMax M4（最新四代多模态长文本 · 41.1积分/M）", inputPoints: 41.13, outputPoints: 164.51, contextWindow: 1000000, maxOutputTokens: 32768, tier: "高性价比", vision: true, tags: ["MiniMax最新M4", "自然对白", "1M上下文"], summary: "MiniMax 最新第四代 M4 多模态长文本模型，角色台词自然感与长篇剧情连贯性极佳。" },
  { id: "glm-5.4", label: "智谱 GLM-5.4（工程与 Agent 规划旗舰 · 72.4积分/M）", inputPoints: 72.38, outputPoints: 253.34, contextWindow: 262144, maxOutputTokens: 32768, tier: "代码专精", vision: false, tags: ["GLM最新5.4", "Agent规划", "工具调用"], summary: "智谱最新 GLM-5.4 工程与复杂 Agent 任务编排旗舰。" },
  { id: "coze-2-2-turbo-261215", label: "字节 Coze 2.2 Turbo 全模态（看视频/音频/PDF · 82.3积分/M）", inputPoints: 82.25, outputPoints: 411.26, contextWindow: 1000000, maxOutputTokens: 32768, tier: "旗舰主力", vision: true, tags: ["看视频/音频/PDF", "百万上下文", "全模态"], summary: "字节最新全模态高速推理模型，原生支持图片、视频、音频、PDF 混合理解，具备百万级上下文、深度思考与工具调用能力。" },
  { id: "qwen4-max", label: "阿里千问 Qwen 4 Max（最新满血中文多模态旗舰 · 281.8积分/M）", inputPoints: 281.84, outputPoints: 842.36, contextWindow: 400000, maxOutputTokens: 32768, tier: "旗舰主力", vision: true, tags: ["千问4最新满血", "中文视觉", "商业策划"], summary: "阿里云最新一代千问 4 Max 满血多模态旗舰，中文海报文字审校与本土商业策划顶尖。" },
];

export function buildKabudaModelCatalogList(): ModelData[] {
  const list: ModelData[] = [];
  let idx = 1;

  for (const vid of kabudaVideoModels) {
    list.push({
      id: idx++,
      name: `${vid.id} · ${vid.label.split("（")[0]}`,
      type: "video",
      abilities: [...vid.tags],
      qualities: [vid.perCall ? "按次一口价" : "按秒计费", "有声视频"],
      available: true,
      description: vid.summary,
      currency: "cny",
      priceUnit: vid.perCall ? " 积分/次" : " 积分/秒",
      billing: {
        type: 1,
        fixedPrice: vid.unitPoints,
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
      priceUnit: " 积分/张",
      billing: {
        type: 1,
        fixedPrice: img.unitPoints,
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
        fixedPrice: aud.unitPoints,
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
      priceUnit: " 积分",
      billing: {
        type: 0,
        tokenUnit: 1000000,
        inputPrice: chat.inputPoints,
        outputPrice: chat.outputPoints,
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

  return `// Kabuda AI 官方御三家最新与国产顶流推理模型供应商（19 款精选 · DeepSeek V4 全系官方 5 折 · 24h 通价 · 1 积分 = ¥0.10）
export default {
  id: ${JSON.stringify(options.id)},
  label: "Kabuda AI",
  version: "2.9.0",
  readme: "Kabuda AI 多模态算力网关（严选 OpenAI GPT-6.3/6.2、Anthropic Claude 5.5/5、Google Gemini 4/3.8 御三家最新模型与 DeepSeek V4 全系官方 5 折·24h 通价、Coze 2.2 Turbo 全模态、千问 4 Max、GLM-5.4、MiniMax M4 共 19 款主力推理模型，按积分实时结算）。",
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
    ...kabudaImageModels.map(({ id, label, type, mode, imageRatios, imageSizes }) => ({
      id,
      label,
      type,
      mode,
      imageRatios,
      imageSizes,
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

  return `// Kabuda AI 官方媒体供应商（8 款旗舰生图 + 18 款全明星视频 + 4 款音频音乐 · 1 积分 = ¥0.10）
export default {
  id: ${JSON.stringify(options.id)},
  label: "Kabuda AI",
  version: "2.9.0",
  readme: "Kabuda AI 官方媒体算力网关（8 款旗舰生图 + 18 款全明星视频：即梦 Seedance 2.5 全系、可灵 V4.5 45s、万相 HappyWan 45s & 40s 一口价、AI 视频去水印、海螺 H3 + 4 款音频音乐：Suno V6 / V4.5、MiniMax 海螺音乐 2.5+、MiniMax 海螺语音 2.8 HD，积分实时同步至 ${cleanOrigin}）。",${tokenLine}
  rules: ${rulesLiteral},
  models: ${modelsLiteral},

  async getPrice(request) {
    const imagePts = {
      "tt-image-2.6": 0.65,
      "gpt-image-2.6-flare-特价": 0.9,
      "gpt-image-2.6-sunburst-特价": 0.9,
      "muse-image": 1.0,
      "banana-2.1": 2.2,
      "banana-pro": 2.3,
      "banana-3": 2.7,
      "doubao-seedream-5-5-261028": 3.3,
    };
    const model = String(request?.model || "");
    if (Object.prototype.hasOwnProperty.call(imagePts, model)) {
      const count = Math.max(1, Number(request?.n || 1));
      const total = Number((imagePts[model] * count).toFixed(2));
      return { price: \`预计 \${total} 积分\`, tips: \`单价 \${imagePts[model]} 积分/张 × \${count} 张（1 积分 = ¥0.10）\`, totalAmount: total };
    }
    if (model === "suno-v6") return { price: "预计 10.2 积分", tips: "Suno V6 一次出 2 首，按实结约 10.1–11 积分/次（1 积分 = ¥0.10）", totalAmount: 11 };
    if (model === "suno-v4.5") return { price: "预计 9.4 积分", tips: "Suno V4.5 按实结约 9.3–10 积分/次（1 积分 = ¥0.10）", totalAmount: 10 };
    if (model === "music-2.5+") return { price: "预计 27.5 积分", tips: "MiniMax 海螺音乐 2.5+ 按实结约 27.4–28 积分/次（1 积分 = ¥0.10）", totalAmount: 28 };
    if (model === "speech-2.8") {
      const txtLen = String(request?.text || request?.prompt || "").trim().length;
      const units = Math.max(1, Math.ceil(txtLen / 100));
      const total = Number((units * 1.3).toFixed(2));
      return { price: \`预计 \${total} 积分\`, tips: "HD 语音按实际字数精准多退少补（约 1.25 积分/百字）", totalAmount: total };
    }
    const sec = Math.max(1, Number(request?.duration || 5));
    const res = String(request?.resolution || "720P").toUpperCase();
    if (model === "omni_flash-10s") return { price: "预计 14 积分", tips: "10 秒有声一口价 14 积分/次（1 积分 = ¥0.10）", totalAmount: 14 };
    if (model === "jimeng-seedance-2.0-fast") return { price: "预计 20 积分", tips: "4-15 秒一口价 20 积分/次（1 积分 = ¥0.10）", totalAmount: 20 };
    if (model === "happywan-20s") return { price: "预计 50 积分", tips: "4-40 秒 720P 一口价 50 积分/次，参考视频 0 加价（1 积分 = ¥0.10）", totalAmount: 50 };
    if (model === "jimeng-seedance-2.5-flash-c") return { price: "预计 70 积分", tips: "4-30 秒 720P 一口价 70 积分/次，含 10图5视5音（1 积分 = ¥0.10）", totalAmount: 70 };
    if (model === "jimeng-seedance-2.5-pro") return { price: "预计 100 积分", tips: "5-30 秒满血原生人脸一口价 100 积分/次（1 积分 = ¥0.10）", totalAmount: 100 };
    let rate = 5.0;
    if (model === "minimax-hailuo-h3") rate = 1.0;
    else if (model === "video-erase") rate = 1.0;
    else if (model === "gk-video-3.5") rate = 1.5;
    else if (model === "muse-video") rate = 2.2;
    else if (model === "wan3.0") rate = 3.0;
    else if (model === "pixverse-v6-shouweizhen") rate = 3.7;
    else if (model === "viduq4-preview") rate = 4.2;
    else if (model === "kling-v4-flash") rate = 12.4;
    else if (model === "kling-v4.5-preview") rate = res === "1080P" ? 28.0 : 7.0;
    else if (model === "happywan-video") rate = res === "480P" ? 3.6 : res === "1080P" ? 6.0 : 5.0;
    else if (model === "jimeng-seedance-2.5") rate = 7.2;
    else if (model === "jimeng-seedance-2.5-flash") rate = res === "480P" ? 2.4 : 3.6;
    else if (model === "jimeng-seedance-2.5-face") rate = 8.0;
    const total = Number((rate * sec).toFixed(2));
    return { price: \`预计 \${total} 积分\`, tips: \`\${rate} 积分/秒 × \${sec} 秒（1 积分 = ¥0.10）\`, totalAmount: total };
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
    if (!res.ok || !json?.data) throw new Error(this.tool.errorMessage(json) || "查询 Kabuda AI 积分失败");
    const d = json.data;
    const uq = d.user_quota || {};
    const bal = Number(((uq.total_available ?? d.total_available ?? 0) / 50000).toFixed(2));
    const used = Number(((uq.total_used ?? d.total_used ?? 0) / 50000).toFixed(2));
    return {
      balance: bal,
      unit: "积分",
      keyBalance: d.unlimited_quota ? null : Number((Math.max(d.total_available || 0, 0) / 50000).toFixed(2)),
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
      if (it.b64_json) return { type: "base64", data: it.b64_json, mimeType: "image/png", mediaType: "image" };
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

    const payload = {
      model: request.model,
      prompt: request.prompt,
      seconds: request.duration || 5,
      resolution: request.resolution || undefined,
      aspect_ratio: request.ratio || "16:9",
      audio: request.generateAudio,
      referenceImages: images.length > 0 ? images : undefined,
      referenceVideos: videos.length > 0 ? videos : undefined,
      referenceAudios: audios.length > 0 ? audios : undefined,
      seed: request.seed !== undefined ? request.seed : undefined,
      erase_mode: request.other?.erase_mode || undefined,
      mode: request.firstFrame || request.lastFrame ? "shouweizhen" : images.length > 0 ? "cankaosheng" : undefined,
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
    const json = await res.json();
    const taskId = json?.id || json?.task_id || json?.data?.id || json?.data?.task_id;
    if (!res.ok || !taskId) {
      throw new Error(this.tool.errorMessage(json) || \`视频任务提交失败 (HTTP \${res.status})\`);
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
    const json = await res.json();
    const taskId = json?.id || json?.task_id || json?.data?.id || json?.data?.task_id;
    if (!res.ok || !taskId) {
      throw new Error(this.tool.errorMessage(json) || \`音频任务提交失败 (HTTP \${res.status})\`);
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

    for (let i = 0; i < 360; i++) {
      if (this.signal?.aborted) throw new Error("任务已取消");
      const res = await this.tool.fetch(\`\${base}/v1/videos/\${encodeURIComponent(taskId)}\`, {
        headers: { Authorization: \`Bearer \${key}\` },
        signal: this.signal,
      });
      const json = await res.json();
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
          new Error(json?.error?.message || this.tool.errorMessage(json) || "任务生成失败（已自动退还积分）"),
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
