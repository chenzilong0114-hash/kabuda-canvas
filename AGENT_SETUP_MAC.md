# Kabuda Canvas · macOS AI Agent 自动搭建指引

本手册面向 **AI Coding Agent**（Antigravity / Claude Code / Cursor / Codex / Trae 等），用于在 **macOS（Apple Silicon M1–M4 或 Intel x64）** 上零报错完成 **Kabuda Canvas（卡布达画布）** 的安装、密钥绑定、启动与验收。

> **安全红线**：用户的 `sk-...` API Key 仅可写入本机 `kabuda.config.json` / `.env`（均已在 `.gitignore` 中排除），**严禁**在终端日志、回复消息或任何 Git 提交中明文回显完整密钥。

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
curl -fSL "https://39.96.211.22/downloads/kabuda-canvas-source.tar.gz" -o /tmp/kabuda-canvas-source.tar.gz \
  && mkdir -p ~/kabuda-canvas \
  && tar -xzf /tmp/kabuda-canvas-source.tar.gz -C ~/kabuda-canvas --strip-components=1 \
  && rm -f /tmp/kabuda-canvas-source.tar.gz
```

---

## 3. 写入零配置网关文件（自动绑定用户密钥）

进入项目根目录（默认 `~/kabuda-canvas`），写入 `kabuda.config.json`（若用户已有自定义配置且无更新要求，切勿覆盖）：

```json
{
  "baseUrl": "https://39.96.211.22",
  "apiKey": "<用户的 sk-... 密钥>"
}
```

同时写入 `.env`（可选双保险）：

```env
KABUDA_API_URL=https://39.96.211.22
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

## 6. 验收清单

1. 确认服务已监听且页面返回 HTTP 200（无控制台崩溃）。
2. 确认服务端已加载 `kabuda.config.json` 并指向 `https://39.96.211.22`（测试 `curl -sS https://39.96.211.22/api/pricing` 可连通）。
3. 向用户汇报：
   - 本地项目目录路径（`~/kabuda-canvas`）
   - 启动命令与本地访问地址（或 `.app` 路径）
   - 切勿在回复中回显完整 `sk-...` 密钥。
