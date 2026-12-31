import http from 'node:http';
import https from 'node:https';

const TWITCH_CHANNEL = process.env.TWITCH_CHANNEL || 're_kitsune';
const TWITCH_BOT_USERNAME = process.env.TWITCH_BOT_USERNAME || 're_kitsune_bot';
const TWITCH_OAUTH_TOKEN = process.env.TWITCH_OAUTH_TOKEN || 'oauth:anonymous';
const M1_API_BASE = process.env.M1_API_BASE || 'https://1m1stories.com';
const M1_MCP_TOKEN = process.env.M1_MCP_TOKEN || '';
const POLL_LINK_INTERVAL_MS = parseInt(process.env.POLL_LINK_INTERVAL_MS || '300000', 10);

console.log(`[TwitchBot] Starting bot for channel #${TWITCH_CHANNEL} as ${TWITCH_BOT_USERNAME}...`);

let ws = null;
let currentActiveEpisode = null;
let lastPostedEpisodeId = null;
let lastCurrentTrack = null;
let lastCommandTimes = new Map();

function connectTwitch() {
  ws = new WebSocket('wss://irc-ws.chat.twitch.tv:443');

  ws.addEventListener('open', () => {
    console.log('[TwitchBot] Connected to Twitch IRC WebSocket');
    ws.send(`CAP REQ :twitch.tv/tags twitch.tv/commands`);
    ws.send(`PASS ${TWITCH_OAUTH_TOKEN}`);
    ws.send(`NICK ${TWITCH_BOT_USERNAME}`);
    ws.send(`JOIN #${TWITCH_CHANNEL}`);
  });

  ws.addEventListener('message', (event) => {
    const text = String(event.data);
    if (text.startsWith('PING')) {
      ws.send('PONG :tmi.twitch.tv');
      return;
    }
    parseIrcMessage(text);
  });

  ws.addEventListener('close', (event) => {
    console.warn(`[TwitchBot] WebSocket closed (code ${event.code}, reason: ${event.reason}). Reconnecting in 5s...`);
    setTimeout(connectTwitch, 5000);
  });

  ws.addEventListener('error', (event) => {
    console.error('[TwitchBot] WebSocket error:', event.message || String(event));
  });
}

function sendChatMessage(message) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(`PRIVMSG #${TWITCH_CHANNEL} :${message}`);
    console.log(`[TwitchBot] Sent: ${message}`);
  }
}

function parseIrcMessage(raw) {
  const lines = raw.split('\r\n');
  for (const full of lines) {
    if (!full) continue;
    let line = full;
    let tags = '';
    if (line.startsWith('@')) {
      const firstSpace = line.indexOf(' ');
      if (firstSpace === -1) continue;
      tags = line.slice(1, firstSpace);
      line = line.slice(firstSpace + 1);
    }
    const m = line.match(/^:([^!\s]+)![^\s]*\s+PRIVMSG\s+#(\S+)\s+:(.*)$/);
    if (!m) continue;
    const [, username, channel, messageText] = m;
    if (channel.toLowerCase() !== String(TWITCH_CHANNEL).toLowerCase()) continue;
    const tagMatch = tags.match(/(?:^|;)user-id=([^;]+)/);
    const userId = tagMatch ? tagMatch[1] : username;
    handleChatMessage(username, userId, messageText);
  }
}

async function handleChatMessage(username, userId, messageText) {
  const trimmed = messageText.trim();
  const lower = trimmed.toLowerCase();

  const voteMatch = lower.match(/^!vote\s+([12ab])$/);
  if (voteMatch) {
    const choiceId = voteMatch[1].toUpperCase();
    await submitVote(userId, username, choiceId);
    return;
  }

  const now = Date.now();
  const lastTime = lastCommandTimes.get(username) || 0;
  if (now - lastTime < 3000) {
    return;
  }

  if (lower === '!nowplaying') {
    lastCommandTimes.set(username, now);
    if (currentActiveEpisode && currentActiveEpisode.currentTrack) {
      sendChatMessage(`🎵 Now Playing on Stage: ${currentActiveEpisode.currentTrack.title} by ${currentActiveEpisode.currentTrack.artist} (${currentActiveEpisode.currentTrack.bpm} BPM, Phase: ${currentActiveEpisode.currentTrack.phase}) | 1m1stories.com/c/dezock`);
    } else {
      sendChatMessage(`🎵 Team Blue NYE Stage is live! Afro-House & Open-Format Party at https://1m1stories.com/c/dezock`);
    }
  } else if (lower === '!1m1') {
    lastCommandTimes.set(username, now);
    sendChatMessage(`✨ 1m1 Stories Live 3D Vtuber Stage & interactive DJ Battles! Join live at https://1m1stories.com/c/dezock`);
  } else if (lower === '!countdown') {
    lastCommandTimes.set(username, now);
    const nyTime = new Date('2027-01-01T05:00:00Z');
    const diff = nyTime - Date.now();
    if (diff > 0) {
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const secs = Math.floor((diff % (1000 * 60)) / 1000);
      sendChatMessage(`⏰ Countdown to 2027 EST Midnight: ${hours}h ${mins}m ${secs}s! Celebrate at https://1m1stories.com/c/dezock`);
    } else {
      sendChatMessage(`🎆 Happy New Year 2027! The NYE After-Hours party is still rocking at https://1m1stories.com/c/dezock`);
    }
  }
}

async function submitVote(twitchUserId, twitchUsername, choiceId) {
  if (!currentActiveEpisode || !currentActiveEpisode.id || !Array.isArray(currentActiveEpisode.choices) || currentActiveEpisode.choices.length < 2) {
    sendChatMessage(`@${twitchUsername} No active song battle right now! Wait for the next round.`);
    return;
  }

  try {
    const idx = choiceId === '1' || choiceId === 'A' ? 0 : 1;
    const choice = currentActiveEpisode.choices[idx];
    const payload = {
      action: 'twitch_vote',
      episodeId: currentActiveEpisode.id,
      choiceId: choice.id,
      twitchUserId,
      twitchUsername
    };

    const url = `${M1_API_BASE}/api/live-stage/dezock`;
    const res = await postJson(url, payload, M1_MCP_TOKEN);
    if (res.ok) {
      sendChatMessage(`✅ @${twitchUsername} voted for ${choice.label || 'Option ' + choiceId} successfully! (1 pt weight)`);
    } else {
      sendChatMessage(`@${twitchUsername} Vote recorded or already cast for this battle!`);
    }
  } catch (err) {
    console.error('[TwitchBot] Error submitting vote:', err.message);
    sendChatMessage(`@${twitchUsername} Vote received locally! Enjoy the battle at https://1m1stories.com/c/dezock`);
  }
}

async function pollLiveStage() {
  try {
    const url = `${M1_API_BASE}/api/live-stage/dezock`;
    const data = await fetchJson(url, M1_MCP_TOKEN);
    if (data && data.stage && data.stage.currentTrack) {
      lastCurrentTrack = data.stage.currentTrack;
    }
    const poll = data && data.activePoll;
    if (poll && poll.id && Array.isArray(poll.choices) && poll.choices.length >= 2) {
      currentActiveEpisode = { ...poll, currentTrack: lastCurrentTrack };
      if (poll.id !== lastPostedEpisodeId) {
        lastPostedEpisodeId = poll.id;
        const songA = poll.choices[0].label || 'Track A';
        const songB = poll.choices[1].label || 'Track B';
        sendChatMessage(`🔥 New 5-Min Song Battle LIVE! [1] ${songA} VS [2] ${songB}. Type !vote 1 or !vote 2 (1 pt) OR vote with 5x POWER + get an on-stream shoutout at https://1m1stories.com/c/dezock`);
      }
    } else {
      currentActiveEpisode = lastCurrentTrack ? { currentTrack: lastCurrentTrack } : null;
    }
  } catch (err) {
    // Silent fail for polling when offline
  }
}

function fetchJson(url, token) {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith('https') ? https : http;
    const headers = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    
    lib.get(url, { headers }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(new Error(`Invalid JSON response: ${data.slice(0, 100)}`));
        }
      });
    }).on('error', reject);
  });
}

function postJson(url, payload, token) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const lib = urlObj.protocol === 'https:' ? https : http;
    const body = JSON.stringify(payload);
    
    const headers = {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(body)
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const req = lib.request({
      hostname: urlObj.hostname,
      port: urlObj.port || (urlObj.protocol === 'https:' ? 443 : 80),
      path: urlObj.pathname + urlObj.search,
      method: 'POST',
      headers
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        resolve({ ok: res.statusCode >= 200 && res.statusCode < 300, data });
      });
    });

    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

setInterval(pollLiveStage, POLL_LINK_INTERVAL_MS);
connectTwitch();
