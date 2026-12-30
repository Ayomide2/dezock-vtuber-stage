import type { Battle, BattleOption, Command, HostId, Track } from './types';
import { BATTLE_MS } from './types';

const env = import.meta.env as unknown as { VITE_M1_API_BASE?: string; VITE_M1_MCP_TOKEN?: string };
const base = env.VITE_M1_API_BASE?.replace(/\/+$/, '');

/** `${VITE_M1_API_BASE}/api/live-stage/dezock`; null when the stage runs local-only. */
export const REMOTE_URL: string | null = base ? `${base}/api/live-stage/dezock` : null;

const headers = (): Record<string, string> => {
  const h: Record<string, string> = { 'Content-Type': 'application/json', Accept: 'application/json' };
  if (env.VITE_M1_MCP_TOKEN) h.Authorization = `Bearer ${env.VITE_M1_MCP_TOKEN}`;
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
