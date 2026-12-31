# AGENTS.md — Mandatory AI Agent Engineering & Architecture Guide

> **MANDATORY PRE-WORK ROUTING — READ BEFORE PROPOSING OR EDITING CODE:**
> Any AI agent, coding assistant (Claude, Codex, Antigravity, Cursor, etc.), or engineer entering `Ayomide2/dezock-vtuber-stage` MUST read this document and the referenced architecture files **before** touching or modifying any files in this repository.

---

## 1. Required Architecture & Graph Routing

Before planning or executing tasks, inspect the canonical knowledge files:

1. **[`STAGE_ARCHITECTURE.md`](file:///home/antigravity/Ayomide2/dezock-vtuber-stage/STAGE_ARCHITECTURE.md)**: Human + LLM architectural blueprint, rendering stack, z-index contract, and stage invariants.
2. **[`STAGE_STRUCTURE_GRAPH.json`](file:///home/antigravity/Ayomide2/dezock-vtuber-stage/STAGE_STRUCTURE_GRAPH.json)**: Machine-readable knowledge graph mapping routes, engines, components, sprite packs, Twitch bot, and cross-repo contracts.
3. **[`COLLAB_MILESTONES_CHECKLIST.md`](file:///home/antigravity/Ayomide2/dezock-vtuber-stage/COLLAB_MILESTONES_CHECKLIST.md)**: Milestone tracker (`M1`–`M25`), Twitch DJ Program clearance notes, and go-live runbook.

---

## 2. Repository Boundaries & Ownership

- **This Repository (`Ayomide2/dezock-vtuber-stage`) Owns:**
  - React 18 + Vite 6 + Three.js 3D WebGL DJ stage (`/`, `/?obs=1`, `/control`, `/playlist`).
  - Static-mask **Team Blue Kitsune DJ** sprite engine (50 keyed `768×768` RGBA sprites across `team_blue_kitsune_dj_spiderverse/` and `kitsune_mina_genre/`).
  - `TurntableStage3D.ts` (dual turntables, mixer, laptop, vinyl swap blueprint animation, camera presets).
  - `AudioVoiceEngine.ts` (voice + music only on master bus; SFX disabled on Twitch).
  - Zero-dependency Node 22 Twitch chat bot (`bot/twitch-bot.mjs`, handle `re_kitsune`).
  - NYE 2027 time-unlocking flowchart (`public/tracks/playlist_flowchart.json`, `public/tracks/playlist.json`).

- **What This Repository MUST NOT Touch:**
  - Do NOT move backend APIs, Prisma database models, or OAuth secrets here. Those belong strictly in **`Ayomide2/1m1stories-web`**.
  - Never bake `M1_MCP_TOKEN` or Fish Audio keys into frontend Vite bundles.

---

## 3. Cross-Repository Contracts (`Ayomide2/1m1stories-web`)

| Contract Edge | Endpoint | Method | Authentication | Semantics |
|---|---|---|---|---|
| **State Polling** | `/api/live-stage/dezock` | `GET` | Credentialed CORS | Mirrors `activePoll`, `hostMessage`, `hostMood`, `currentTrack`, `venue`, `webVoteWeight: 5`. |
| **Stage Mutations** | `/api/live-stage/dezock` | `POST` | Session cookie or `Bearer` token | `{ action: 'update_stage', ... }` (shallow-merged into `currentTrack`), `twitch_vote`, `publish_song_battle`. |
| **Jen Voice TTS** | `/api/live-stage/tts` | `POST` | Session cookie or `Bearer` token | Streams `audio/mpeg` (Fish Audio Jen voice). |
| **R2 Stage Audio** | `/api/live-stage/r2` | `GET`, `POST` | Founder-only guard | Tracks/stems under `dezock-stage/`. |
| **Weighted Voting** | `optionScore` | local + API | Exact `5x Web + 1x Twitch` | Divide `webPoints` by `webVoteWeight` before multiplying by `5`. Never double-weight. |

---

## 4. Non-Negotiable Stage Invariants

1. **Static Porcelain Kitsune Mask:** Zero blinking (`idle_blink`), zero mouth lip-sync, zero unmasked `team_blue_girl_spiderverse/frames/` sprites wired into `SPIDERVERSE_FRAME_URLS`.
2. **Smooth Multi-Frame Cadence:** Genre sequences in `src/engine/genreActions.ts` use sub-beat musical steps (`>= 0.25`, default `0.5` beats ≈ 3.5–4.5 fps), never clamped to `>= 1` beat.
3. **Single Active Sprite Frame:** `DjVtuberLayer` keeps strictly one `.is-active` image visible at a time (zero ghosting).
4. **Explicit Z-Index Layering:** `.concert-backdrop-wrap` (`0`) < `.vt-layer` (`1`) < `.stage-canvas` (`2`, 3D turntable) < `.concert-foreground` (`3`) < `.spiderverse-halftone` (`4`) < `.hud` (`10`) < `.audio-gate` (`20`) < `.shatter-root` (`40`).
5. **Voice + Music Only:** Master audio bus carries only deck music + Jen TTS voice. Do not re-add SFX to the master output.
6. **Twitch Handle:** Always `re_kitsune` (`https://www.twitch.tv/re_kitsune`).
7. **Secret Hygiene:** Never commit `.env*` secrets or bake API tokens into `dist/`.
8. **Action ↔ Turntable Control Event Tagging & Sequential MINA Frame Order:** Every `GenreActionSequence`, `GenreActionStep`, `DJ_CLIP_LIST` entry, and `ClipSample` must carry a valid `turntableEvent: TurntableControlEvent`; `DjVtuberLayer.tsx` must invoke `stage.setActionControl(...)` when the event changes; all 6 canonical MINA scenes (`hiphop_bounce_scene_1`, `hiphop_scratch_scene_2`, `rnb_groove_scene_1`, `afro_amapiano_scene_1`, `house_groove_scene_1`, `edm_peak_drop_scene_1`) and `TALK_CYCLE` must run strictly chronologically (no random backward ping-pong).

---

## 5. Pre-Merge Quality Gates

```bash
# 1. Structure, asset, mask-rule, z-index, cadence & routing checks (0 errors required)
npm run test:structure

# 2. TypeScript typecheck
npm run typecheck

# 3. Production Vite build
npm run build

# 4. Twitch bot syntax check
node --check bot/twitch-bot.mjs
```
