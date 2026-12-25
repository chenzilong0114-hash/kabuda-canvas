# Kabuda Canvas · macOS AI Agent 自动搭建指引

本手册面向 **AI Coding Agent**（Antigravity / Claude Code / Cursor / Codex / Trae 等），用于在 **macOS（Apple Silicon M1–M4 或 Intel x64）** 上零报错完成 **Kabuda Canvas（卡布达画布）** 的安装、密钥绑定、启动与验收。

> **安全红线**：用户的 `sk-...` API Key 与本机 MCP Bearer Token 仅可写入本机配置文件（`kabuda.config.json` / `.env` / AI 客户端 MCP 配置），**严禁**在终端日志、回复消息或任何 Git 提交中明文回显完整密钥。

> **内置运行规则**：搭建完成后请同时阅读根目录 `AGENTS.md` 与 `packages/mcp/skills/toonflow/SKILL.md`（也可运行 `bun packages/mcp/src/stdio.ts --rules` 查看），遵循 Kabuda AI 52 款模型人民币 `¥` 选型、Seedance 2.6 局部编辑与透明底 PNG / SVG / GIF 规则。

---

## 1. 环境准备

1. 检查 Bun 是否已安装：
   ```bash
   bun --version
   ```
2. 若未安装或版本低于 `1.4.0`，安装 Bun：
   ```bash
   curl -fsSL https://bun.sh/install | bash
   export PATH="$HOME/.bun/bin:$PATH"
   bun --version
   ```

---

## 2. 获取源码（优先 GitHub，国内直连镜像兜底）

```bash
git clone --depth 1 https://github.com/chenzilong0114-hash/kabuda-canvas.git ~/kabuda-canvas
```

若国内网络访问 GitHub 超时或缓慢，自动改用国内直连镜像：

```bash
curl -fSL "https://czl88api.top/downloads/kabuda-canvas-source.tar.gz" -o /tmp/kabuda-canvas-source.tar.gz \
  && mkdir -p ~/kabuda-canvas \
  && tar -xzf /tmp/kabuda-canvas-source.tar.gz -C ~/kabuda-canvas --strip-components=1 \
  && rm -f /tmp/kabuda-canvas-source.tar.gz
```

---

## 3. 写入零配置网关文件（自动绑定用户密钥）

进入项目根目录（默认 `~/kabuda-canvas`），写入 `kabuda.config.json`（若用户已有自定义配置且无更新要求，切勿覆盖）：

```json
{
  "baseUrl": "https://czl88api.top",
  "apiKey": "<用户的 sk-... 密钥>"
}
```

同时写入 `.env`（可选双保险）：

```env
KABUDA_API_URL=https://czl88api.top
KABUDA_API_KEY=<用户的 sk-... 密钥>
```

> 权限建议：`chmod 600 kabuda.config.json .env`

---

## 4. 安装依赖并构建内置画布插件（必需）

```bash
cd ~/kabuda-canvas
bun install
bun run dev:plugins
```

> **必需步骤**：首次从源码启动前必须运行 `bun run dev:plugins` 以生成 `build/nodes`、`build/tools` 与 `build/ext`；跳过此步会导致画布启动后缺少内置节点与工具。

如遇国内网络拉取 npm 较慢，可临时指定国内镜像：

```bash
bun install --registry https://registry.npmmirror.com
bun run dev:plugins
```

---

## 5. 启动方式

### 模式 A：开发 / 本地 Web 工作台（最快，推荐首次体验）

```bash
bun run dev
```

- 前端 Vite 与本地 Express 后端将并行启动。
- 启动后在终端查看前端访问地址（通常为 `http://localhost:5173`），用 `open <URL>` 为用户打开浏览器窗口。

### 模式 B：打包独立 macOS 桌面应用（`Kabuda Canvas.app`）

1. 检查当前 CPU 架构：
   ```bash
   uname -m
   ```
   - `arm64`（Apple Silicon）：仓库已预置 `packages/startup/assets/macArm64/`，可直接构建。
   - `x86_64`（Intel Mac）：需先编译本机启动库（需要 Xcode Command Line Tools）：
     ```bash
     bun packages/startup/scripts/buildMac.ts
     ```
2. 构建桌面应用：
   ```bash
   bun run build:desktop
   ```
3. 可选生成 `.pkg` 安装包：
   ```bash
   bun run package:desktop
   ```
   构建产物位于 `build/desktop/app/` 与 `build/desktop/artifacts/`。

---

## 6. 自动注册免断连 MCP 并加载内置规则（推荐）

Kabuda Canvas 首次启动时默认开启 **无状态自愈 Streamable HTTP MCP**（`http://127.0.0.1:10588/mcp`，新开对话/重启画布均免手动刷新），并在 `data/settings.json` 的 `settings.mcp.token` 中自动生成持久化 Bearer Token：

1. **先备份现有客户端配置**（切勿覆盖用户其他 MCP 服务器）：
   - **Antigravity** (`~/.gemini/config/mcp_config.json`)：使用 **`"serverUrl"`** + `"headers"`：
     ```json
     {
       "mcpServers": {
         "toonflow": {
           "serverUrl": "http://127.0.0.1:10588/mcp",
           "headers": {
             "Authorization": "Bearer <TOKEN>"
           }
         }
       }
     }
     ```
   - **Claude Code (`~/.claude.json`) / Cursor / Codex**：使用 `"type": "http"` + **`"url"`** + `"headers"`：
     ```json
     {
       "mcpServers": {
         "toonflow": {
           "type": "http",
           "url": "http://127.0.0.1:10588/mcp",
           "headers": {
             "Authorization": "Bearer <TOKEN>"
           }
         }
       }
     }
     ```
2. 将上述 `<TOKEN>` 替换为从本机 `data/settings.json` 读取的 `settings.mcp.token`（切勿在对话中回显）。
   > 如客户端仅支持 Stdio，可使用内置自愈桥接命令：`bun ~/kabuda-canvas/packages/mcp/src/stdio.ts`（画布未启动或重启时不崩溃退出，自动发现最新端口与 Token）。
3. **内置操作规则速记**（详见 `AGENTS.md`）：
   - **人民币明码沟通**：始终用 **RMB `¥`** 报价（绝不使用易引起恐慌的 `积分` 数字），并提醒任务失败 100% 自动退费。
   - **Seedance 2.6 选型**：原视频局部编辑/续写用 `jimeng-seedance-2.6-pro`（`¥10/条` 一口价，支持 10 路参考视频 0 加价）；10–30s 图生视频性价比首选 `jimeng-seedance-2.6-flash`（`¥6/条` 一口价）；5–10s 多图按秒用 `jimeng-seedance-2.6`（`¥0.80/秒`）。
   - **透明底 PNG & SVG / GIF**：`banana-3`、`tt-image-2.6`、`gpt-image-2.6-*` 支持 `background: "transparent"`（切勿与 `jpeg` 同用）；`tt-image-2.6` 另支持 `output_format: "svg"`（矢量图）与 `"gif"`（动图，同价）。

---

## 7. 验收清单

1. 确认服务已监听且页面返回 HTTP 200（无控制台崩溃）。
2. 确认服务端已加载 `kabuda.config.json` 并指向 `https://czl88api.top`（测试 `curl -sS https://czl88api.top/api/pricing` 返回 52 款在线模型）。
3. 确认本机 MCP 端点 `http://127.0.0.1:10588/mcp` 已就绪且已注册到 AI 客户端配置中。
4. 向用户汇报：
   - 本地项目目录路径（`~/kabuda-canvas`）
   - 启动命令、本地访问地址（或 `.app` 路径）与 MCP 就绪状态
   - 切勿在回复中回显完整 `sk-...` 密钥或 MCP Token。
