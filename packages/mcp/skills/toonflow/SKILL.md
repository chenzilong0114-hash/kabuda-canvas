---
name: toonflow
description: 通过 Kabuda Canvas（原 Toonflow）MCP 操作工作区、实时画布、节点、文档和媒体生成，以及管理插件、技能和 57 款全明星模型（含透明底 PNG / SVG / GIF、Seedance 2.6 双策略、Muse 60s 视频参考与云端热更新）。当用户希望控制正在运行的 Kabuda Canvas 或修改其中的内容与配置时使用。
---

# Kabuda Canvas MCP 操作指南与内置规则

通过已连接的 Kabuda Canvas MCP（服务名 `kabuda-canvas` 或 `toonflow`）执行操作。外部 Agent 默认直接调用工具；用户需要委托内置 Agent 时再调用 `runAgent`。

## 核心内置规则（免断连 · 透明底/SVG · 57 模型人民币选型）

### 1. MCP 自愈与免刷新
- 本服务采用 **无状态 Streamable HTTP**（默认 `http://127.0.0.1:10588/mcp`）与 **待机自愈 Stdio 桥接**，新开对话、切换会话或重启 Kabuda Canvas 均**无需手动刷新 MCP**。
- 先调用 `getAppState` 获取活跃连接、当前工作区 `directory` 和已加载画布 `canvasIds`；业务工具格式为 `{ target?: { connectionId?, directory?, canvasId? }, args?: {...} }`（无参时 `args` 可省略或传 `{}`）。
- 当首页 `directory: null` 时，先调用 `openProject` 打开已有项目或在 `target.directory` 显式传入绝对路径，再操作画布与节点工具。
- 若画布尚未启动，提示用户打开 Kabuda Canvas 后直接重试，无需重装或刷新 MCP。

### 2. 透明底 PNG / SVG 矢量 / GIF 动图参数规则
- **原生透明背景（`background: "transparent"`）**：支持 **`banana-3`**、**`tt-image-2.6`**、**`gpt-image-2.6-sunburst-特价`**、**`gpt-image-2.6-flare-特价`**；调用 `node:setConfig` 时放入 `other: { background: "transparent", output_format: "png" }`。
- **透明底禁配 JPEG**：使用 `background: "transparent"` 时必须使用 `output_format: "png"` 或 `"webp"`（若误传 `jpeg`，画布与网关会自动纠正为 `png`）。
- **SVG 矢量与 GIF 动图（同价 ¥0.065/张）**：**`tt-image-2.6`** 支持 `other.output_format = "svg"`（矢量图）、`"gif"`（动图）、`"png"`、`"webp"`、`"jpeg"`。
- **高级生图参数**：`banana-3` / `banana-2.1` 支持 `other.thinkingLevel`（`"minimal"` / `"medium"` / `"high"`）与 `other.web_search: true`。

### 3. 57 款模型人民币（¥）选型与避坑
- **视频推荐（26 款 · 支持云端热更新 · 失败 100% 自动全额退费）**：
  - **即梦 2.6 旗舰（按条 / 按秒）**：**`jimeng-seedance-2.6-pro`**（4–30s 一口价 **720P ¥9 / 1080P ¥12**，30图+10视+10音，参考视频 0 加价）；**`jimeng-seedance-2.6`**（5–30s 按秒 **¥0.80/秒**，30图+10音，不支持参考视频）；官方 4K/编辑/延长选 **`seedance-2.6-guanfang-anmiao`** / **`seedance-2.6-guanfang`**；
  - **即梦 2.6 Flash（按条 / 按秒 · 分辨率自动路由）**：**`jimeng-seedance-2.6-flash`**（4–30s 一口价：**480P ¥3/条**含 10图+5音+**5视频**，**720P ¥6.6/条**含 10图+5音）；**`jimeng-seedance-2.6-flash-s`**（4–30s 按秒：**480P ¥0.20/秒**含 10图+5音+**5视频**，**720P ¥0.30/秒**含 10图+5音）；
  - **超长镜与高性价比视频**：**`muse-video`**（5–60s，6画幅，**30图+10视+10音**，仅 **¥0.12/秒**）、**`muse-video-v2`**（5–60s，20图+5视+5音，**¥0.12/秒**）、**`happywan-video`**（4–45s，50图+10视+10音，480P ¥0.40 / 720P ¥0.60 / 1080P ¥1.20 每秒，带参考视频等额加价）、**`happywan-new`**（4–45s，50图+10音，480P ¥0.30 / 720P ¥0.50 / 1080P ¥0.90 每秒）、**`minimax-hailuo-h3`**（3–15s，12档 480P–2K，**¥0.10–0.16/秒**）、**`kling-v4.5-preview`**（45s 原生音，480p 试镜约 ¥0.68/秒）；
  - AI 去水印 / 去硬字幕：**`video-erase`**（低至 ¥0.03–0.10/秒）。
  - 视频提示词中引用多素材时支持 `{{ref 1}}` / `{{ref 2}}`（画布自动转译为 `@图片1`/`@视频1`/`@音频1`）或直接手写 `@视频1` / `@图片1` / `@音频1`。
- **图片推荐**：4K 极致省钱精修 **`gpt-image-2.6-sunburst-特价` / `gpt-image-2.6-flare-特价`**（¥0.09/张 4K 同价）；8K 14 图锁脸 **`banana-3`**（¥0.27/张）；透明底/文字排版/SVG/GIF **`tt-image-2.6`**（¥0.065/张）；2K 中文海报 **`doubao-seedream-5-5-261028`**（¥0.33/张）。
- **音频与对话**：配音 **`speech-2.8`**（¥0.13/百字 HD）、音乐 **`suno-v6`**（¥1.1 出 2 首）；常驻福利对话 **`deepseek-v4.1-flash`**（¥1/¥4 每百万 tokens，官方 5 折·24h 通价）。
- **报价与安全铁律**：向用户报价一律用**人民币（¥）**（不用令人困惑的「积分」），严禁打印、回显或提交任何 API Key / MCP Token 凭据。

### 4. 视频复刻 / 深度动作捕捉选型
- **先选做法**：对原片调用 `node:checkMotion`（本地约 1 秒，免费）看时长和切换次数，再按下面选，并把做法和预估价格告诉用户：
  1. **换人换物**（30 秒内、切换少，场景不换）：视频节点 `node:createSwap`，例如 `{"replacements":[{"kind":"product","what":"手里的咖啡","imageNodeId":"…"}]}`。原片直接当参考视频，自动连线并写好提示词，不生成。人物图用三视图最稳。成片沿用原片场景和构图，商用前提醒用户确认原片授权。
  2. **拉帧复刻**（跳剪密集的卡点片，或要整条换场景）：逐帧拉片节点 `node:analyze` → `node:buildRemake`（`motion: "all"` 全部真动，`"saving"` 短镜头只出图；几套穿搭就按镜头分几次搭）→ 用户把图放进返回的 `slots` → `node:generateRemake` 先 `stage: "image"` 再 `"video"`，第一次调用只返回数量和预估价，用户同意后带 `confirmed: true` → `node:composeRemake`。
  3. **套结构**（口播、种草、讲痛点，学卖货顺序）：先按原片镜头写新脚本，作为 `script` 传给 `node:buildRemake`；只写用户提供的卖点，不编功效、数据和评价。
  4. **深度动捕**（多人、群舞、复杂动作，人和景都换）：按下面步骤做。
- **本地免费动作引导**：视频节点工具菜单「动作捕捉（视频复刻）」或节点函数 `node:runMotionCapture`，按顺序做：
  1. 原片有镜头切换或超过 10 秒：`tool: "motionSegments"` 切成 3–8 秒片段，之后每段单独动捕、单独生成，最后剪辑拼接。
  2. `tool: "motionDepth"`，`subject` 默认 `"guide"`（人物 + 与人物相接的产品 + 简化场景，带货、换背景用它）；`"scene"` 保留原片完整布景；`"person"` 背景纯黑，成片容易像抠图，非必要不用。可选 `smoothing: "low"|"medium"|"high"`。也可用 `"motionLineArt"` / `"motionSilhouette"`。后台运行，用 `node:getMotionCaptureStatus` 轮询；模型未安装时会为用户弹出安装窗口，装好后重试。
  3. 把引导视频、人物图、产品图、空场景图连到支持参考视频的 Seedance 视频生成节点。节点会自动体检并写明每份素材“只采用什么、不采用什么”，用 `node:getConfig` 的 `motionReference` 查看问题和分工，分工不对用 `node:setMotionRoles` 改。
  4. 提示词只写外观、材质、光线，**不要再描述动作**，也不要写“灰色”“深度图”。
  5. `node:generateVideo` 体检不通过会直接报错且不产生费用；先按提示修改，用户知情并坚持时才传 `ignoreMotionCheck: true`。先生成一段确认效果，再做其余片段。
- 深度引导会带着原片的服装轮廓：原片穿短裤而目标穿长裙时容易走样，优先选轮廓接近的穿搭。纯灰度会丢失微表情与手部细节，真人特写优先用云端动捕模型。
- **云端动捕**：
  - **`kling-motion-control-v3`**：1 张角色图 + 1 段 3–30s 连续动作视频，让图中人物 1:1 复刻动作与微表情；`motion_quality` `std`/`pro`，`character_orientation` `video`（≤30s）/`image`（≤10s），`keep_original_sound` `yes`/`no`；约 **¥0.89/秒起**按实结。
  - **`wan2.2-animate-mix`**：1 张人物图 + 1 段单人连续镜头视频，原场景/灯光/运镜不变只换人；`motion_quality` `wan-std`/`wan-pro`；约 **¥0.42/秒起**按实结。
  - 参考视频必须单人、单镜头连续、≥3 秒有效运动，否则先用画布剪辑工具裁好。
- **选型参考**（先报价，由用户决定模型）：保留原场景只换主角 → `createSwap` + `wan2.2-animate-mix`；同时换产品或多样东西 → `createSwap` + 支持多图和参考视频的模型；借动作+微表情换新场景/新角色 → `kling-motion-control-v3`；跳剪密集的卡点片 → 拉帧复刻；大改画风/多商品多参考 → 本地 `motionDepth`（`guide`） + `seedance-2.6-guanfang`(`-anmiao`)。

---

## 定位目标

1. 调用 `getAppState`，读取当前连接、工作区目录和面板状态。
2. 使用客户端提供的工具列表读取真实参数；已安装插件和节点能力可能变化，不假定固定类型或模型名称。
3. 业务工具参数分为 `target` 和 `args`：

   ```json
   {
     "target": {
       "connectionId": "从 getAppState 取得的连接 ID",
       "directory": "工作区绝对路径",
       "canvasId": "目标画布 ID，例如画布1.json"
     },
     "args": {}
   }
   ```

   `args` 按该工具的 schema 填写（无参时可传 `{}` 或省略）。`getAppState` 本身使用 `{}`。`target` 及其字段可选；连接 ID 定位界面，目录约束工作区。画布工具的 `target.canvasId` 指定实际操作的画布，可以是后台画布；支持该字段的工具也可使用 `args.canvasId`，同时填写时必须一致。省略目标时使用调用开始时的当前画布，修改前建议明确指定目标。
4. 用户需要打开其他项目时使用 `openProject`，完成后重新获取状态；不要复用旧项目的节点 ID。多个连接且目标不明确时，先依据目录定位，再向用户确认歧义。
5. 没有前端连接时，市场搜索可直接调用。服务端工作区工具需指定 `target.directory`。Vue Flow 和节点函数需要打开的 Kabuda Canvas 界面。

## 操作画布和节点

- 用 `getCanvas` 的 `include: ["canvases"]` 分页发现画布 ID；`getAppState` 中的 `canvasIds` 列出页面已加载的画布，包含后台画布。读取、编辑节点和调用节点函数时，指定目标 `canvasId` 即可在后台操作，无需先调用 `switchCanvas`。
- `getCanvas` 默认只返回画布概览，添加节点前用 `include: ["nodeTypes"]` 查询 `availableNodeTypes`。用 `findCanvasNodes` 定位目标；已知 ID 时直接用 `getCanvasNodes` 读取所需字段，以 `getCanvasEdges` 查询局部连接，以 `getNodeTools` 查询函数及完整 schema。`addNode` 的类型必须来自当前列表；新增后使用返回的实际节点 ID 查询函数。
- 五个画布读取工具受条数和 64 KiB 体积限制，保持原参数用 `nextCursor` 续读；节点/连线每页最多扫描 2000 项，空结果但 `hasMore: true` 仍需继续，游标失效则重新查询。
- `getCanvasNodes` 的业务 `args` 默认只读 `label/type/position`；端口、正文和输出须显式选择 `fields: ["ports", "data", "outputs"]`，选择 `data` 时可用 `dataKeys` 缩小范围。详情和函数查询的 `nodeIds` 每批最多 20 个且不允许重复。
- 使用 `addCanvas`、`switchCanvas`、`addNode`、`connectNodes` 等实时工具。不要直接写入画布 JSON，否则会绕开节点校验、历史记录、素材清理和界面状态。
- 提示词、模型和生成参数通过 `nodeTools` 调用节点注册的函数。先发现函数名和参数，再调用；不要猜测 `node:setPrompt` 或配置结构存在于所有节点。
- 连接前用 `getCanvasNodes` 的 `fields: ["ports"]` 确认真实的 `sourceHandle`、`targetHandle` 和兼容的数据类型。图片或视频引用由连线提供；提示词中的引用标记应与节点实际引用顺序一致。
- 批量操作优先使用支持数组的工具。只在用户需要整理整体布局时使用 `arrangeCanvas`，局部调整使用 `moveNodes`，查看内容使用 `fitCanvas`。

## 生成媒体

- 用节点工具 schema 核对参数名，用 `node:getConfig` 读取可用模型与规格（含 `rules` 声明的透明底/格式/思考等级等扩展参数）。视频节点返回的 `ratios` 只适用于当前模型、时长和分辨率。
- 按用户请求配置提示词、引用和 `other` 扩展参数，再触发生成。返回“已开始”只代表任务已启动，不能宣布图片或视频已生成。
- 使用节点提供的 `node:getGenerationStatus` 确认完成、输出路径或错误；需要停止时调用 `node:cancelGeneration`。
- 失败时先读取错误并修正原因。网络超时不能证明任务未提交；重试前先确认当前状态，避免重复生成。

## 文件与文档

- 文件工具的路径相对于绑定的工作区；以工具返回的规范化目录为准。
- `workspaceFiles` 支持 `list`、`mkdir`、`rename`、`remove`、`readBinary`、`writeBinary`（单文件不超过 20 MiB；默认 `exclusive: true`）。
- 打开的画布和文档会拒绝原始文件修改。文档使用 `getDocument` 读取当前 `text`，再以 `writeDocument` 提交新文本和 `expectedText: 原文`。
- 完成后汇报实际修改和输出位置，区分“已保存”“已开始生成”和“已完成生成”。

## 管理应用与委托 Agent

- 插件、全局技能、媒体供应商、素材库和对话历史通过 `listAppOperations` + `appOperation` 按需发现和执行。
- 密钥等字段返回 `[REDACTED]` 时只是脱敏占位符，切勿将含占位符的对象整体写回。
- 只有用户需要委托 Kabuda Canvas 内置 Agent 时使用 `runAgent`。
