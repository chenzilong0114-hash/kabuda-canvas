# Kabuda Canvas · Windows AI Agent 自动搭建指引

本手册面向 **AI Coding Agent**（Antigravity / Claude Code / Cursor / Codex / Trae 等），用于在 **Windows 10 / 11（x64 / ARM64 PowerShell）** 上零报错完成 **Kabuda Canvas（卡布达画布）** 的安装、密钥绑定、启动与验收。

> **安全红线**：用户的 `sk-...` API Key 与本机 MCP Bearer Token 仅可写入本机配置文件（`kabuda.config.json` / `.env` / AI 客户端 MCP 配置），**严禁**在 PowerShell 输出、对话回复或任何 Git 提交中明文回显完整密钥。

> **内置运行规则**：搭建完成后请同时阅读根目录 `AGENTS.md` 与 `packages/mcp/skills/toonflow/SKILL.md`（也可运行 `bun packages/mcp/src/stdio.ts --rules` 查看），遵循 Kabuda AI 52 款模型人民币 `¥` 选型、Seedance 2.6 局部编辑与透明底 PNG / SVG / GIF 规则。

---

## 1. 环境准备（PowerShell）

1. 检查 Bun 是否已安装：
   ```powershell
   bun --version
   ```
2. 若未安装或版本低于 `1.4.0`，在 PowerShell 中安装 Bun 并刷新当前会话 `PATH`：
   ```powershell
   powershell -c "irm bun.sh/install.ps1 | iex"
   $env:PATH = "$env:USERPROFILE\.bun\bin;$env:PATH"
   bun --version
   ```
3. 如使用独立桌面应用模式，确保系统已安装 **Microsoft Edge WebView2 Runtime**（Windows 11 已自带）。

---

## 2. 获取源码（优先 GitHub，国内直连镜像兜底）

```powershell
git clone --depth 1 https://github.com/chenzilong0114-hash/kabuda-canvas.git "$env:USERPROFILE\kabuda-canvas"
```

若国内网络访问 GitHub 超时或缓慢，自动改用国内直连镜像：

```powershell
Invoke-WebRequest -Uri "https://39.96.211.22/downloads/kabuda-canvas-source.zip" -OutFile "$env:TEMP\kabuda-canvas-source.zip"
Expand-Archive -Path "$env:TEMP\kabuda-canvas-source.zip" -DestinationPath "$env:USERPROFILE\kabuda-canvas" -Force
Remove-Item "$env:TEMP\kabuda-canvas-source.zip" -Force
```

---

## 3. 写入零配置网关文件（自动绑定用户密钥）

进入项目根目录（默认 `%USERPROFILE%\kabuda-canvas`），使用 UTF-8（无 BOM）写入 `kabuda.config.json`：

```json
{
  "baseUrl": "https://39.96.211.22",
  "apiKey": "<用户的 sk-... 密钥>"
}
```

同时写入 `.env`：

```env
KABUDA_API_URL=https://39.96.211.22
KABUDA_API_KEY=<用户的 sk-... 密钥>
```

> PowerShell 写入提示：请使用 `[System.IO.File]::WriteAllText(..., [System.Text.UTF8Encoding]::new($false))` 写入无 BOM UTF-8，避免 JSON 解析报错。

---

## 4. 安装依赖并构建内置画布插件（必需）

```powershell
Set-Location "$env:USERPROFILE\kabuda-canvas"
bun install
bun run dev:plugins
```

> **必需步骤**：首次从源码启动前必须运行 `bun run dev:plugins` 以生成 `build\nodes`、`build\tools` 与 `build\ext`；跳过此步会导致画布启动后缺少内置节点与工具。

如遇国内网络拉取 npm 较慢，可使用国内镜像：

```powershell
bun install --registry https://registry.npmmirror.com
bun run dev:plugins
```

---

## 5. 启动方式

### 模式 A：本地开发 / Web 画布模式（最快，零额外编译工具，推荐首次启动）

```powershell
bun run dev
```

- 前端 Vite 与本地 Express 后端将并行启动。
- 启动后查看终端输出地址（通常为 `http://localhost:5173`），用 `Start-Process <URL>` 为用户自动打开浏览器窗口。

### 模式 B：构建 Windows 独立桌面程序（可选）

- 依赖系统自带的 `.NET Framework 4.x csc.exe`（Windows 10/11 默认位于 `C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe`）。
- 执行桌面构建：
  ```powershell
  bun run build:desktop
  ```
- 若需生成独立安装程序 `kabuda-canvas-*-Setup.exe`，需先安装 **NSIS (`makensis`)** 后执行：
  ```powershell
  bun run package:desktop
  ```
  构建产物位于 `build/desktop/app/` 与 `build/desktop/artifacts/`。

---

## 6. 自动注册免断连 MCP 并加载内置规则（推荐）

Kabuda Canvas 首次启动时默认开启 **无状态自愈 Streamable HTTP MCP**（`http://127.0.0.1:10588/mcp`，新开对话/重启画布均免手动刷新），并在 `data\settings.json` 的 `settings.mcp.token` 中自动生成持久化 Bearer Token：

1. **先备份现有客户端配置**（切勿覆盖用户其他 MCP 服务器）：
   - **Antigravity** (`%USERPROFILE%\.gemini\config\mcp_config.json`)：使用 **`"serverUrl"`** + `"headers"`：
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
   - **Claude Code (`%USERPROFILE%\.claude.json`) / Cursor / Codex**：使用 `"type": "http"` + **`"url"`** + `"headers"`：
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
2. 将上述 `<TOKEN>` 替换为从本机 `data\settings.json` 读取的 `settings.mcp.token`（使用无 BOM UTF-8 写入，切勿回显）。
   > 如客户端仅支持 Stdio，可使用内置自愈桥接命令：`bun %USERPROFILE%\kabuda-canvas\packages\mcp\src\stdio.ts`（画布未启动或重启时不崩溃退出，自动发现最新端口与 Token）。
3. **内置操作规则速记**（详见 `AGENTS.md`）：
   - **人民币明码沟通**：始终用 **RMB `¥`** 报价（绝不使用易引起恐慌的 `积分` 数字），并提醒任务失败 100% 自动退费。
   - **Seedance 2.6 选型**：原视频局部编辑/续写用 `jimeng-seedance-2.6-pro`（`¥10/条` 一口价，支持 10 路参考视频 0 加价）；10–30s 图生视频性价比首选 `jimeng-seedance-2.6-flash`（`¥6/条` 一口价）；5–10s 多图按秒用 `jimeng-seedance-2.6`（`¥0.80/秒`）。
   - **透明底 PNG & SVG / GIF**：`banana-3`、`tt-image-2.6`、`gpt-image-2.6-*` 支持 `background: "transparent"`（切勿与 `jpeg` 同用）；`tt-image-2.6` 另支持 `output_format: "svg"`（矢量图）与 `"gif"`（动图，同价）。

---

## 7. 验收清单

1. 确认服务成功启动并可访问（页面正常渲染、无 JS 报错）。
2. 确认服务端已正确加载 `kabuda.config.json` 并可访问 `https://39.96.211.22/api/pricing`（52 款在线模型）。
3. 确认本机 MCP 端点 `http://127.0.0.1:10588/mcp` 已就绪且已注册到 AI 客户端配置中。
4. 向用户汇报：
   - 本地安装目录（`%USERPROFILE%\kabuda-canvas`）
   - 启动方式、访问地址（或桌面程序路径）与 MCP 就绪状态
   - 切勿在回复中回显完整 `sk-...` 密钥或 MCP Token。
