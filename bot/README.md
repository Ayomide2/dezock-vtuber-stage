# Dezock Twitch Bot

Zero-dependency Node 22 native WebSocket Twitch IRC bot designed to run alongside OBS for the Dezock Vtuber Live Stage (`https://1m1stories.com/c/dezock`).

## Features
- Connects to Twitch IRC (`wss://irc-ws.chat.twitch.tv:443`).
- Listens for chat votes (`!vote 1`, `!vote 2`, `!vote a`, `!vote b`) and securely posts them to the 1m1 Stories live stage API.
- Automatically polls active song battles and posts clickable 5× power voting links in chat.
- Supports chat commands: `!nowplaying`, `!1m1`, and `!countdown` with rate-limiting.

## Environment Variables
- `TWITCH_BOT_USERNAME`: Twitch bot account username.
- `TWITCH_OAUTH_TOKEN`: Twitch OAuth token (`oauth:...`).
- `TWITCH_CHANNEL`: Twitch channel name (default: `dezock`).
- `M1_API_BASE`: 1m1 Stories API base URL (default: `https://1m1stories.com`).
- `M1_MCP_TOKEN`: MCP bearer token for secure API calls.
- `POLL_LINK_INTERVAL_MS`: Interval for polling active song battles (default: `300000` / 5 min).

## Running
```bash
node bot/twitch-bot.mjs
```
