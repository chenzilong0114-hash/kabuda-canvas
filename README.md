# Kabuda Canvas · 卡布达画布

**Kabuda Canvas（卡布达画布）** 是专为 **Kabuda AI 多模态算力网关** 打造的开源纯净版无限画布桌面 / Web 工作台（macOS & Windows 双端支持 · 零广告 · 零社区遥测）。

一站直连 **49 款全模态旗舰模型**（**18 款视频 + 8 款生图 + 4 款音频音乐 + 19 款对话推理**），支持实时积分余额同步、透明按量计费（`1 积分 = ¥0.10`），并内置独创的**五维视觉一致性检查与一键派生重绘引擎**。

---

## 核心亮点

- **18 款全明星视频模型**：即梦 Seedance 2.5 全系（Flash 2.4–3.6 积分/秒 · 满血原生不卡脸 · Pro 一口价）、万相 HappyWan（原 20s 免费升至 40s 一口价 50 积分/条 · 按秒 45s 一镜到底）、快手可灵 Kling V4.5（最长 45s 原生有声）、海螺 MiniMax H3（1.0 积分/秒起）、AI 视频去水印（video-erase）等。
- **8 款旗舰生图 + 4 款音频音乐**：Google 纳米香蕉 3（8K/14 图锁脸）、GPT Image 2.6（4K 同价 0.9 积分/张）、TT Image 2.6（透明底/排版）、即梦 Seedream 5.5，以及 Suno V6 / V4.5、海螺音乐 2.5+、海螺语音 2.8。
- **DeepSeek V4 全系官方 5 折 · 24h 通价** + 御三家旗舰：DeepSeek V4.1 Flash（`10 / 40 积分` per 1M）、DeepSeek V4 Pro（`45 / 135 积分` per 1M），全天不分峰谷；同步覆盖 Claude 5.5 / GPT-6.3 / Gemini 4 / Qwen 4 / GLM-5.4 / Coze 2.2 Turbo。
- **零手动配置直连**：支持根目录 `kabuda.config.json` 或 `.env` 自动注入专属 `sk-...` 密钥，启动即用。
- **纯净隐私保障**：已彻底移除一切第三方广告、赞助商推广与遥测上报；所有工程文件、参考图与成片默认保存在本机工作区。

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

> **重要**：首次克隆或解压源码后，必须先运行一次 `bun run dev:plugins` 构建内置画布节点（`build/nodes`）与 Agent 工具（`build/tools`），再执行 `bun run dev`。启动后浏览器自动打开本地画布地址（默认 `http://localhost:5173` 或终端输出端口），系统会自动读取 `kabuda.config.json` 完成网关连接与 49 款模型加载。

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
