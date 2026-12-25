# Kabuda Canvas · Built-in CLI & MCP Agent Rules

This repository is **Kabuda Canvas（卡布达画布）**, a clean, ad-free multimodal canvas workbench powered by **Kabuda AI** (`https://czl88api.top`, **52 live models** = 21 video + 8 image + 4 audio + 19 chat/reasoning, **RMB `¥` transparent billing**).

- **Primary GitHub repo**: `https://github.com/chenzilong0114-hash/kabuda-canvas`
- **Domestic China mirrors**: `https://czl88api.top/downloads/kabuda-canvas-source.tar.gz` (macOS) / `https://czl88api.top/downloads/kabuda-canvas-source.zip` (Windows)
- **Full MCP Skill Manual**: `packages/mcp/skills/toonflow/SKILL.md`

---

## 1. Security & Secrets Redline

- **NEVER** echo, print, log, or commit the user's `sk-...` API key or local MCP Bearer token.
- Store the gateway key ONLY in root `kabuda.config.json` and/or `.env` (both are gitignored; set `chmod 600` on macOS).
- Back up any user config (`~/.gemini/config/mcp_config.json`, `~/.claude.json`, etc.) before modifying it.

---

## 2. Self-Healing MCP & CLI Connection Rules (Zero Manual Refresh)

1. **Stateless Streamable HTTP Endpoint**: `http://127.0.0.1:10588/mcp`
   - MCP is enabled by default on fresh installs with a persistent Bearer token in `data/settings.json` (`settings.mcp.token`).
   - Kabuda Canvas MCP is **stateless & self-healing** (ignores stale `Mcp-Session-Id` headers across new chats / restarts, disables HTTP idle `requestTimeout`, and cleans stale dead-PID `mcpRuntime*.json` files automatically). Users should **never** need to manually refresh MCP when opening a new chat.
2. **Client Registration Schema**:
   - **Antigravity** (`~/.gemini/config/mcp_config.json`): use **`"serverUrl": "http://127.0.0.1:10588/mcp"`** + `"headers": { "Authorization": "Bearer <token>" }`.
   - **Claude Code (`~/.claude.json`) / Cursor / Codex**: use `"type": "http"`, **`"url": "http://127.0.0.1:10588/mcp"`**, `"headers": { "Authorization": "Bearer <token>" }`.
   - **Standby Self-Healing Stdio Bridge**: `bun packages/mcp/src/stdio.ts` stays alive even when Kabuda Canvas is closed or restarting, dynamically discovers `mcpRuntime.json` / `http://127.0.0.1:10588/mcp`, auto-refreshes token on 401/404, and supports `--rules` / `--help` CLI flags.
3. **MCP Tool Invocation Safety**:
   - Always pass `args: {}` (or concrete object) when calling wrapped canvas tools.
   - If the active page is the home panel (`directory: null`), create or open a project first before calling `nodeTools`.

---

## 3. Native Transparent PNG, SVG Vector & GIF Rules

1. **Transparent Background RGBA PNG (`background: "transparent"`)**:
   - Natively supported on:
     - **`banana-3`** (`¥0.27/张` 8K, 14-image face-lock — gateway normalizes to uppercase `TRANSPARENT`)
     - **`tt-image-2.6`** (`¥0.065/张` — PNG / WebP transparent)
     - **`gpt-image-2.6-sunburst-特价` & `gpt-image-2.6-flare-特价`** (`¥0.09/张` 1K/2K/4K flat)
   - **NEVER** pair `background: "transparent"` with `output_format: "jpeg"` — always use `"png"` or `"webp"` (the gateway auto-coerces `jpeg -> png` as a fallback guard).
2. **SVG Vector & Animated GIF (`tt-image-2.6`)**:
   - `tt-image-2.6` supports `output_format: "svg"` (scalable vector graphics) and `output_format: "gif"` (animated stickers/icons, optional `frame_count` & `frame_duration_ms`) at the same unit price (`¥0.065/张` base).
3. **Extended Image Controls**:
   - `banana-3` & `banana-2.1` support `web_search` (`true`/`false`) and `thinkingLevel` (`minimal`/`medium`/`high` for `banana-3`; `minimal`/`high` for `banana-2.1`).
   - `tt-image-2.6` supports `version` (`flare`/`sunburst`), `quality` (`auto`/`low`/`medium`/`high`/`xhigh`/`max`), and `complexity` (`low`/`medium`/`high`).

---

## 4. 52-Model RMB (`¥`) Selection & Seedance 2.6 Rules

- **Always quote prices & estimates to users in RMB (`¥`)** — **NEVER** show raw `积分` figures (like `50 积分` / `100 积分`) that confuse customers! Remind users that failed tasks are **100% auto-refunded**.
- **Seedance 2.6 Video Selection**:
  - **`jimeng-seedance-2.6-pro`** (`¥10/条` flat, 4–30s, 720P, 20图+10视+10音, **0 ref-video surcharge**) — **USE THIS** for any video-to-video local editing (`referenceVideos`), segment reshoot, or video extension!
  - **`jimeng-seedance-2.6-flash`** (`¥6/条` flat, 4–30s, 720P, 10图+5音, **no ref videos**) — best value for 10–30s image-driven videos (¥0.20/s at 30s).
  - **`jimeng-seedance-2.6`** (`¥0.80/秒`, 5–30s, 720P, 30图+10音) — best for short 5–10s multi-image shots.
- **High-Value Recommendations**:
  - Ultra-low-cost video: **`minimax-hailuo-h3`** (`¥0.10/秒`, 10s = `¥1`) · **`happywan-20s`** (`¥5/条` for 40s one-take, `¥0.125/秒`, 0 ref-video surcharge)
  - 4K / 8K images: **`gpt-image-2.6-sunburst-特价` / `flare-特价`** (`¥0.09/张` all resolutions, 92%+ off official) · **`banana-3`** (`¥0.27/张` 8K, 14-ref face-lock) · **`tt-image-2.6`** (`¥0.065/张`, transparent/SVG/GIF)
  - Reasoning / scripts: **`deepseek-v4.1-flash`** (`¥1 / ¥4` per 1M, official 50% off 24h) · **`deepseek-v4-pro`** (`¥4.5 / ¥13.5` per 1M, official 50% off 24h) · **`claude-sonnet-5`** (`¥0.45 / ¥2.40` per 1M)
  - Audio & utility: **`suno-v6`** (`¥1.1/次` for 2 songs) · **`speech-2.8`** (`¥0.13/百字`) · **`video-erase`** (`¥0.03–0.10/秒` watermark/subtitle removal)

### 4.1 视频复刻 / 深度动作捕捉选型 (Video Remake / Depth Motion Capture)

- **Decide first**: call `node:checkMotion` on the source (local, ~1s, free) for length and cut count, then pick one and tell the user the method and estimated price:
  1. **Swap** (「换人换物」; under 30s, few cuts, same scene): `node:createSwap` on the video node, e.g. `{"replacements":[{"kind":"product","what":"手里的咖啡","imageNodeId":"…"}]}`. The source itself is the reference video; connections and prompt are written automatically, nothing is generated. A front/side/back sheet works best for people. The result keeps the source scene and composition — remind the user to check their right to use the source.
  2. **Shot-by-shot remake** (「拉帧复刻」; dense beat cuts, or a new scene throughout): frame breakdown node `node:analyze` → `node:buildRemake` (`motion: "all"` or `"saving"`; one call per outfit with its own shots) → user fills the returned `slots` → `node:generateRemake` with `stage: "image"`, then `"video"`; the first call only returns count and estimate, repeat with `confirmed: true` after the user agrees → `node:composeRemake`.
  3. **Rewrite the script** (talking, review, pain-point videos): write a new script per source shot and pass it as `script` to `node:buildRemake`. Use only selling points the user gave; never invent effects, numbers or reviews.
  4. **Depth motion capture** (several people, group dance, complex movement, both people and scene change): follow the steps below.
- **Local & free motion guides**: video node tool menu 「动作捕捉（视频复刻）」 or node function `node:runMotionCapture`. Steps: (1) `tool: "motionSegments"` splits a source with cuts or longer than 10s into 3–8s clips; capture and generate each clip separately. (2) `tool: "motionDepth"` with `subject: "guide"` (default: person + touching products + simplified scene); `"scene"` keeps the full original set, `"person"` leaves a pure black background and tends to look pasted on. `"motionLineArt"` / `"motionSilhouette"` are also available. Poll `node:getMotionCaptureStatus`; missing local models open the installer. (3) Connect guide video + person + product + empty scene images to a Seedance generation node that accepts reference videos. The node checks the guide and states what each reference is for; read `motionReference` from `node:getConfig`, fix roles with `node:setMotionRoles`. (4) Prompts describe look, materials and light only — never repeat the motion or mention gray/depth. (5) `node:generateVideo` refuses unsuitable guides before any cost; pass `ignoreMotionCheck: true` only when the user insists.
- Depth guides carry the source clothing silhouette, and lose micro-expressions and hand detail — prefer cloud motion-capture models for real-person close-ups.
- **Cloud motion capture**:
  - **`kling-motion-control-v3`**: 1 character image + 1 continuous 3–30s motion video, the character replicates motion & micro-expressions 1:1; `motion_quality` `std`/`pro`, `character_orientation` `video` (≤30s) / `image` (≤10s), `keep_original_sound` `yes`/`no`; from ~**`¥0.89/秒`**, billed by actual usage.
  - **`wan2.2-animate-mix`**: 1 person image + 1 single-person continuous-shot video; keeps original scene/lighting/camera and only swaps the person; `motion_quality` `wan-std`/`wan-pro`; from ~**`¥0.42/秒`**, billed by actual usage.
  - Reference video must be single-person, single continuous shot, ≥3s of effective motion — trim it with the canvas editing tools first otherwise.
- **Choosing a model** (quote first, the user decides): keep original scene, swap only the lead → `createSwap` + `wan2.2-animate-mix`; swap products or several things → `createSwap` + a model that takes several images plus a reference video; borrow motion + micro-expressions into a new scene/character → `kling-motion-control-v3`; dense beat cuts → shot-by-shot remake; heavy restyle / multi-product multi-reference → local `motionDepth` (`guide`) + `seedance-2.6-guanfang`(`-anmiao`).

---

## 5. Setup & Development Commands

1. Follow the OS-specific setup guide:
   - macOS: `AGENT_SETUP_MAC.md`
   - Windows: `AGENT_SETUP_WIN.md`
2. Runtime requirement: **Bun `1.4.5+`**.
3. Quickstart commands:
   - Install dependencies: `bun install`
   - Build built-in canvas nodes & tools (REQUIRED before first `bun run dev`): `bun run dev:plugins`
   - Start local web workbench: `bun run dev`
   - Build desktop app: `bun run build:desktop`
   - Build installer package: `bun run package:desktop`
   - Print built-in CLI/MCP rules: `bun packages/mcp/src/stdio.ts --rules`

## Repository Layout

- `apps/web/` — Vue 3 + Vite + Element Plus frontend
- `apps/server/` — Express 5 local backend, MCP runtime (`apps/server/src/utils/mcp/`) & Kabuda AI channel (`apps/server/src/utils/channel/kabudaCatalog.ts`)
- `apps/desktop/` — Electrobun 2 desktop wrapper & macOS / Windows / Linux installers
- `packages/mcp/` — Stateless Streamable HTTP MCP server, self-healing `stdio.ts` bridge, shared `rules.ts`, & `skills/toonflow/SKILL.md`
- `packages/nodes/` — Built-in canvas nodes (including `consistencyCheckNode` 5D visual consistency check)
- `packages/tools/` — Built-in Agent tools
- `packages/assets/` — Kabuda Canvas icons (`logo.svg`, `logo.ico`, `logo.iconset/`)
