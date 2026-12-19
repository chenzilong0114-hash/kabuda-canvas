# Kabuda Canvas · 卡布达画布

**Kabuda Canvas（卡布达画布）** 是专为 **Kabuda AI 多模态算力网关** 打造的开源纯净版无限画布桌面 / Web 工作台（macOS & Windows 双端支持 · 零广告 · 零社区遥测）。

一站直连 **52 款全模态旗舰模型**（**21 款视频 + 8 款生图 + 4 款音频音乐 + 19 款对话推理**），全站采用**透明人民币（`¥`）明码标价**与失败 100% 自动退费，内置**免断连自愈 MCP 服务**与独创的**五维视觉一致性检查引擎**。

---

## 核心亮点

- **21 款全明星视频模型（含全新即梦 Seedance 2.6 全系）**：
  - **即梦 Seedance 2.6 新品**：`2.6 Flash` 30 秒一口价仅 **`¥6/条`**（折 `¥0.20/秒`）、`2.6` 按秒版 **`¥0.80/秒`**（30 图 + 10 音）、`2.6 Pro` 30 秒一口价 **`¥10/条`**（20 图 + 10 视 + 10 音，支持原视频局部编辑与 0 加价参考视频）。
  - **超省钱口碑款**：海螺 MiniMax H3（`¥0.10/秒`，10 秒仅 **`¥1`**）、万相 HappyWan 40s 一镜到底（一口价 **`¥5/条`**，折 `¥0.125/秒`）、即梦 2.5 全系（含不卡脸按秒 `¥0.80/秒` & 原生人脸一口价 `¥10/条`）、快手可灵 Kling V4.5（最长 45s）、AI 视频去水印（`video-erase`）。
- **8 款旗舰生图（原生透明底 PNG + SVG 矢量 + GIF 动图）+ 4 款音频音乐**：
  - Google 纳米香蕉 3（`¥0.27/张` · 8K / 14 图锁脸 / 原生透明底 PNG / 联网搜索）、GPT Image 2.6（`¥0.09/张` · 1K/2K/4K 同价省 92%+ / 透明底 PNG）、TT Image 2.6（`¥0.065/张` · 透明底 PNG / **SVG 矢量图** / **GIF 动图**同价）、即梦 Seedream 5.5，以及 Suno V6（`¥1.1/次` 出 2 首）/ V4.5、海螺音乐 2.5+、海螺语音 2.8（`¥0.13/百字`）。
- **DeepSeek V4 全系官方 5 折 · 24h 通价** + 御三家旗舰：DeepSeek V4.1 Flash（`¥1 / ¥4` 每百万 tokens）、DeepSeek V4 Pro（`¥4.5 / ¥13.5` 每百万 tokens），全天不分峰谷；同步覆盖 Claude 5.5 / GPT-6.3 / Gemini 4 / Qwen 4 / GLM-5.4 / Coze 2.2 Turbo。
- **免断连自愈 MCP + 内置 CLI 规则**：无状态 Streamable HTTP（`http://127.0.0.1:10588/mcp`）+ 自愈 `stdio.ts` 桥接，新开 Antigravity / Claude Code / Cursor 对话零 404 断连、免手动刷新；内置规则自动随 MCP `initialize` 与根目录 [`AGENTS.md`](./AGENTS.md) 加载。
- **零手动配置 & 纯净隐私保障**：根目录 `kabuda.config.json` / `.env` 自动注入专属 `sk-...` 密钥，彻底移除第三方广告与遥测，所有工程与成片默认保存在本机。

---

## 方式一：AI Agent 一键自动搭建（推荐）

登录 [Kabuda AI 算力控制台](https://39.96.211.22)，在首页右侧点击 **「一键复制 Mac / Windows 搭建口令」**，粘贴给任意编程 Agent（Antigravity / Claude Code / Cursor / Codex / Trae）即可全自动完成环境安装、源码拉取、密钥绑定与画布启动。

AI Agent 详细执行手册：
- macOS 自动化部署指引：[AGENT_SETUP_MAC.md](./AGENT_SETUP_MAC.md)
- Windows 自动化部署指引：[AGENT_SETUP_WIN.md](./AGENT_SETUP_WIN.md)

---

## 方式二：手动快速启动（macOS / Windows）

### 1. 安装运行时

需要 **Bun `1.4.5+`**：

- **macOS**：
  ```bash
  curl -fsSL https://bun.sh/install | bash
  ```
- **Windows (PowerShell)**：
  ```powershell
  powershell -c "irm bun.sh/install.ps1 | iex"
  ```

### 2. 获取源码（优先 GitHub，国内直连镜像自动兜底）

- **macOS**：
  ```bash
  git clone --depth 1 https://github.com/chenzilong0114-hash/kabuda-canvas.git ~/kabuda-canvas
  # 如国内访问 GitHub 较慢，可改用国内直连镜像：
  # curl -fSL "https://39.96.211.22/downloads/kabuda-canvas-source.tar.gz" -o /tmp/kabuda-canvas-source.tar.gz && mkdir -p ~/kabuda-canvas && tar -xzf /tmp/kabuda-canvas-source.tar.gz -C ~/kabuda-canvas --strip-components=1
  cd ~/kabuda-canvas
  ```
- **Windows (PowerShell)**：
  ```powershell
  git clone --depth 1 https://github.com/chenzilong0114-hash/kabuda-canvas.git "$env:USERPROFILE\kabuda-canvas"
  # 如国内访问 GitHub 较慢，可改用国内直连镜像：
  # Invoke-WebRequest -Uri "https://39.96.211.22/downloads/kabuda-canvas-source.zip" -OutFile "$env:TEMP\kabuda-canvas-source.zip"; Expand-Archive -Path "$env:TEMP\kabuda-canvas-source.zip" -DestinationPath "$env:USERPROFILE\kabuda-canvas" -Force
  Set-Location "$env:USERPROFILE\kabuda-canvas"
  ```

### 3. 配置专属 Kabuda AI 密钥

在项目根目录创建 `kabuda.config.json`（已被 `.gitignore` 忽略，切勿提交到 Git）：

```json
{
  "baseUrl": "https://39.96.211.22",
  "apiKey": "sk-你的专属密钥"
}
```

也可同时在项目根目录创建 `.env`（参考 `.env.example`）：

```env
KABUDA_API_URL=https://39.96.211.22
KABUDA_API_KEY=sk-你的专属密钥
```

### 4. 安装依赖、构建内置画布插件并启动

```bash
bun install
bun run dev:plugins
bun run dev
```

> **重要**：首次克隆或解压源码后，必须先运行一次 `bun run dev:plugins` 构建内置画布节点（`build/nodes`）与 Agent 工具（`build/tools`），再执行 `bun run dev`。启动后浏览器自动打开本地画布地址（默认 `http://localhost:5173` 或终端输出端口），系统会自动读取 `kabuda.config.json` 完成网关连接与 52 款模型加载，并自动开启 `http://127.0.0.1:10588/mcp` 免断连 MCP 服务（详见 [`AGENTS.md`](./AGENTS.md)）。

### 5. 构建独立桌面应用（可选）

- **macOS（`.app` / `.pkg`）**：
  ```bash
  bun run build:desktop
  # 如需打包安装包：
  bun run package:desktop
  ```
  > Intel Mac (`x64`) 首次打包桌面应用前请先执行 `bun packages/startup/scripts/buildMac.ts` 编译本地启动库。
- **Windows（独立桌面版 / `.exe` 安装包）**：
  ```powershell
  bun run build:desktop
  # 如需生成 NSIS Setup.exe（需系统安装 NSIS makensis）：
  bun run package:desktop
  ```

---

## 相关链接

- **GitHub 仓库**：<https://github.com/chenzilong0114-hash/kabuda-canvas>
- **国内直连源码镜像**：[macOS `.tar.gz`](https://39.96.211.22/downloads/kabuda-canvas-source.tar.gz) · [Windows `.zip`](https://39.96.211.22/downloads/kabuda-canvas-source.zip)
- **Kabuda AI 算力控制台 & 密钥管理**：<https://39.96.211.22>
- **许可证**：MIT License（详见 [LICENSE](./LICENSE)）
