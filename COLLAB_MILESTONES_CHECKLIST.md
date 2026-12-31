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
- [x] **Milestone 12**: Live OBS Browser Source dry run & end-to-end voting simulation passed on production (Dec 31, 2026 UTC): fixed `liveApi.ts` default `REMOTE_URL` + `activePoll`/`stage` sync + added `.env.production`; verified `HTTP 200` on all 5 routes, live DB Ep. 1 sync (`In Da Club` vs `Not Like Us`), Fish Audio Jen TTS proxy (`200`, `audio/mpeg`, `82 KB`, `s2.1-pro-free`, CORS credentials), `update_stage` POST→GET→reset round-trip (`200`), and `1920×1080` Playwright captures (`?obs=1`, `/?demo=1&obs=1`, `/control`).

## Live production URLs (Cloudflare Pages, HTTPS)
- Stage (OBS source): https://dezock-vtuber-stage.pages.dev/
- Clean OBS mode: https://dezock-vtuber-stage.pages.dev/?obs=1
- Host Control Deck: https://dezock-vtuber-stage.pages.dev/control
- Playlist flowchart: https://dezock-vtuber-stage.pages.dev/playlist
- Demo votes: https://dezock-vtuber-stage.pages.dev/?demo=1

## Twitch DJ Program clearance flags
26 of 30 slots are `twitch_dj_catalog` (major/indie labels in the Twitch DJ Program — live-only, mute the VOD track). **4 tracks are `verify_twitch_catalog`** and must be checked in Twitch's catalog before going live (or swapped): `#10 Tanzania`, `#11 Abalele`, `#16 Move`, `#23 Mnike`. See `docs/artist_verification_checklist_updated.csv`.

## Collaborator takeover checklist
1. `npm ci && npm run typecheck && npm run build`; local dev `npm run dev`.
2. In OBS add a Browser Source: `https://dezock-vtuber-stage.pages.dev/?obs=1`, 1920x1080, 60fps; keep "Control audio via OBS" on and record local split tracks (VODs are disabled under the DJ Program).
3. Open `/control` on the host machine; the host voice uses `https://1m1stories.com/api/live-stage/tts` (Fish Audio Jen). **No secret is baked into the frontend bundle**: authenticate by opening `/control#token=<M1_MCP_TOKEN or m1_live_...>` once (stored in `localStorage`, stripped from the URL) or sign in as founder on 1m1stories.com (cookie auth via CORS credentials).
4. Redeploy: `npm run build && npx wrangler pages deploy dist --project-name dezock-vtuber-stage --branch main` (needs `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN`; never commit them).
5. Redeploy build flag: `VITE_M1_API_BASE=https://1m1stories.com npm run build` (never bake a token in).
6. Twitch audio rule: do not re-add SFX to the master bus — only deck music + Jen voice. Time-unlocking data lives in `public/tracks/playlist_flowchart.json` (keep the 1m1stories mirror in sync); MINA genre action frames go in `/assets/packs/kitsune_mina_genre/`.
7. Before 10:00 PM EST: verify the remaining `verify_twitch_catalog` tracks, test `/?demo=1`, confirm `/control` shows `Fish Audio · Jen`.
