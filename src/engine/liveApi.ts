import type { DjClipId } from './spiderversePack';
import type { Battle, BattleOption, Command, HostId, Mood, Track, VenueId } from './types';
import { BATTLE_MS } from './types';

const env = import.meta.env as unknown as { VITE_M1_API_BASE?: string; VITE_M1_MCP_TOKEN?: string };
const configuredBase = env.VITE_M1_API_BASE?.replace(/\/+$/, '') || '';
const DEFAULT_M1_BASE = 'https://1m1stories.com';
const TOKEN_STORAGE_KEY = 'dezock_m1_stage_token';

/** Primary 1M1 API base (defaults to https://1m1stories.com for Fish Audio Jen TTS). */
export const API_BASE: string = configuredBase || DEFAULT_M1_BASE;

/** `${API_BASE}/api/live-stage/dezock`; null only when `?local` is passed in the URL. */
export const REMOTE_URL: string | null =
  typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('local')
    ? null
    : `${API_BASE}/api/live-stage/dezock`;

/** Server-side Fish Audio (Jen Voice ID) TTS proxy on 1m1stories.com. */
export const TTS_URL: string = `${API_BASE}/api/live-stage/tts`;

/**
 * Resolve the optional 1M1 stage bearer token without ever baking secrets into client bundles.
 * Order: URL hash `#token=...` (imported & stripped from URL) -> localStorage -> VITE_M1_MCP_TOKEN.
 */
export function getStageToken(): string {
  if (typeof window !== 'undefined') {
    try {
      const hash = window.location.hash;
      if (hash && hash.includes('token=')) {
        const params = new URLSearchParams(hash.replace(/^#/, ''));
        const fromHash = params.get('token')?.trim();
        if (fromHash) {
          window.localStorage.setItem(TOKEN_STORAGE_KEY, fromHash);
          params.delete('token');
          const nextHash = params.toString();
          window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${nextHash ? `#${nextHash}` : ''}`);
          return fromHash;
        }
      }
      const stored = window.localStorage.getItem(TOKEN_STORAGE_KEY)?.trim();
      if (stored) return stored;
    } catch {
      /* storage unavailable in restricted iframe/sandbox */
    }
  }
  return env.VITE_M1_MCP_TOKEN?.trim() || '';
}

export function setStageToken(token: string): void {
  if (typeof window === 'undefined') return;
  try {
    const clean = token.trim();
    if (clean) window.localStorage.setItem(TOKEN_STORAGE_KEY, clean);
    else window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    /* ignore storage errors */
  }
}

export const hasStageToken = (): boolean => getStageToken().length > 0;

const headers = (accept = 'application/json'): Record<string, string> => {
  const h: Record<string, string> = { 'Content-Type': 'application/json', Accept: accept };
  const token = getStageToken();
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
};

export async function fetchLive(): Promise<Record<string, unknown> | null> {
  if (!REMOTE_URL) return null;
  const res = await fetch(REMOTE_URL, { headers: headers(), cache: 'no-store' });
  if (!res.ok) throw new Error(`live-stage ${res.status}`);
  return (await res.json()) as Record<string, unknown>;
}

export async function postLive(body: Record<string, unknown>): Promise<boolean> {
  if (!REMOTE_URL) return false;
  try {
    const res = await fetch(REMOTE_URL, { method: 'POST', headers: headers(), credentials: 'include', body: JSON.stringify(body) });
    return res.ok;
  } catch {
    return false;
  }
}

export interface FishTtsRequest {
  text: string;
  mood?: Mood;
  host?: HostId;
  signal?: AbortSignal;
}

const mapTtsMood = (mood?: Mood): 'hype' | 'chill' | 'shoutout' | 'countdown' => {
  switch (mood) {
    case 'hype':
      return 'hype';
    case 'celebrate':
      return 'countdown';
    case 'warm':
      return 'shoutout';
    default:
      return 'chill';
  }
};

/**
 * Request spoken audio from the 1m1stories.com Fish Audio (Jen Voice ID) TTS proxy.
 * Contract (#45): POST /api/live-stage/tts -> audio/mpeg binary stream (CORS + credentials enabled).
 * Returns an object URL (caller must revoke if `blob:`) or a remote audio URL.
 */
export async function requestFishAudioTts(req: FishTtsRequest): Promise<string> {
  const cleanText = req.text.trim().slice(0, 1000);
  if (!cleanText) throw new Error('tts empty text');
  const res = await fetch(TTS_URL, {
    method: 'POST',
    headers: headers('audio/mpeg, audio/*, application/json'),
    credentials: 'include',
    body: JSON.stringify({
      text: cleanText,
      mood: mapTtsMood(req.mood),
    }),
    signal: req.signal,
  });
  if (!res.ok) throw new Error(`tts ${res.status}`);
  const ct = res.headers.get('content-type') ?? '';
  if (ct.includes('json')) {
    const j = (await res.json()) as Record<string, unknown>;
    const u = j.url ?? j.audioUrl ?? j.audio_url;
    if (typeof u !== 'string' || !u) throw new Error('tts missing audio url');
    return u;
  }
  if (/audio|octet-stream/i.test(ct) || !ct) {
    const blob = await res.blob();
    if (blob.size < 128) throw new Error('tts audio empty');
    return URL.createObjectURL(blob);
  }
  throw new Error(`unexpected tts content-type: ${ct}`);
}

/** Mirror a control-deck command to the 1M1 API so a remote OBS stage can pick it up. */
export function postCommand(command: Command, _id?: string): Promise<boolean> {
  const nowIso = new Date().toISOString();
  switch (command.type) {
    case 'say':
      return postLive({ action: 'update_stage', hostMessage: command.text, hostMood: mapTtsMood(command.mood) });
    case 'playClip': {
      const key = Object.keys(BOOTH_ACTION_MAP).find((k) => BOOTH_ACTION_MAP[k] === command.clip);
      if (!key) return Promise.resolve(true);
      return postLive({ action: 'update_stage', currentTrack: { lastBoothAction: key, lastBoothActionAt: nowIso } });
    }
    case 'nextSong':
      return postLive({ action: 'update_stage', currentTrack: { command: 'next_track', commandAt: nowIso } });
    case 'shatterVenue':
      return postLive({ action: 'update_stage', currentTrack: { venue: command.venue ?? 'split_flap_terminal', venueChangedAt: nowIso } });
    case 'setHost':
      return postLive({ action: 'update_stage', activeHost: command.host });
    case 'setCamera':
      return postLive({ action: 'update_stage', cameraPreset: command.camera });
    case 'loop':
      return postLive({ action: 'update_stage', isLoopActive: command.running });
    default:
      return Promise.resolve(true);
  }
}

const num = (v: unknown, d = 0) => (typeof v === 'number' && isFinite(v) ? v : typeof v === 'string' && v.trim() && isFinite(Number(v)) ? Number(v) : d);
const str = (v: unknown, d = '') => (typeof v === 'string' ? v : d);
const rec = (v: unknown): Record<string, unknown> | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null);

function toMs(v: unknown, fallback: number): number {
  if (typeof v === 'number') return v < 1e12 ? v * 1000 : v;
  if (typeof v === 'string') {
    const t = Date.parse(v);
    if (isFinite(t)) return t;
  }
  return fallback;
}

const BOOTH_ACTION_MAP: Record<string, DjClipId> = {
  pocket_groove: 'IDLE_GROOVE',
  cue_and_mix: 'CUE_MIX',
  scratch_left: 'SCRATCH_LEFT',
  scratch_right: 'SCRATCH_RIGHT',
  vinyl_swap: 'VINYL_SWAP',
  drop_hype: 'DROP_HYPE',
  nye_2027: 'NYE_CELEBRATE',
  point_battle: 'REACT_POINT_BATTLE',
  point_qr_5x: 'REACT_POINT_QR',
  shatter_venue: 'SHATTER_REACT',
};

const VENUE_MAP: Record<string, VenueId> = {
  nye_terminal: 'split_flap_terminal',
  split_flap_terminal: 'split_flap_terminal',
  concert_stage: 'concert_stage',
  midnight_rooftop: 'midnight_rooftop',
};

function mapRemoteMood(raw?: string): Mood {
  const m = (raw ?? '').toLowerCase();
  if (m === 'shoutout' || m === 'warm') return 'warm';
  if (m === 'countdown' || m === 'celebrate') return 'celebrate';
  if (m === 'chill') return 'chill';
  return 'hype';
}

function parseOptionLabel(label: string): { artist: string; title: string } {
  const cleaned = label.replace(/^Option\s+[AB]\s*[·•:\-–—]\s*/i, '').trim();
  const split = cleaned.split(/\s+[—–]\s+/);
  if (split.length >= 2) {
    return { artist: split[0].trim(), title: split.slice(1).join(' — ').trim() };
  }
  return { artist: '', title: cleaned || label };
}

/**
 * Tolerant normaliser for the live-stage payload. Accepted shape (extra fields ignored):
 * { activePoll|battle|episode|active: { episodeId|id, endsAt|locksAt, options|choices: [{ id, title|label, artist?, bpm?, webVotes, twitchVotes }] } }
 */
export function normalizeBattle(json: Record<string, unknown> | null, now = Date.now()): Battle | null {
  if (!json) return null;
  const b = rec(json.activePoll) ?? rec(json.battle) ?? rec(json.episode) ?? rec(json.active) ?? rec(json.currentEpisode);
  if (!b) return null;
  const raw = (Array.isArray(b.options) ? b.options : Array.isArray(b.choices) ? b.choices : []) as unknown[];
  if (raw.length < 2) return null;
  const stageObj = rec(json.stage);
  const webWeight = Math.max(1, num(b.webVoteWeight, num(stageObj?.webVoteWeight, 5)));
  const weightKnown = b.webVoteWeight !== undefined || stageObj?.webVoteWeight !== undefined || json.activePoll !== undefined;
  const options = raw.slice(0, 2).map((o, i): BattleOption => {
    const r = rec(o) ?? {};
    const votes = rec(r.votes);
    const explicitTitle = str(r.title);
    const explicitArtist = str(r.artist);
    const parsed = !explicitTitle && str(r.label) ? parseOptionLabel(str(r.label)) : { artist: '', title: `Option ${i + 1}` };
    const track: Track = {
      id: str(r.trackId, str(r.id, `opt${i}`)),
      title: explicitTitle || parsed.title,
      artist: explicitArtist || parsed.artist,
      genre: r.genre ? str(r.genre) : undefined,
      bpm: num(r.bpm) || undefined,
      file: r.file ? str(r.file) : undefined,
      epidemicId: r.epidemicId ? str(r.epidemicId) : undefined,
      streamUrl: typeof r.streamUrl === 'string' ? r.streamUrl : typeof r.previewUrl === 'string' ? r.previewUrl : undefined,
    };
    return {
      id: i === 0 ? 'A' : 'B',
      track,
      web:
        r.webPoints !== undefined || (r.webVotes !== undefined && weightKnown)
          ? num(r.webPoints, num(r.webVotes)) / webWeight
          : num(r.webVotes, num(r.web, num(votes?.web))),
      twitch: num(r.twitchVotes, num(r.twitch, num(votes?.twitch))),
    };
  }) as [BattleOption, BattleOption];
  const startedAt = toMs(b.startedAt, now);
  return {
    episodeId: str(b.episodeId, str(b.id, 'remote')),
    startedAt,
    endsAt: toMs(b.endsAt ?? b.locksAt, startedAt + BATTLE_MS),
    options,
  };
}

export interface RemoteVote {
  id: string;
  handle: string;
}

export function extractVotes(json: Record<string, unknown> | null): RemoteVote[] {
  if (!json) return [];
  const out: RemoteVote[] = [];
  const raw = json.recentWebVotes ?? json.recentVotes ?? json.shoutouts;
  if (Array.isArray(raw)) {
    for (let i = 0; i < raw.length; i++) {
      const r = rec(raw[i]);
      if (!r) continue;
      const weight = num(r.weight, 5);
      const source = str(r.source, 'web');
      if (source === 'twitch' || weight < 5) continue;
      const handle = str(r.handle, str(r.username, str(r.userName, str(r.name))));
      if (!handle) continue;
      out.push({ id: str(r.id, `${handle}-${str(r.ts, String(i))}`), handle: handle.replace(/^@/, '') });
    }
  }
  const st = rec(json.stage);
  const soHandle = str(st?.lastShoutoutHandle).trim().replace(/^@/, '');
  const soAt = str(st?.lastShoutoutAt).trim();
  if (soHandle && soAt && num(st?.lastShoutoutWeight, 5) >= 5) {
    out.push({ id: `so-${soAt}-${soHandle}`, handle: soHandle });
  }
  return out;
}

export function extractCommands(json: Record<string, unknown> | null): Array<{ id: string; command: Command }> {
  if (!json) return [];
  const out: Array<{ id: string; command: Command }> = [];
  if (Array.isArray(json.commands)) {
    for (const c of json.commands) {
      const r = rec(c);
      const cmd = rec(r?.command) ?? r;
      if (!r || !cmd || typeof cmd.type !== 'string') continue;
      out.push({ id: str(r.id, JSON.stringify(cmd)), command: cmd as unknown as Command });
    }
  }
  const st = rec(json.stage);
  if (st) {
    const msg = str(st.hostMessage).trim();
    const msgAt = str(st.hostMessageAt).trim();
    if (msg && msgAt) {
      out.push({
        id: `msg-${msgAt}`,
        command: { type: 'say', text: msg, mood: mapRemoteMood(str(st.hostMood)), speak: true },
      });
    }
    const trk = rec(st.currentTrack);
    if (trk) {
      const actionId = str(trk.lastBoothAction).trim();
      const actionAt = str(trk.lastBoothActionAt).trim();
      const clip = BOOTH_ACTION_MAP[actionId];
      if (clip && actionAt) {
        out.push({ id: `act-${actionAt}`, command: { type: 'playClip', clip } });
      }
      const cmdName = str(trk.command).trim();
      const cmdAt = str(trk.commandAt).trim();
      if (cmdName === 'next_track' && cmdAt) {
        out.push({ id: `cmd-${cmdAt}`, command: { type: 'nextSong' } });
      }
      const venueKey = str(trk.venue).trim();
      const mappedVenue = VENUE_MAP[venueKey];
      const venueChangedAt = str(trk.venueChangedAt).trim();
      if (mappedVenue && venueChangedAt) {
        out.push({ id: `venue-${venueChangedAt}`, command: { type: 'shatterVenue', venue: mappedVenue } });
      } else if (mappedVenue && venueKey !== 'nye_terminal' && venueKey !== 'split_flap_terminal') {
        out.push({ id: `venue-${venueKey}`, command: { type: 'shatterVenue', venue: mappedVenue } });
      }
    }
  }
  return out;
}

export function extractActiveHost(json: Record<string, unknown> | null): HostId | null {
  if (!json) return null;
  const st = rec(json.stage);
  const raw = str(st?.activeHost ?? json.activeHost).toLowerCase().replace(/[^a-z0-9]+/g, '_');
  if (raw.includes('girl') || raw.includes('jen') || raw.includes('kitsune')) return 'team_blue_girl';
  if (raw.includes('boy')) return 'team_blue_boy';
  if (raw.includes('kyle')) return 'kyle';
  return null;
}

export const newCommandId = () => `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
