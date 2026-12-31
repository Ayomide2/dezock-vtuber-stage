# STAGE_ARCHITECTURE.md — Dezock 3D VTuber Stage Blueprint

> Human + LLM architectural blueprint for **`Ayomide2/dezock-vtuber-stage`** (Cloudflare Pages SPA at `dezock-vtuber-stage.pages.dev`).
> Machine-readable companion: [`STAGE_STRUCTURE_GRAPH.json`](./STAGE_STRUCTURE_GRAPH.json).

---

## 1. Routes & Views (`src/App.tsx`)

| Route | Component | Purpose |
|---|---|---|
| `/` | `StagePage` | 16:9 1920×1080 OBS Browser Source (WebGL decks + Kitsune DJ + venue + HUD). |
| `/?obs=1` / `/?autoplay=1` | `StagePage` | Clean OBS mode (hides audio gate pill). |
| `/?demo=1` | `StagePage` | Simulated local voting preview. |
| `/?venue=<id>` | `StagePage` | Venue selector (`split_flap_terminal`, `concert_stage`, `midnight_rooftop`). |
| `/control` (`#control`) | `ControlDeckPage` | Host Producer Deck: Speak as Kitsune (Fish Audio Jen), DJ moves, venue shatter, battle controls, setlist. |
| `/playlist` (`#playlist`) | `PlaylistFlowchartPage` | NYE 2027 time-unlocking open-format flowchart (`playlist_flowchart.json` v2.1). |

---

## 2. Deterministic Stage Compositing Stack (`src/styles/stage.css`)

| Layer | Selector | `z-index` | Role |
|---|---|---|---|
| 0 | `.concert-backdrop-wrap` | `0` | Venue plate image + animated backdrop canvas (`split_flap_terminal`, `concert_stage`, `midnight_rooftop`). |
| 1 | `.vt-layer` | `1` | Static-mask 2.5D Kitsune DJ sprites (`DjVtuberLayer`), single `.is-active` frame. |
| 2 | `.stage-canvas` | `2` | Three.js WebGL 3D DJ booth (`TurntableStage3D`: dual decks, mixer, laptop, LED fascia, vinyl swap). Isolated via `transform: translateZ(0)`. |
| 3 | `.concert-foreground` | `3` | Atmospheric foreground canvas particles/snow/beams. |
| 4 | `.spiderverse-halftone` | `4` | Ben-Day halftone vignette unifying 2D + 3D layers. |
| 10 | `.hud` | `10` | Now Playing, Song Battle, Countdown, and QR widgets (`StageHud`). |
| 20 | `.audio-gate` | `20` | Interactive audio unlock pill (hidden under `?obs=1`). |
| 40 | `.shatter-root` | `40` | 10×6 3D anime scene-shatter transition overlay (`SceneShatterOverlay`). |

---

## 3. Camera Presets (`src/engine/TurntableStage3D.ts`)

| Preset | Position `(px, py, pz)` | Target `(tx, ty, tz)` | FOV | Guarantee |
|---|---|---|---|---|
| `booth_wide` | `(0, 1.28, 7.4)` | `(0, 1.12, -0.4)` | `26` | Full dual turntables, mixer, laptop, and waist-up Kitsune DJ. |
| `turntable_macro` | `(-0.95, 1.55, 2.65)` | `(-1.05, 0.24, 0.25)` | `28` | Close-up on main spinning platter, tonearm & blueprint vinyl swap. |
| `host_closeup` | `(0, 1.38, 4.9)` | `(0, 1.05, -0.65)` | `27` | Closer framing on Kitsune DJ while keeping upper booth/decks visible. |

WebGL resilience: `webglcontextlost` pauses rendering cleanly and `webglcontextrestored` triggers `resize()` + shader recompile.

---

## 4. Motion & Static Porcelain Mask Rules

- **Lead Host (`team_blue_girl`)** uses **50 pre-keyed `768×768` RGBA static-mask Kitsune sprites**:
  - 25 base poses in `public/assets/packs/team_blue_kitsune_dj_spiderverse/`
  - 25 MINA genre-choreography frames in `public/assets/packs/kitsune_mina_genre/`
- **Legacy unmasked frames** in `public/assets/packs/team_blue_girl_spiderverse/` are **excluded** from `SPIDERVERSE_FRAME_URLS`.
- **Zero blinking (`idle_blink`) / zero mouth lip-sync** in any sequence.
- **Smooth musical cadence**: `genreActions.ts` allows sub-beat durations (`Math.max(0.25, step.beats)`), with 0.5-beat steps (~3.5–4.5 fps at typical BPM) across all 6 genres (`hiphop`, `rnb`, `afrobeats`, `amapiano`, `house`, `edm`).
- **Pose-swap settle**: `DjVtuberLayer.tsx` layers a decaying micro vertical/tilt impulse (`swapPulse`) onto the 12 fps stepped squash-and-stretch while keeping strictly one `.is-active` image visible (zero ghosting).

---

## 5. Audio, Bot & Cross-Repo Sync

- **Audio (`src/engine/AudioVoiceEngine.ts`)**: Deck music + Fish Audio **Jen** TTS voice only. SFX bus is muted/no-op for Twitch DJ Program compliance.
- **Twitch Bot (`bot/twitch-bot.mjs`)**: Zero-dependency Node 22 IRCv3 WebSocket bot for `dezo_ck_`.
- **Cross-Repo Contract**: Polls `GET /api/live-stage/dezock`, mutates via `POST /api/live-stage/dezock` (`update_stage`, `twitch_vote`, `publish_song_battle`), synthesizes voice via `POST /api/live-stage/tts`.
- **Weighted Scoring**: `webPoints / webVoteWeight` recovers real web vote count so `optionScore = web * 5 + twitch * 1`.
