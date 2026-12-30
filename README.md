# Dezock 3D VTuber Stage & NYE 2027 Party

Welcome to the Dezock VTuber Live Stage repository! Powered by Three.js, Anime.js, and 1m1 Stories.

## Live Production (Cloudflare Pages)
- **Stage**: https://dezock-vtuber-stage.pages.dev/ (OBS: `/?obs=1` hides the audio-start pill)
- **Control Deck**: https://dezock-vtuber-stage.pages.dev/control
- **NYE 2027 Playlist Flowchart**: https://dezock-vtuber-stage.pages.dev/playlist
- Default venue is the **NYE 2027 Split-Flap Terminal** (`?venue=split_flap_terminal`); `concert_stage` and `midnight_rooftop` remain swappable. See `COLLAB_MILESTONES_CHECKLIST.md` for the takeover checklist.

## OBS Browser Source & Control Deck Setup
- **OBS Stage URL**: `/` (1920x1080, 60fps, 16:9)
- **Control Deck URL**: `/control` (Live Host Text Box, VTuber Expression Pad, 5-Min Auto-Poll Loop, 5x Power Vote metrics)
- **Demo Mode URL**: `/?demo=1` (Trickles simulated real-time votes for testing)
- **Audio**: Control Audio via OBS (or monitor off for browser source).

## Environment Variables (`.env.example`)
- **Backend / Twitch Bot**: `TWITCH_BOT_USERNAME`, `TWITCH_OAUTH_TOKEN`, `TWITCH_CHANNEL`, `M1_API_BASE`, `M1_MCP_TOKEN`, `POLL_LINK_INTERVAL_MS`.
- **Frontend Vite Stage**: `VITE_M1_API_BASE`, `VITE_M1_MCP_TOKEN`, `VITE_EPIDEMIC_STREAM_URL`, `VITE_EPIDEMIC_VOICE_URL`, `VITE_FISH_AUDIO_URL`.

## Critical Recording Checklist (Twitch DJ Program)
> [!IMPORTANT]
> Twitch DJ Program rules **disable VODs and Highlights** for music streaming! Ensure you run a local split-track screen and microphone recording (e.g., OBS local recording with separate audio tracks) so you preserve your full performance archive.

## Running the Twitch Bot
```bash
node bot/twitch-bot.mjs
```
