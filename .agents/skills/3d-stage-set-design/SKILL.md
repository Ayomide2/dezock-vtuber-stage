---
name: 3d-stage-set-design
description: Reusable guide for designing, asset-wiring, animating, and video-verifying stylized 60fps 16:9 Three.js + Anime.js v4.5 concert stages backed by Cloudflare R2 3D assets and OBS Browser Source invariants.
---

# 3D Stage Set Design Skill (`3d-stage-set-design`)

> Companion to [`live-3d-stage`](../live-3d-stage/SKILL.md), [`STAGE_ARCHITECTURE.md`](../../../STAGE_ARCHITECTURE.md), and [`STAGE_STRUCTURE_GRAPH.json`](../../../STAGE_STRUCTURE_GRAPH.json).

---

## 1. R2 3D Asset Pipeline (`3d asset` Prefix)

1. **Inventory & Discovery**
   - Probe the Cloudflare R2 public base URL (`https://pub-a9b4b8a852d94fe6845433c2cd3b7be2.r2.dev/3d%20asset`) and common index paths.
   - If public bucket listing is disabled, authenticate strictly via Cloudflare R2 credentials loaded into a temporary `chmod 600` file (deleted immediately via `trap`), never echoing or committing keys/tokens.
   - Record exact object key, byte size, MIME/format (`.glb`, `.gltf`, `.obj`, `.fbx`, `.hdr`, `.png`, `.jpg`), and public HTTPS URL.
2. **CORS Verification**
   - Verify `Access-Control-Allow-Origin` and `GET`/`HEAD` responses before wiring remote `.glb`/`.gltf` URLs directly into `GLTFLoader`.
   - If a bucket prefix lacks CORS headers or blocks cross-origin WebGL loads, either update the R2 bucket CORS policy or bundle lightweight assets (< 15 MB each) under `public/assets/3d/`.
3. **OBS 60fps Sizing & Budget**
   - Target lightweight assets (< 15 MB per `.glb`), compressed textures (≤ 1024px–2048px where possible), and low-to-moderate draw calls so Chromium/OBS maintains 60fps at 1920×1080.
   - Keep `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))` and avoid heavy real-time shadow map cascades on translucent beam cones.
4. **Resilient `GLTFLoader` + Procedural Fallback**
   - Wrap remote `.glb`/`.gltf` loading in `try/catch` / error callbacks with an explicit timeout.
   - Always build clean procedural Three.js stand-in geometry (truss rig, speaker cabinets, floor monitors, props) so the stage renders cleanly offline, under `?local=1`, or if an R2 asset fails to load.
   - **Never** bake R2 secrets, API tokens, or credentials into frontend bundles (`src/` or `vite.config.ts`).

### Current R2 `3d asset/` Baseline (`vx-publish`)
- Bucket domain: `pub-a9b4b8a852d94fe6845433c2cd3b7be2.r2.dev` (public listing disabled; listed via CF R2 REST API).
- `3d asset/concert-stage.zip` (258,650 B) → `source/Concert Stage.fbx.fbx` (258,496 B, FBX v7400).
- `3d asset/dj-turntable.zip` (26,074,752 B) → `source/Soundboard2.zip` → `Soundboard2.ply` (26,074,466 B — exceeds 15 MB OBS budget).
- **CORS status:** No `Access-Control-Allow-Origin` header on either object, and both are `.zip`-wrapped. Use procedural Three.js + `animejs` geometry by default and reserve `loadExternalStageGlb()` in `ConcertStageSet3D.ts` for future CORS-enabled `.glb` assets.

---

## 2. Stylized Concert Set Design (Three.js + Anime.js v4.5)

Build modular set geometry in `src/engine/ConcertStageSet3D.ts`, mounted by `src/engine/TurntableStage3D.ts`.

### Key Visual Modules
- **Overhead Steel Truss Rig:** Box/triangular truss beams spanned between vertical corner towers using merged/instanced struts so draw calls stay low.
- **Volumetric Sweeping Spotlights:** Truss-mounted fixture heads with additive translucent cone beams (`depthWrite: false`, `THREE.AdditiveBlending`). Sweep angles smoothly using `animejs` (`animate`) driven by energy phase/mood.
- **Wide Center-Stage LED Screen:** Curved or framed plane textured by a live `CanvasTexture` waveform visualizer (beat-reactive vertical bars, high-contrast amber/magenta/cyan palette) redrawn cleanly with `texture.needsUpdate = true`.
- **Angled Wing Panels:** Twin pairs of canted magenta/cyan geometric panels flanking the LED screen with diagonal neon rail accents.
- **Marquee Pentagon Bulbs:** Row of emissive 5-sided bulbs arching across the top of the LED screen and stepping down beside the wing panels; pulse intensity in wave order with `animejs` `stagger(...)`.
- **Elevated Stepped Stage Platform:** Dark obsidian/violet plinth, magenta fascia riser, warm amber/peach top edge, plus tiered left/right side risers framing the central DJ booth.
- **Speaker Stacks & Stage Props:** Dual-woofer speaker cabinets on tall stands (left/right), inner stage monitors, angled wedge monitors flanking the booth, and low-poly props (or loaded R2 `.glb` models with procedural fallbacks).
- **Animated Floor Tiles:** Scattered obsidian/violet tiles in front of the stage platform that gently rise/glow on the beat using `animejs` (`animate`, `stagger`).

### Camera Preset Guarantees (`TurntableStage3D.ts`)
| Preset | Framing Contract |
|---|---|
| `booth_wide` | Full dual turntables, mixer, laptop, waist-up Kitsune DJ, surrounding concert set, **and full front `1M1` neon booth logo uncropped above the bottom frame edge**. |
| `turntable_macro` | Close-up on spinning platter, tonearm & blueprint vinyl swap, **with vinyl label track title clear of the chrome spindle**. |
| `host_closeup` | Tight waist-up framing on the static-mask Kitsune DJ while keeping upper booth/decks visible. |

---

## 3. Reference-Image-to-Stage Workflow (`IMG_2288`–`IMG_2291`)

When adapting a 3D reference capture (e.g., Sketchfab concert stage screenshots `IMG_2288.png`–`IMG_2291.png`) to the 1M1 Spider-Verse dark vibe:

1. **Multi-Angle Decomposition:** Inspect every reference view before coding:
   - `IMG_2288` / `IMG_2289` (front elevation): Overall width, symmetric truss span, LED-to-wing-panel ratio, centered booth pedestal, floor-tile rhythm.
   - `IMG_2290` (right 3/4 side view): Stage platform step depth, truss tower placement behind/beside speakers, drum/guitar riser separation, wedge monitor angle.
   - `IMG_2291` (elevated left 3/4 view): Overhead truss bracing, spotlight hang depth, wing-panel rake angle, outer speaker stand clearance.
2. **Palette Translation:** Keep the iconic geometric silhouettes while adapting the bright sky-blue viewport into 1M1's dark obsidian/midnight studio aesthetic with neon magenta (`#ff2e93` / `#d946ef`), cyan (`#22d3ee`), and warm amber (`#f59e0b` / `#de8435`) accents.
3. **Host Sightline Protection:** Never block the central Kitsune DJ silhouette (`.vt-layer`, `z-index: 1`) or the 3D booth deck (`.stage-canvas`, `z-index: 2`) with truss poles, beam cones, or foreground props. Keep the LED screen behind and slightly above the DJ booth so the character pops cleanly.
4. **Incremental Build & Modularity:** Keep concert set geometry isolated inside `ConcertStageSet3D.ts` with clean `update(dt, beatPhase, energy, mood)` and `dispose()` methods so `TurntableStage3D.ts` stays focused on decks, vinyl swap, camera presets, and WebGL lifecycle.

---

## 4. Full-Frame Video Inspection Workflow (NOT Just Stills)

Static screenshots cannot catch choppy frame cadence, flickering z-fighting, broken `animejs` loops, audio-reactive stalls, or jarring camera transitions. Always verify animated changes with a **real full-frame H.264 `.mp4` capture**:

1. **Build & Check First**
   ```bash
   npm run test:structure && npm run typecheck && npm run build && node --check bot/twitch-bot.mjs
   ```
2. **Serve `dist/` Locally**
   - Bind strictly to `127.0.0.1:4173` (e.g., `npx vite preview --host 127.0.0.1 --port 4173`) and tear it down cleanly after capture.
3. **Headless Chrome + SwiftShader WebGL + Playwright Capture**
   - Launch `/usr/bin/google-chrome` with SwiftShader flags enabled for WebGL inside headless Linux.
   - Open `/?demo=1&obs=1&local=1` at `1280×720` (16:9).
   - Record a continuous **10–14 second** sequence showing:
     - Multi-frame static-mask Kitsune DJ choreography.
     - Live LED waveform animation, sweeping truss spotlights, pulsing marquee bulbs, animated floor tiles, and spinning turntables.
     - Triggered 5× Web Vote shoutout + `DROP_HYPE` reaction.
     - Smooth camera preset transitions (`booth_wide` -> `host_closeup` -> `turntable_macro` -> `booth_wide`).
   - Prefer frame-by-frame PNG capture at a steady tick or Playwright `record_video_dir`, then encode to streaming-safe MP4:
     ```bash
     ffmpeg -y -i input.webm -c:v libx264 -pix_fmt yuv420p -movflags +faststart dezock_stream_preview.mp4
     ```
4. **Verify Artifacts & Runtime Health**
   - Run `ffprobe` to confirm non-zero size, resolution (`1280×720`), codec (`h264`), fps, and duration (10–14s).
   - Inspect extracted verification frames (`view_file`) solely to confirm what is in the video (full `1M1` booth logo in `booth_wide`, clear vinyl title in `turntable_macro`, masked Kitsune DJ).
   - Confirm **0 JS page errors**, **0 unmasked frames**, and **0 `idle_blink` frames**.

---

## 5. Non-Negotiable Stage Invariants

- **Static Porcelain Kitsune Mask:** Lead host uses only the 50 pre-keyed static-mask sprites (`team_blue_kitsune_dj_spiderverse/` + `kitsune_mina_genre/`). Zero `idle_blink` steps and zero unmasked `team_blue_girl_spiderverse/` references.
- **Sub-Beat Motion Cadence:** Keep `genreActions.ts` step durations `<= 1.0` beat (0.5-beat cadence enabled) with a single `.is-active` frame in `DjVtuberLayer.tsx`.
- **Deterministic `z-index` Stack (`src/styles/stage.css`):**
  - `.concert-backdrop-wrap: 0`
  - `.vt-layer: 1`
  - `.stage-canvas: 2`
  - `.concert-foreground: 3`
  - `.spiderverse-halftone: 4`
  - `.hud: 10`
  - `.audio-gate: 20`
  - `.shatter-root: 40`
- **WebGL Recovery:** Keep `webglcontextlost`, `webglcontextrestored`, and `this.contextLost` guards in `TurntableStage3D.ts`.
- **Action ↔ Turntable Control Event Tagging & Sequential Order:** Every `GenreActionSequence`, `GenreActionStep`, `DJ_CLIP_LIST` entry, and `ClipSample` must declare a valid `turntableEvent: TurntableControlEvent` (`platter_groove`, `eq_sweep`, `crossfader_cut`, `scratch_left`, `scratch_right`, `cue_headphones`, `drop_build`, `hype_cut`, `vinyl_swap`, `talk_hand_cue`, `nye_burst`). `DjVtuberLayer.tsx` must invoke `stage.setActionControl(event)` so the 3D crossfader, platters, VU bars, and deck lights react in sync. All 6 canonical MINA scenes and `TALK_CYCLE` must play strictly chronologically without backward ping-pong jumps.
- **Audio & Secret Hygiene:** Deck music + Fish Audio Jen TTS only (zero SFX on master bus). Zero secrets/tokens committed or bundled in `dist/`.
