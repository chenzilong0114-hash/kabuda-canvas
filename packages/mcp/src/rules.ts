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

### 3. 52 款全明星模型人民币（¥）选型与避坑规则
- **视频模型推荐（失败 100% 自动全额退费）**：
  - **Seedance 2.6 原视频参考 / 局部编辑 / 4K**：
    * 性价比 2.6 全能参考：**\`seedance-2.6-guanfang-anmiao\`**（4–30s，720P/1080P/4K，30图+10视+10音；720P 无视频约 ¥0.79–0.96/秒、带参考视频约 **¥1.91/秒**按实结）；
    * 2.6 满血官方编辑旗舰：**\`seedance-2.6-guanfang\`**（免人像认证，支持 \`_quan_neng_mode: "edit"/"extend"\` 视频局部重绘/延长与联网搜索，720P 无视频约 ¥2.40/秒、带视频约 **¥3.31/秒**按实结）；
  - 一口价高性价比长镜：**\`jimeng-seedance-2.5-pro\`**（5–30s 原生人脸一口价 **¥10/条**，30图+10视+10音 0 加价）、**\`jimeng-seedance-2.6-flash\`**（4–30s 一口价 **¥6/条**，10图+5音，不支持参考视频）；
  - 短镜按秒精修：**\`jimeng-seedance-2.6\`**（¥0.80/秒，30图+10音，不支持参考视频）、**\`minimax-hailuo-h3\`**（¥0.10/秒，10s 仅 ¥1）、**\`kling-v4.5-preview\`**（45s 原生音，480p 试镜约 ¥0.68/秒）；
  - AI 去水印 / 去硬字幕：**\`video-erase\`**（按实结低至 ¥0.03–0.10/秒）。
  - 多素材视频提示词支持写 \`{{ref 1}}\` / \`{{ref 2}}\`（画布会自动转译为 \`@图片1\` / \`@视频1\` / \`@音频1\`）或直接手写 \`@视频1\` / \`@图片1\` / \`@音频1\`。
- **图片模型推荐**：
  - 4K 极致省钱改图/批量出图：**\`gpt-image-2.6-sunburst-特价\` / \`gpt-image-2.6-flare-特价\`**（1K/2K/4K 同价 **¥0.09/张**，支持透明底）；
  - 8K 旗舰与多角色锁脸：**\`banana-3\`**（**¥0.27/张**，14 图参考，支持透明底/思考等级/联网）；
  - 透明底立绘 / 文字排版 / SVG / GIF：**\`tt-image-2.6\`**（全场最低 **¥0.065/张**，16 图参考）；
  - 2K 中文海报：**\`doubao-seedream-5-5-261028\`**（**¥0.33/张**）。
- **音频与对话模型**：配音 **\`speech-2.8\`**（¥0.13/百字 HD），音乐 **\`suno-v6\`**（¥1.1 出 2 首）；常驻福利对话 **\`deepseek-v4.1-flash\`**（¥1/¥4 每百万 tokens，官方 5 折·24h 通价）。
- **报价与安全铁律**：向用户报价一律使用**人民币（¥）**（不要使用令人困惑的「积分」单位），说明视频生成失败会自动全额退费；严禁打印、回显或写入任何 \`sk-...\` API Key 或 MCP Bearer Token。`;

export function buildMcpInstructions(hasResources = true): string {
  return [
    "先调用 getAppState 获取连接和工作区；从 tools/list 读取当前工具参数。业务工具使用 {target?: {connectionId?, directory?, canvasId?}, args?: {...}}。画布与节点必须使用实时工具，禁止直接修改画布 JSON。",
    hasResources ? "通过 resources/list 发现全局技能和附属资料，再以返回的 URI 调用 resources/read 读取最新内容。" : "",
    "",
    KABUDA_AGENT_RULES,
  ].filter((line, index, arr) => line !== "" || (index > 0 && arr[index - 1] !== "")).join("\n");
}
