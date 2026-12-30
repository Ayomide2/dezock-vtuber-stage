import type { Battle, BattleOption, Command, HostId, Mood, Track } from './types';
import { BATTLE_MS } from './types';

const env = import.meta.env as unknown as { VITE_M1_API_BASE?: string; VITE_M1_MCP_TOKEN?: string };
const configuredBase = env.VITE_M1_API_BASE?.replace(/\/+$/, '') || '';
const DEFAULT_M1_BASE = 'https://1m1stories.com';
const TOKEN_STORAGE_KEY = 'dezock_m1_stage_token';

/** Primary 1M1 API base (defaults to https://1m1stories.com for Fish Audio Jen TTS). */
export const API_BASE: string = configuredBase || DEFAULT_M1_BASE;

/** `${VITE_M1_API_BASE}/api/live-stage/dezock`; null when stage polling runs local-only. */
export const REMOTE_URL: string | null = configuredBase ? `${configuredBase}/api/live-stage/dezock` : null;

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
    const res = await fetch(REMOTE_URL, { method: 'POST', headers: headers(), body: JSON.stringify(body) });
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
export const postCommand = (command: Command, id: string) => postLive({ action: 'stage_command', id, command, ts: Date.now() });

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

/**
 * Tolerant normaliser for the live-stage payload. Accepted shape (extra fields ignored):
 * { battle|episode|active: { episodeId|id, endsAt, options|choices: [{ id, title, artist, bpm?, webVotes, twitchVotes }] } }
 */
export function normalizeBattle(json: Record<string, unknown> | null, now = Date.now()): Battle | null {
  if (!json) return null;
  const b = rec(json.battle) ?? rec(json.episode) ?? rec(json.active) ?? rec(json.currentEpisode);
  if (!b) return null;
  const raw = (Array.isArray(b.options) ? b.options : Array.isArray(b.choices) ? b.choices : []) as unknown[];
  if (raw.length < 2) return null;
  const options = raw.slice(0, 2).map((o, i): BattleOption => {
    const r = rec(o) ?? {};
    const votes = rec(r.votes);
    const track: Track = {
      id: str(r.trackId, str(r.id, `opt${i}`)),
      title: str(r.title, str(r.label, `Option ${i + 1}`)),
      artist: str(r.artist, ''),
      genre: r.genre ? str(r.genre) : undefined,
      bpm: num(r.bpm) || undefined,
      file: r.file ? str(r.file) : undefined,
      epidemicId: r.epidemicId ? str(r.epidemicId) : undefined,
      streamUrl: typeof r.streamUrl === 'string' ? r.streamUrl : typeof r.previewUrl === 'string' ? r.previewUrl : undefined,
    };
    return {
      id: i === 0 ? 'A' : 'B',
      track,
      web: num(r.webVotes, num(r.web, num(votes?.web))),
      twitch: num(r.twitchVotes, num(r.twitch, num(votes?.twitch))),
    };
  }) as [BattleOption, BattleOption];
  const startedAt = toMs(b.startedAt, now);
  return {
    episodeId: str(b.episodeId, str(b.id, 'remote')),
    startedAt,
    endsAt: toMs(b.endsAt, startedAt + BATTLE_MS),
    options,
  };
}

export interface RemoteVote {
  id: string;
  handle: string;
}

export function extractVotes(json: Record<string, unknown> | null): RemoteVote[] {
  if (!json) return [];
  const raw = json.recentWebVotes ?? json.recentVotes ?? json.shoutouts;
  if (!Array.isArray(raw)) return [];
  return raw
    .map((v, i) => {
      const r = rec(v);
      if (!r) return null;
      const weight = num(r.weight, 5);
      const source = str(r.source, 'web');
      if (source === 'twitch' || weight < 5) return null;
      const handle = str(r.handle, str(r.username, str(r.userName, str(r.name))));
      if (!handle) return null;
      return { id: str(r.id, `${handle}-${str(r.ts, String(i))}`), handle: handle.replace(/^@/, '') };
    })
    .filter((v): v is RemoteVote => !!v);
}

export function extractCommands(json: Record<string, unknown> | null): Array<{ id: string; command: Command }> {
  if (!json || !Array.isArray(json.commands)) return [];
  const out: Array<{ id: string; command: Command }> = [];
  for (const c of json.commands) {
    const r = rec(c);
    const cmd = rec(r?.command) ?? r;
    if (!r || !cmd || typeof cmd.type !== 'string') continue;
    out.push({ id: str(r.id, JSON.stringify(cmd)), command: cmd as unknown as Command });
  }
  return out;
}

export function extractActiveHost(json: Record<string, unknown> | null): HostId | null {
  if (!json) return null;
  const raw = str(json.activeHost).toLowerCase().replace(/[^a-z0-9]+/g, '_');
  if (raw === 'team_blue_girl' || raw === 'jen') return 'team_blue_girl';
  if (raw === 'team_blue_boy') return 'team_blue_boy';
  if (raw === 'kyle') return 'kyle';
  return null;
}

export const newCommandId = () => `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
