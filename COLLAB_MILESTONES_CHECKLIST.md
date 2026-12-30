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
- [x] **Milestone 9**: DJ transition/bridging engine (dual-deck HPF/LPF sweeps + equal-power crossfade, 8-cue Drive-sourced SFX pack in `public/sfx/` with procedural fallbacks, `/control` SFX pads).
- [x] **Milestone 10**: Host voice via 1m1stories.com Fish Audio **Jen** TTS proxy (`POST /api/live-stage/tts`, founder/Pro/`M1_MCP_TOKEN` auth; falls back to `VITE_FISH_AUDIO_URL` -> Web Speech). Founder-only R2 vault at `/api/live-stage/r2` (`dezock-stage/` prefix).
- [x] **Milestone 11**: Production deploy on Cloudflare Pages (SPA routing) — see live URLs below.
- [ ] **Milestone 12**: Live OBS Browser Source dry run & end-to-end voting simulation on the production URL (run before 5 PM).

## Live production URLs (Cloudflare Pages, HTTPS)
- Stage (OBS source): https://dezock-vtuber-stage.pages.dev/
- Clean OBS mode: https://dezock-vtuber-stage.pages.dev/?obs=1
- Host Control Deck: https://dezock-vtuber-stage.pages.dev/control
- Playlist flowchart: https://dezock-vtuber-stage.pages.dev/playlist
- Demo votes: https://dezock-vtuber-stage.pages.dev/?demo=1

## Twitch DJ Program clearance flags
24 tracks are `twitch_dj_catalog` (major/indie labels in the Twitch DJ Program — live-only, mute the VOD track). **4 tracks are `verify_twitch_catalog`** and must be checked in Twitch's catalog before going live (or swapped): `#10 Tanzania`, `#11 Abalele`, `#16 Move`, `#24 Mnike`.

## Collaborator takeover checklist
1. `npm ci && npm run typecheck && npm run build`; local dev `npm run dev`.
2. In OBS add a Browser Source: `https://dezock-vtuber-stage.pages.dev/?obs=1`, 1920x1080, 60fps; keep "Control audio via OBS" on and record local split tracks (VODs are disabled under the DJ Program).
3. Open `/control` on the host machine; the host voice uses `https://1m1stories.com/api/live-stage/tts` (Fish Audio Jen). **No secret is baked into the frontend bundle**: authenticate by opening `/control#token=<M1_MCP_TOKEN or m1_live_...>` once (stored in `localStorage`, stripped from the URL) or sign in as founder on 1m1stories.com (cookie auth via CORS credentials).
4. Redeploy: `npm run build && npx wrangler pages deploy dist --project-name dezock-vtuber-stage --branch main` (needs `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN`; never commit them).
5. Before 5 PM: verify the 4 `verify_twitch_catalog` tracks, test `/?demo=1`, confirm `/control` shows `Fish Audio · Jen`.
