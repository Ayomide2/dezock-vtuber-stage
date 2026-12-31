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
| 0 | `.concert-backdrop-wrap` (+ rear LED canvas) | `0` | Venue plate image + animated backdrop canvas (`split_flap_terminal`, `concert_stage`, `midnight_rooftop`), plus perspective-synced `ConcertStageSet3D` rear LED waveform canvas inserted before `.vt-layer`. |
| 1 | `.vt-layer` | `1` | Static-mask 2.5D Kitsune DJ sprites (`DjVtuberLayer`), single `.is-active` frame. |
| 2 | `.stage-canvas` | `2` | Three.js WebGL 3D DJ booth & concert stage (`TurntableStage3D` + `ConcertStageSet3D`: truss rig, moving spotlights, marquee bulbs, angled wing panels, speaker stacks, stepped deck, pulsing floor tiles, dual decks, mixer, laptop, LED fascia, vinyl swap). Isolated via `transform: translateZ(0)`. |
| 3 | `.concert-foreground` | `3` | Atmospheric foreground canvas particles/snow/beams. |
| 4 | `.spiderverse-halftone` | `4` | Ben-Day halftone vignette unifying 2D + 3D layers. |
| 10 | `.hud` | `10` | Now Playing, Song Battle, Countdown, and QR widgets (`StageHud`). |
| 20 | `.audio-gate` | `20` | Interactive audio unlock pill (hidden under `?obs=1`). |
| 40 | `.shatter-root` | `40` | 10×6 3D anime scene-shatter transition overlay (`SceneShatterOverlay`). |

---

## 3. Camera Presets (`src/engine/TurntableStage3D.ts`)

| Preset | Position `(px, py, pz)` | Target `(tx, ty, tz)` | FOV | Guarantee |
|---|---|---|---|---|
| `booth_wide` | `(0, 1.52, 9.6)` | `(0, 0.94, -0.45)` | `30` | Full front `1M1` neon booth logo uncropped above bottom edge, stepped deck, floor tiles, wing panels, speaker stacks, truss rig, and waist-up Kitsune DJ. |
| `turntable_macro` | `(-0.95, 1.55, 2.65)` | `(-1.05, 0.24, 0.25)` | `28` | Close-up on main spinning platter, tonearm & blueprint vinyl swap; label track title sits clear above the chrome spindle. |
| `host_closeup` | `(0, 1.38, 4.9)` | `(0, 1.05, -0.65)` | `27` | Closer framing on Kitsune DJ while keeping upper booth/decks visible. |

WebGL resilience: `webglcontextlost` pauses rendering cleanly and `webglcontextrestored` triggers `resize()` + shader recompile.

---

## 3.1 Stylized Concert Set & R2 3D Assets (`src/engine/ConcertStageSet3D.ts`)

- **Modular Three.js + `animejs` set** matching Sketchfab reference `IMG_2288`–`IMG_2291` in 1M1 Spider-Verse dark obsidian/magenta/cyan/amber palette:
  - Overhead triangulated steel truss rig, vertical towers, and 6 moving-head fixtures with volumetric additive cones.
  - 19 pentagon marquee bulbs (9 upper arch + 5 per wing) pulsing via `animejs` `animate` + `stagger`.
  - Angled magenta/cyan wing panels with circuit-trace `CanvasTexture`s and ink edges.
  - Perspective-synced rear 2D LED waveform canvas (`z-index: 0`) so the Kitsune DJ avatar (`.vt-layer`, `z-index: 1`) is never occluded while preserving 3D camera parallax.
  - Elevated stepped stage platform (`STAGE_DECK_Y = -0.78`, `FLOOR_Y = -1.16`), 3-tier side risers, PA speaker stacks, floor wedge monitors, synth/keytar prop, crowd barricades, and animated checkerboard floor tiles.
  - Clean `dispose()` cancels all `animejs` handles, disposes GPU resources, and removes the rear LED canvas.
- **R2 `3d asset/` Inventory (bucket `vx-publish`, public domain `pub-a9b4b8a852d94fe6845433c2cd3b7be2.r2.dev`):**
  - Public listing disabled (`404`); inventoried via Cloudflare R2 REST API with zero secrets committed.
  - `3d asset/concert-stage.zip` (258,650 B) → `source/Concert Stage.fbx.fbx` (258,496 B, FBX v7400).
  - `3d asset/dj-turntable.zip` (26,074,752 B) → `source/Soundboard2.zip` → `Soundboard2.ply` (26,074,466 B — exceeds 15 MB OBS budget).
  - Neither object returns `Access-Control-Allow-Origin`, so the stage renders procedural Three.js + `animejs` geometry with an optional `loadExternalStageGlb()` `GLTFLoader` hook ready for future CORS-enabled `.glb` assets.

---

## 4. Motion & Static Porcelain Mask Rules

- **Lead Host (`team_blue_girl`)** uses **50 pre-keyed `768×768` RGBA static-mask Kitsune sprites**:
  - 25 base poses in `public/assets/packs/team_blue_kitsune_dj_spiderverse/`
  - 25 MINA genre-choreography frames in `public/assets/packs/kitsune_mina_genre/`
- **Legacy unmasked frames** in `public/assets/packs/team_blue_girl_spiderverse/` are **excluded** from `SPIDERVERSE_FRAME_URLS`.
- **Zero blinking (`idle_blink`) / zero mouth lip-sync** in any sequence.
- **Smooth musical cadence**: `genreActions.ts` allows sub-beat durations (`Math.max(0.25, step.beats)`), with 0.5-beat steps (~3.5–4.5 fps at typical BPM) across all 6 genres (`hiphop`, `rnb`, `afrobeats`, `amapiano`, `house`, `edm`).
- **Pose-swap settle**: `DjVtuberLayer.tsx` layers a decaying micro vertical/tilt impulse (`swapPulse`) onto the 12 fps stepped squash-and-stretch while keeping strictly one `.is-active` image visible (zero ghosting).

### 4.1 Action ↔ Turntable Control Events & Sequential MINA Order

Every `GenreActionSequence`, `GenreActionStep`, `DJ_CLIP_LIST` entry, and `ClipSample` carries a typed `turntableEvent: TurntableControlEvent` (`src/engine/spiderversePack.ts`, `src/engine/genreActions.ts`). `DjVtuberLayer.tsx` calls `stage.setActionControl(event)` whenever the active event changes, visibly driving the 3D crossfader, platter speed/scratch nudge, VU LED columns, and deck lighting in `TurntableStage3D.ts`.

| Canonical Scene ID | Genre | Source Timestamps | Frames / Pages | Primary `turntableEvent` | Frame Order (Chronological, No Ping-Pong) |
|---|---|---|---|---|---|
| `hiphop_bounce_scene_1` | `hiphop` | `15:11-15:27` | 24 / 4 | `platter_groove` | `f01 → f02 → f03 → mix_knobs_2 → f05 → idle_groove_2` |
| `hiphop_scratch_scene_2` | `hiphop` | `18:26-18:41` | 24 / 4 | `scratch_right` | `f01 → f02 → react_point_battle → scratch_right_1 → scratch_right_2 → mix_knobs_1 → scratch_left_1 → scratch_left_2` |
| `rnb_groove_scene_1` | `rnb` | `01:40-02:00` | 30 / 5 | `eq_sweep` | `f01 → f02 → f03 → f04 → f05 → f06` |
| `afro_amapiano_scene_1` | `amapiano` | `00:44-00:48 + 02:06-02:18` | 24 / 4 | `cue_headphones` | `f01 → f02 → f03 → f04 → f05 → f06` |
| `house_groove_scene_1` | `house` | `47:49-48:04` | 24 / 4 | `crossfader_cut` | `f01 → mix_knobs_2 → f03 → drop_build → hype_1 → f06` |
| `edm_peak_drop_scene_1` | `edm` | `53:14-53:28` | 24 / 4 | `nye_burst` | `f01 → f02 → f03 → f04 → nye_celebrate → hype_2` |

- **`TALK_CYCLE` sequential gesture flow (zero blinking, zero lip-sync):** `talk_mid` (`talk_hand_cue`) → `talk_open` (`talk_hand_cue`) → `talk_smile_open` (`talk_hand_cue`) → `mix_knobs_1` (`eq_sweep`) → `cue_headphones` (`cue_headphones`) → `talk_mid` (`talk_hand_cue`).
- **All 11 `TurntableControlEvent` values:** `platter_groove`, `eq_sweep`, `crossfader_cut`, `scratch_left`, `scratch_right`, `cue_headphones`, `drop_build`, `hype_cut`, `vinyl_swap`, `talk_hand_cue`, `nye_burst`.

---

## 5. Audio, Bot & Cross-Repo Sync

- **Audio (`src/engine/AudioVoiceEngine.ts`)**: Deck music + Fish Audio **Jen** TTS voice only. SFX bus is muted/no-op for Twitch DJ Program compliance.
- **Twitch Bot (`bot/twitch-bot.mjs`)**: Zero-dependency Node 22 IRCv3 WebSocket bot for `dezo_ck_`.
- **Cross-Repo Contract**: Polls `GET /api/live-stage/dezock`, mutates via `POST /api/live-stage/dezock` (`update_stage`, `twitch_vote`, `publish_song_battle`), synthesizes voice via `POST /api/live-stage/tts`.
- **Weighted Scoring**: `webPoints / webVoteWeight` recovers real web vote count so `optionScore = web * 5 + twitch * 1`.
