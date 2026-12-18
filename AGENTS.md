# Kabuda Canvas · Agent Guide

This repository is **Kabuda Canvas（卡布达画布）**, a clean, ad-free multimodal canvas workbench powered by **Kabuda AI** (`https://39.96.211.22`).

- **Primary GitHub repo**: `https://github.com/chenzilong0114-hash/kabuda-canvas`
- **Domestic China mirrors**: `https://39.96.211.22/downloads/kabuda-canvas-source.tar.gz` (macOS) / `https://39.96.211.22/downloads/kabuda-canvas-source.zip` (Windows)

## For AI Agents Setting Up This App for a User

1. Follow the platform guide matching the user's OS:
   - macOS: `AGENT_SETUP_MAC.md`
   - Windows: `AGENT_SETUP_WIN.md`
2. **Never echo, print, log, or commit the user's `sk-...` API key.** Store it only in root `kabuda.config.json` and/or `.env` (both are gitignored).
3. Runtime requirement: **Bun `1.4.5+`**.
4. Quickstart commands:
   - Install dependencies: `bun install`
   - Build built-in canvas nodes & tools (REQUIRED before first `bun run dev`): `bun run dev:plugins`
   - Start local web workbench (fastest): `bun run dev`
   - Build desktop app: `bun run build:desktop`
   - Build installer package: `bun run package:desktop`

## Repository Layout

- `apps/web/` — Vue 3 + Vite + Element Plus frontend
- `apps/server/` — Express 5 local backend + Kabuda AI gateway channel (`apps/server/src/utils/channel/kabudaCatalog.ts`)
- `apps/desktop/` — Electrobun 2 desktop wrapper & macOS / Windows / Linux installers
- `packages/nodes/` — Built-in canvas nodes (including `consistencyCheckNode` 5D visual consistency check)
- `packages/tools/` — Built-in Agent tools
- `packages/assets/` — Kabuda Canvas icons (`logo.svg`, `logo.ico`, `logo.iconset/`)
