# Dezock VTuber Stage - Collaboration Milestones Checklist

Matching `1m1stories-web` collaboration workflow:

- [x] **Milestone 1**: Project Scaffolding & Architecture setup (`stage-3d-app` & `stage-bot-skills`).
- [x] **Milestone 2**: Persona definition (`persona/dj_persona.json`), NYE 2027 script (`persona/nye_2027_script.json`), and curated playlist (`public/tracks/playlist.json`).
- [x] **Milestone 3**: Zero-dependency Node 22 Twitch chat bot (`bot/twitch-bot.mjs`) with voting and command handlers.
- [x] **Milestone 4**: Agent skills (`dj-curation`, `live-3d-stage`) and comprehensive README / environment docs.
- [x] **Milestone 5**: Static-mask Team Blue Kitsune DJ (25-state Spider-Verse pack, auto-choreography, zero ghosting).
- [x] **Milestone 6**: NYE 2027 **Split-Flap Terminal** venue (`?venue=split_flap_terminal`, default) with `DEPARTING 2026` / `ARRIVING 2027` boards, live city-midnight checkpoints, snowfall, and golden fireworks gated strictly to `00:00`.
- [x] **Milestone 7**: `?obs=1` / `?autoplay=1` clean OBS mode (hides the `Click to start audio` pill).
- [x] **Milestone 8**: 28-track NYE 2027 playlist (4 energy phases, BPM/Camelot ±1 flow, bridge notes) + `/playlist` flowchart page (`public/tracks/playlist_flowchart.json`).
- [x] **Milestone 9**: DJ transition/bridging engine (dual-deck HPF/LPF sweeps + equal-power crossfade). *Superseded by Milestone 15: the SFX pack/pads no longer reach the master output.*
- [x] **Milestone 10**: Host voice via 1m1stories.com Fish Audio **Jen** TTS proxy (`POST /api/live-stage/tts`, founder/Pro/`M1_MCP_TOKEN` auth; falls back to `VITE_FISH_AUDIO_URL` -> Web Speech). Founder-only R2 vault at `/api/live-stage/r2` (`dezock-stage/` prefix).
- [x] **Milestone 11**: Production deploy on Cloudflare Pages (SPA routing) — see live URLs below.
- [x] **Milestone 13**: Twitch handle fixed to **`dezo_ck_`** (`https://www.twitch.tv/dezo_ck_`) across the stage bot (`TWITCH_CHANNEL`), README, `.env.example`, `/control` + `/playlist` links, and the `1m1stories.com/c/dezock` Twitch embed (`channel=dezo_ck_`, parents `1m1stories.com`/`www.1m1stories.com`). No stale `twitch.tv/dezock` references remain.
- [x] **Milestone 14**: MINA *Playgrnd Series* audio spine (7 timestamped chapters) + **time-unlocking branching flowchart** (`playlist_flowchart.json` v2.1, 30 slots, `playlist.json`): slots unlock by wall clock (`Date.now() >= Date.parse(unlockAtIso)`) from **10:00 PM EST Dec 30 2026** (`2026-12-31T03:00:00Z`) through the **12:00 AM EST NYE 2027 drop**; every slot carries a 5x A/B vote branch. Mirrored to `1m1stories-web/public/data/dezock_playlist_flowchart.json`.
- [x] **Milestone 15**: **Voice + music only on Twitch audio.** `AudioVoiceEngine` master carries only deck music (equal-power A/B crossfade) and Fish Audio **Jen** voice (music ducking). The SFX bus, manifest loading and all airhorn/riser/crowd/vinyl-brake/braam synths were removed; `playSfx`/`loadSfxManifest` are silent no-ops.
- [x] **Milestone 16**: MINA long-hold **genre action pack** spec (`src/engine/genreActions.ts`, 6 open-format scenes across Hip-Hop, R&B, Afrobeats/Amapiano, House & EDM) with static-mask Nano Banana prompts and drop-in pack path `/assets/packs/kitsune_mina_genre/<actionId>/`. Batch 1 (`amapiano_action_1` & `rnb_action_1`, 12 keyed `768×768` RGBA frames) shipped in `6bd67d6`.
- [x] **Milestone 17**: Clean **Producer Control Deck** (`/control`: Speak as Kitsune with 1-click Launch Script & 26 reusable lines `ff29098`, DJ moves & venue shatter, 5-min battle controls, setlist) and 1m1stories **Studio Live DJ Console** + canonical flagship `/c/dezock` page (all 11 bespoke Batch 1 `channel_assets/`, Twitch `@dezo_ck_` embed, 5× voting panel, clock-unlocking flowchart).
- [x] **Milestone 18**: **`hiphop_bounce_scene_1`** (`4/6` bespoke keyed `768×768` RGBA frames: `f01, f02, f03, f05` + `2` base blend poses; `f04, f06` optional top-off via `kitsune_remaining_11_frames_kit.zip`).
- [x] **Milestone 19**: **`hiphop_scratch_scene_2`** (`2/6` bespoke keyed `768×768` RGBA frames: `f01, f02` + `4` base blend poses; `f03–f06` optional top-off via `kitsune_remaining_11_frames_kit.zip`).
- [x] **Milestone 20**: **`house_groove_scene_1`** (`3/6` bespoke keyed `768×768` RGBA frames: `f01, f03, f06` + `3` base blend poses; `f02, f04, f05` optional top-off via `kitsune_remaining_11_frames_kit.zip`).
- [x] **Milestone 21**: **`edm_peak_drop_scene_1`** (`4/6` bespoke keyed `768×768` RGBA frames: `f01–f04` + `2` base blend poses; `f05, f06` optional top-off via `kitsune_remaining_11_frames_kit.zip`). **50 total preloaded static-mask Kitsune sprites live across all 6 open-format genres!**
- [x] **Milestone 22**: Live Stage Command Mapping + Credentialed CORS + Venue Return Shatter (`postCommand` now sends schema-valid `update_stage` payloads; `postLive` uses `credentials: 'include'`; `venueChangedAt` lets the stage shatter back to `split_flap_terminal` and repeat venue switches; local-only commands are never POSTed).
- [x] **Milestone 23**: Twitch Chat Bot Node 22 + IRCv3 + `activePoll` Choice-ID Sync (global `WebSocket`, `@tags` parsing for `user-id`, `!vote 1|2|A|B` mapped to real `activePoll.choices[i].id` + `episodeId: activePoll.id`, `!nowplaying` from `stage.currentTrack`).
- [x] **Milestone 24**: Exact 5x Web Vote Weight Normalization + Cross-Repo Graphify Contract Matrix (`webPoints / webVoteWeight` = web vote count, so `optionScore` = web×5 + twitch×1: 1 web + 1 twitch = 6, never 26).
- [x] **Milestone 25**: Smooth Multi-Frame Mina Motion, 3D Turntable Stacking & Graphify Routing (`genreActions.ts` sub-beat `0.5`-beat cadence removing the `>= 1` beat clamp; `spiderversePack.ts` tighter `IDLE_GROOVE`/`TALK_CYCLE`/`DROP_HYPE`/`NYE_CELEBRATE` loops strictly preserving the static porcelain Kitsune mask; `DjVtuberLayer.tsx` decaying pose-swap micro-bounce with single `.is-active` frame; explicit deterministic `z-index` stacking + `webglcontextlost`/`webglcontextrestored` recovery + `host_closeup` booth framing; added `STAGE_STRUCTURE_GRAPH.json`, `STAGE_ARCHITECTURE.md`, `AGENTS.md`, `CLAUDE.md`, `.agents/rules/architecture-routing.md`, and `scripts/check_stage_structure.py`).
- [x] **Milestone 26**: 3D Concert Stage Set Redesign (`ConcertStageSet3D.ts`), R2 `3d asset/` Audit & `3d-stage-set-design` Skill (inventoried R2 bucket `vx-publish` `3d asset/`: `concert-stage.zip` → `Concert Stage.fbx.fbx` 258 KB & `dj-turntable.zip` → `Soundboard2.ply` 24.87 MB, confirmed no `Access-Control-Allow-Origin` header so procedural Three.js + `animejs` geometry with optional `loadExternalStageGlb()` hook is used; added overhead truss rig, 6 sweeping volumetric spotlights, 19 pulsing pentagon marquee bulbs, angled magenta/cyan wing panels, perspective-synced rear 2D LED waveform canvas at `z-index: 0`, elevated stepped platform with 3-tier risers, speaker stacks, floor wedges, props & pulsing floor tiles matching `IMG_2288`–`IMG_2291`; framed `booth_wide` `(0, 1.52, 9.6)` so the full `1M1` neon booth logo stays uncropped and shifted `drawLabel()` text clear of the vinyl spindle in `turntable_macro`; added `.agents/skills/3d-stage-set-design/SKILL.md` and updated architecture graph & structure checker).
- [x] **Milestone 27**: Action ↔ 3D Turntable/Mixer Control Event Contract & Sequential MINA Frame Order (exported 11-event `TurntableControlEvent` union in `spiderversePack.ts`, tagged all 14 `DJ_CLIP_LIST` clips + `ClipSample` + all 6 canonical MINA scenes & steps in `genreActions.ts`; removed all trailing reverse ping-pong jumps and upgraded `TALK_CYCLE` to sequential masked-DJ hand-cue flow; wired live `TurntableStage3D.setActionControl(event)` from `DjVtuberLayer.tsx` driving the 3D crossfader, platter speed/scratch nudge, VU LEDs & deck lighting; locked invariant #8 in `AGENTS.md`, `STAGE_ARCHITECTURE.md`, `STAGE_STRUCTURE_GRAPH.json`, `.agents/skills/3d-stage-set-design/SKILL.md`, and `scripts/check_stage_structure.py`).
- [x] **Milestone 12**: Live OBS Browser Source dry run & end-to-end voting simulation passed on production (Dec 31, 2026 UTC): fixed `liveApi.ts` default `REMOTE_URL` + `activePoll`/`stage` sync + added `.env.production`; verified `HTTP 200` on all 5 routes, live DB Ep. 1 sync (`In Da Club` vs `Not Like Us`), Fish Audio Jen TTS proxy (`200`, `audio/mpeg`, `82 KB`, `s2.1-pro-free`, CORS credentials), `update_stage` POST→GET→reset round-trip (`200`), and `1920×1080` Playwright captures (`?obs=1`, `/?demo=1&obs=1`, `/control`).

## Live production URLs (Cloudflare Pages, HTTPS)
- Stage (OBS source): https://dezock-vtuber-stage.pages.dev/
- Clean OBS mode: https://dezock-vtuber-stage.pages.dev/?obs=1
- Host Control Deck: https://dezock-vtuber-stage.pages.dev/control
- Playlist flowchart: https://dezock-vtuber-stage.pages.dev/playlist
- Demo votes: https://dezock-vtuber-stage.pages.dev/?demo=1

## Twitch DJ Program clearance flags
The playlist is now the open-format `public/tracks/playlist_flowchart.json` v2.1 (Afro-House / open-format, 30 slots). The old "26 of 30 / 4 `verify_twitch_catalog`" counts are stale: before the stream, re-check every slot flagged `verify_twitch_catalog` against `docs/artist_verification_checklist_updated.csv` and swap any that are not in Twitch's DJ Program catalog (live-only, mute the VOD track).

## Cross-Repo Contract & Vote-Weight Rule
- 1m1stories-web is the source of truth for `GET/POST /api/live-stage/dezock` (`activePoll { id, choices[{ id, label, webVotes, webPoints, webVoteCount, twitchVotes }] }`, `stage { currentTrack, hostMessage, activeHost, ... }`, `webVoteWeight: 5`).
- `webPoints` already = web votes × 5 (incl. simulated). Stage divides by `webVoteWeight` to get a vote count, then `optionScore` re-applies ×5 for web and ×1 for Twitch. Never multiply `webPoints` again.
- Stage → API commands must be `{ action: 'update_stage', ... }` with schema fields only (`hostMessage/hostMood`, `currentTrack.{lastBoothAction,command,venue,*At}`, `activeHost`, `cameraPreset`, `isLoopActive`). Twitch votes use the real Prisma choice id + `episodeId = activePoll.id`.
- Keep the 1m1stories `playlist_flowchart.json` mirror in sync with this repo.

## 10:00 PM EST Go-Live Pre-Flight Runbook
1. `npm ci && npm run typecheck && npm run build`; `node --check bot/twitch-bot.mjs`.
2. Verify `docs/artist_verification_checklist_updated.csv` flagged tracks against Twitch DJ catalog.
3. Open `/control#token=...` once; confirm `Fish Audio · Jen`; send a Speak line and confirm it appears on `?obs=1` (via `update_stage`).
4. Test venue shatter to `concert_stage` and back to `split_flap_terminal`.
5. Start the bot (Node 22: `TWITCH_OAUTH_TOKEN=... node bot/twitch-bot.mjs`); confirm battle announce, `!vote 1`, `!nowplaying`.
6. Cast 1 web + 1 Twitch vote: HUD must show 6 pts (W1 T1), not 26.
7. OBS Browser Source `?obs=1` 1920x1080@60, SFX stay off, `/?demo=1` sanity check.

## Collaborator takeover checklist
1. `npm ci && npm run typecheck && npm run build`; local dev `npm run dev`.
2. In OBS add a Browser Source: `https://dezock-vtuber-stage.pages.dev/?obs=1`, 1920x1080, 60fps; keep "Control audio via OBS" on and record local split tracks (VODs are disabled under the DJ Program).
3. Open `/control` on the host machine; the host voice uses `https://1m1stories.com/api/live-stage/tts` (Fish Audio Jen). **No secret is baked into the frontend bundle**: authenticate by opening `/control#token=<M1_MCP_TOKEN or m1_live_...>` once (stored in `localStorage`, stripped from the URL) or sign in as founder on 1m1stories.com (cookie auth via CORS credentials).
4. Redeploy: `npm run build && npx wrangler pages deploy dist --project-name dezock-vtuber-stage --branch main` (needs `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN`; never commit them).
5. Redeploy build flag: `VITE_M1_API_BASE=https://1m1stories.com npm run build` (never bake a token in).
6. Twitch audio rule: do not re-add SFX to the master bus — only deck music + Jen voice. Time-unlocking data lives in `public/tracks/playlist_flowchart.json` (keep the 1m1stories mirror in sync); MINA genre action frames go in `/assets/packs/kitsune_mina_genre/`.
7. Before 10:00 PM EST: run the Go-Live Pre-Flight Runbook above (check `docs/artist_verification_checklist_updated.csv`), test `/?demo=1`, confirm `/control` shows `Fish Audio · Jen`.
