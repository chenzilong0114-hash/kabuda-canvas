# Kabuda Canvas · Windows AI Agent 自动搭建指引

本手册面向 **AI Coding Agent**（Antigravity / Claude Code / Cursor / Codex / Trae 等），用于在 **Windows 10 / 11（x64 / ARM64 PowerShell）** 上零报错完成 **Kabuda Canvas（卡布达画布）** 的安装、密钥绑定、启动与验收。

> **安全红线**：用户的 `sk-...` API Key 仅可写入本机 `kabuda.config.json` / `.env`（均已在 `.gitignore` 中排除），**严禁**在 PowerShell 输出、对话回复或任何 Git 提交中明文回显完整密钥。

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

## 6. 验收清单

1. 确认服务成功启动并可访问（页面正常渲染、无 JS 报错）。
2. 确认服务端已正确加载 `kabuda.config.json` 并可访问 `https://39.96.211.22/api/pricing`。
3. 向用户汇报：
   - 本地安装目录（`%USERPROFILE%\kabuda-canvas`）
   - 启动方式与访问地址（或桌面程序路径）
   - 切勿在回复中回显完整 `sk-...` 密钥。
