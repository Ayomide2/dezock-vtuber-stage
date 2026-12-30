# dezo_ck_ 3D VTuber Stage & NYE 2027 Party

Welcome to the `dezo_ck_` VTuber Live Stage repository! Powered by Three.js, Anime.js, and 1m1 Stories.

- **Twitch Channel**: https://www.twitch.tv/dezo_ck_
- **1M1 5× Voting Page**: https://1m1stories.com/c/dezock

## Live Production (Cloudflare Pages)
- **Stage**: https://dezock-vtuber-stage.pages.dev/ (OBS: `/?obs=1` hides the audio-start pill)
- **Producer Control Deck**: https://dezock-vtuber-stage.pages.dev/control
- **NYE 2027 Time-Unlocking Flowchart**: https://dezock-vtuber-stage.pages.dev/playlist
- Default venue is the **NYE 2027 Split-Flap Terminal** (`?venue=split_flap_terminal`); `concert_stage` and `midnight_rooftop` remain swappable. See `COLLAB_MILESTONES_CHECKLIST.md` for the takeover checklist.

## OBS Browser Source & Producer Control Deck Setup
- **OBS Stage URL**: `/?obs=1` (1920x1080, 60fps, 16:9)
- **Producer Control Deck URL**: `/control` (Speak as Kitsune via Jen Fish Audio TTS, Genre-Mapped DJ Moves, Venue Shatter, 5-Min Battle controls; raw token/log/demo tools tucked under Advanced / Settings)
- **Demo Mode URL**: `/?demo=1` (Trickles simulated real-time votes for testing)
- **Strict Broadcast Audio Rule**: Only **Character Voice (Jen Fish Audio TTS)** and **Music** (smooth equal-power Deck A ↔ Deck B crossfades with voice ducking) are sent to Twitch. Zero SFX pads, risers, horns, or scratch synths play on master output.
- **Static Mask Rule**: The porcelain Kitsune mask is static — zero facial expression switching and zero lip-sync. Speaking drives calm hand-gesture `TALK_CYCLE`, and idle/groove drives genre-matched MINA choreography.

## Environment Variables (`.env.example`)
- **Backend / Twitch Bot**: `TWITCH_BOT_USERNAME` (`dezo_ck_bot`), `TWITCH_OAUTH_TOKEN`, `TWITCH_CHANNEL` (`dezo_ck_`), `M1_API_BASE`, `M1_MCP_TOKEN`, `POLL_LINK_INTERVAL_MS`.
- **Frontend Vite Stage**: `VITE_M1_API_BASE`, `VITE_M1_MCP_TOKEN`, `VITE_EPIDEMIC_STREAM_URL`, `VITE_EPIDEMIC_VOICE_URL`, `VITE_FISH_AUDIO_URL`.

## Critical Recording Checklist (Twitch DJ Program)
> [!IMPORTANT]
> Twitch DJ Program rules **disable VODs and Highlights** for music streaming! Ensure you run a local split-track screen and microphone recording (e.g., OBS local recording with separate audio tracks) so you preserve your full performance archive.

## Running the Twitch Bot
```bash
node bot/twitch-bot.mjs
```
