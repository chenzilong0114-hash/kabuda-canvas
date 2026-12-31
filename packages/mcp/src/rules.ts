// Built-in Kabuda Canvas MCP & CLI operating rules (shared across MCP server, stdio CLI, and built-in Agent)

export const KABUDA_AGENT_RULES = `## Kabuda Canvas 内置操作与选型规则

### 1. MCP 免断连与自愈规则
- 本服务采用 **无状态 Streamable HTTP**（默认 \`http://127.0.0.1:10588/mcp\`）与 **待机自愈 Stdio 桥接**，新开对话、切换会话或重启 Kabuda Canvas 均**无需手动刷新 MCP**。
- 操作前先调用 \`getAppState\` 获取活跃连接、当前工作区 \`directory\` 和已加载画布 \`canvasIds\`；业务工具参数格式为 \`{ target?: { connectionId?, directory?, canvasId? }, args?: {...} }\`（无参时 \`args\` 可省略或传 \`{}\`）。
- 若页面停在首页（\`directory: null\`），先调用 \`openProject\` 打开目标项目，或显式传入 \`target.directory\`（绝对路径）后再操作画布或节点工具；禁止直接读写画布 JSON 文件绕过节点工具。
- 若遇到画布刚重启或暂未打开，提示用户打开 Kabuda Canvas 后直接重试即可，不要要求用户重新配置或手动刷新 MCP。

### 2. 透明底 PNG / SVG 矢量 / GIF 动图参数规则
- **原生透明背景（\`background: "transparent"\`）**：支持 **\`banana-3\`**、**\`tt-image-2.6\`**、**\`gpt-image-2.6-sunburst-特价\`**、**\`gpt-image-2.6-flare-特价\`**；在节点 \`node:setConfig\` 的 \`other\` 字段或直接 API 请求中传 \`background: "transparent"\`。
- **透明底禁配 JPEG**：启用 \`background: "transparent"\` 时必须使用 \`output_format: "png"\` 或 \`"webp"\`（画布与网关会自动将冲突的 \`jpeg\` 纠正为 \`png\`）。
- **SVG 矢量与 GIF 动图（同价 ¥0.065/张）**：**\`tt-image-2.6\`** 支持 \`output_format: "svg"\`（矢量图）、\`"gif"\`（动图）及 \`png\`/\`webp\`/\`jpeg\`，且各格式统一仅 ¥0.065/张。
- **高级生图参数**：\`banana-3\` 与 \`banana-2.1\` 支持 \`thinkingLevel\`（\`"minimal"\` / \`"medium"\` / \`"high"\`）和 \`web_search: true\`（联网参考）。

### 3. 57 款全明星模型人民币（¥）选型与避坑规则
- **视频模型推荐（26 款 · 支持云端热更新 · 失败 100% 自动全额退费）**：
  - **即梦 Seedance 2.6 旗舰（按条 / 按秒双策略）**：
    * 按条一口价（含参考视频）：**\`jimeng-seedance-2.6-pro\`**（4–30s，**720P ¥9/条 · 1080P ¥12/条**，30图+10视+10音，参考视频 0 加价）；
    * 按秒（图音）：**\`jimeng-seedance-2.6\`**（5–30s，720P **¥0.80/秒**，30图+10音，不支持参考视频）；
    * 官方 4K / 局部编辑 / 延长：**\`seedance-2.6-guanfang-anmiao\`**（4–30s，720P/1080P/4K，30图+10视+10音，带视频约 ¥1.91/秒按实结）与 **\`seedance-2.6-guanfang\`**（免人像认证，支持 \`_quan_neng_mode: "edit"/"extend"\` 与联网搜索）；
  - **即梦 Seedance 2.6 Flash（按条 / 按秒双策略 · 按分辨率自动切换通道）**：
    * 按条一口价：**\`jimeng-seedance-2.6-flash\`**（4–30s，**480P ¥3/条**支持 10图+5音+**5视频**；**720P ¥6.6/条**仅支持 10图+5音）；
    * 按秒：**\`jimeng-seedance-2.6-flash-s\`**（4–30s，**480P ¥0.20/秒**支持 10图+5音+**5视频**；**720P ¥0.30/秒**仅支持 10图+5音）；
  - **超长镜 / 高性价比全能（星河通道）**：
    * **\`muse-video\`**（5–60s，720P 6画幅，**30图+10视+10音**，仅 **¥0.12/秒**）与 **\`muse-video-v2\`**（5–60s，20图+5视+5音，**¥0.12/秒**）；
    * **\`happywan-video\`**（万相 Prime 4–45s，480P ¥0.40 / 720P ¥0.60 / 1080P ¥1.20 每秒，50图+10视+10音，带参考视频按参考时长等额加价）与 **\`happywan-new\`**（万相轻量 4–45s，480P ¥0.30 / 720P ¥0.50 / 1080P ¥0.90 每秒，50图+10音）；
    * **\`minimax-hailuo-h3\`**（3–15s，12档 480P–2K，**¥0.10–0.16/秒**，9图+3音，支持固定 Seed）；
    * 一口价 2.5 主力：**\`jimeng-seedance-2.5-pro\`**（5–30s 原生人脸一口价 **¥10/条**，30图+10视+10音）、**\`jimeng-seedance-2.5-flash-c\`**（4–30s 一口价 **¥8/条**，30图+10视+10音）、**\`kling-v4.5-preview\`**（45s 原生音，480p 试镜约 ¥0.68/秒）；
  - AI 去水印 / 去硬字幕：**\`video-erase\`**（按实结低至 ¥0.03–0.10/秒）。
  - 多素材视频提示词支持写 \`{{ref 1}}\` / \`{{ref 2}}\`（画布会自动转译为 \`@图片1\` / \`@视频1\` / \`@音频1\`）或直接手写 \`@视频1\` / \`@图片1\` / \`@音频1\`。
- **图片模型推荐**：
  - 4K 极致省钱改图/批量出图：**\`gpt-image-2.6-sunburst-特价\` / \`gpt-image-2.6-flare-特价\`**（1K/2K/4K 同价 **¥0.09/张**，支持透明底）；
  - 8K 旗舰与多角色锁脸：**\`banana-3\`**（**¥0.27/张**，14 图参考，支持透明底/思考等级/联网）；
  - 透明底立绘 / 文字排版 / SVG / GIF：**\`tt-image-2.6\`**（全场最低 **¥0.065/张**，16 图参考）；
  - 2K 中文海报：**\`doubao-seedream-5-5-261028\`**（**¥0.33/张**）。
- **音频与对话模型**：配音 **\`speech-2.8\`**（¥0.13/百字 HD），音乐 **\`suno-v6\`**（¥1.1 出 2 首）；常驻福利对话 **\`deepseek-v4.1-flash\`**（¥1/¥4 每百万 tokens，官方 5 折·24h 通价）。
- **报价与安全铁律**：向用户报价一律使用**人民币（¥）**（不要使用令人困惑的「积分」单位），说明视频生成失败会自动全额退费；严禁打印、回显或写入任何 \`sk-...\` API Key 或 MCP Bearer Token。

### 4. 视频复刻 / 深度动作捕捉选型
- **先选做法**：对原片调用 \`node:checkMotion\`（本地约 1 秒，免费）看时长和切换次数，再按下面选，并把做法和预估价格告诉用户：
  1. **换人换物**（30 秒内、切换少，场景不换）：视频节点 \`node:createSwap\`，例如 \`{"replacements":[{"kind":"product","what":"手里的咖啡","imageNodeId":"…"}]}\`。原片直接当参考视频，自动连线并写好提示词，不生成。人物图用三视图最稳。成片沿用原片场景和构图，商用前提醒用户确认原片授权。
  2. **拉帧复刻**（跳剪密集的卡点片，或要整条换场景）：逐帧拉片节点 \`node:analyze\` → \`node:buildRemake\`（\`motion: "all"\` 全部真动，\`"saving"\` 短镜头只出图；几套穿搭就按镜头分几次搭）→ 用户把图放进返回的 \`slots\` → \`node:generateRemake\` 先 \`stage: "image"\` 再 \`"video"\`，第一次调用只返回数量和预估价，用户同意后带 \`confirmed: true\` → \`node:composeRemake\`。
  3. **套结构**（口播、种草、讲痛点，学卖货顺序）：先按原片镜头写新脚本，作为 \`script\` 传给 \`node:buildRemake\`；只写用户提供的卖点，不编功效、数据和评价。
  4. **深度动捕**（多人、群舞、复杂动作，人和景都换）：按下面步骤做。
- **本地免费动作引导**：视频节点工具菜单「动作捕捉（视频复刻）」或节点函数 \`node:runMotionCapture\`，按顺序做：
  1. 原片有镜头切换或超过 10 秒：\`tool: "motionSegments"\` 切成 3–8 秒片段，之后每段单独动捕、单独生成，最后剪辑拼接。
  2. \`tool: "motionDepth"\`，\`subject\` 默认 \`"guide"\`（人物 + 与人物相接的产品 + 简化场景，带货、换背景用它）；\`"scene"\` 保留原片完整布景；\`"person"\` 背景纯黑，成片容易像抠图，非必要不用。可选 \`smoothing: "low"|"medium"|"high"\`。也可用 \`"motionLineArt"\` / \`"motionSilhouette"\`。后台运行，用 \`node:getMotionCaptureStatus\` 轮询；模型未安装时会为用户弹出安装窗口，装好后重试。
  3. 把引导视频、人物图、产品图、空场景图连到支持参考视频的 Seedance 视频生成节点。节点会自动体检并写明每份素材“只采用什么、不采用什么”，用 \`node:getConfig\` 的 \`motionReference\` 查看问题和分工，分工不对用 \`node:setMotionRoles\` 改。
  4. 提示词只写外观、材质、光线，**不要再描述动作**，也不要写“灰色”“深度图”。
  5. \`node:generateVideo\` 体检不通过会直接报错且不产生费用；先按提示修改，用户知情并坚持时才传 \`ignoreMotionCheck: true\`。先生成一段确认效果，再做其余片段。
- 深度引导会带着原片的服装轮廓：原片穿短裤而目标穿长裙时容易走样，优先选轮廓接近的穿搭。纯灰度会丢失微表情与手部细节，真人特写优先用云端动捕模型。
- **云端动捕**：
  - **\`kling-motion-control-v3\`**：1 张角色图 + 1 段 3–30s 连续动作视频，让图中人物 1:1 复刻动作与微表情；\`motion_quality\` \`std\`/\`pro\`，\`character_orientation\` \`video\`（≤30s）/\`image\`（≤10s），\`keep_original_sound\` \`yes\`/\`no\`；约 **¥0.89/秒起**按实结。
  - **\`wan2.2-animate-mix\`**：1 张人物图 + 1 段单人连续镜头视频，原场景/灯光/运镜不变只换人；\`motion_quality\` \`wan-std\`/\`wan-pro\`；约 **¥0.42/秒起**按实结。
  - 参考视频必须单人、单镜头连续、≥3 秒有效运动，否则先用画布剪辑工具裁好。
- **选型参考**（先报价，由用户决定模型）：保留原场景只换主角 → \`createSwap\` + \`wan2.2-animate-mix\`；同时换产品或多样东西 → \`createSwap\` + 支持多图和参考视频的模型；借动作+微表情换新场景/新角色 → \`kling-motion-control-v3\`；跳剪密集的卡点片 → 拉帧复刻；大改画风/多商品多参考 → 本地 \`motionDepth\`（\`guide\`） + \`seedance-2.6-guanfang\`(\`-anmiao\`)。`;

export function buildMcpInstructions(hasResources = true): string {
  return [
    "先调用 getAppState 获取连接和工作区；从 tools/list 读取当前工具参数。业务工具使用 {target?: {connectionId?, directory?, canvasId?}, args?: {...}}。画布与节点必须使用实时工具，禁止直接修改画布 JSON。",
    hasResources ? "通过 resources/list 发现全局技能和附属资料，再以返回的 URI 调用 resources/read 读取最新内容。" : "",
    "",
    KABUDA_AGENT_RULES,
  ].filter((line, index, arr) => line !== "" || (index > 0 && arr[index - 1] !== "")).join("\n");
}
