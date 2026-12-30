export type HostId = 'team_blue_girl' | 'team_blue_boy' | 'kyle';
export type Expression = 'idle' | 'talking' | 'hype';
export type CameraPreset = 'booth_wide' | 'turntable_macro' | 'host_closeup';
export type TrackSource = '1m1_5x_winner' | 'playlist_auto';
export type Mood = 'chill' | 'hype' | 'warm' | 'celebrate';

export interface Track {
  id: string;
  title: string;
  artist: string;
  genre?: string;
  bpm?: number;
  energy?: number;
  phase?: string;
  clearance?: 'epidemic' | 'twitch_dj_catalog' | string;
  /** Local file under /public, e.g. /tracks/foo.mp3 */
  file?: string;
  epidemicId?: string;
  /** Absolute stream/preview URL (e.g. resolved Epidemic Sound preview). */
  streamUrl?: string;
}

export interface BattleOption {
  id: 'A' | 'B';
  track: Track;
  /** Raw web votes (each worth 5 points). */
  web: number;
  /** Raw Twitch votes (each worth 1 point). */
  twitch: number;
}

export interface Battle {
  episodeId: string;
  startedAt: number;
  endsAt: number;
  options: [BattleOption, BattleOption];
}

export const WEB_WEIGHT = 5;
export const TWITCH_WEIGHT = 1;
export const BATTLE_MS = 5 * 60 * 1000;
/** EST midnight New Year's 2027 (New York / Toronto). */
export const NYE_TARGET_ISO = '2027-01-01T05:00:00Z';

export const optionScore = (o: BattleOption) => o.web * WEB_WEIGHT + o.twitch * TWITCH_WEIGHT;

export interface NowPlaying {
  track: Track;
  source: TrackSource;
  startedAt: number;
}

export interface Speech {
  id: number;
  text: string;
  mood: Mood;
  ts: number;
  host: HostId;
}

export interface Shoutout {
  id: number;
  handle: string;
  ts: number;
}

export interface CountdownState {
  targetMs: number;
  dryRun: boolean;
}

export interface StageState {
  host: HostId;
  expression: Expression;
  camera: CameraPreset;
  nowPlaying: NowPlaying | null;
  battle: Battle | null;
  loopRunning: boolean;
  /** set while the battle loop is paused so the HUD can freeze the timer */
  pausedAt: number | null;
  swapping: boolean;
  speech: Speech | null;
  shoutout: Shoutout | null;
  countdown: CountdownState;
  /** Timestamp of the last midnight celebration (ms) or null. */
  midnightAt: number | null;
  queue: Track[];
  audioMode: 'idle' | 'file' | 'demo';
  audioRunning: boolean;
  voiceProvider: string;
  remote: 'off' | 'ok' | 'error';
}

export type Command =
  | { type: 'say'; text: string; mood: Mood; speak: boolean }
  | { type: 'setHost'; host: HostId }
  | { type: 'setExpression'; expression: Expression }
  | { type: 'setCamera'; camera: CameraPreset }
  | { type: 'loop'; running: boolean }
  | { type: 'nextSong' }
  | { type: 'shoutoutDemo' }
  | { type: 'dryRunNye' }
  | { type: 'startAudio' };

export const HOST_LABEL: Record<HostId, string> = {
  team_blue_girl: 'Team Blue Girl',
  team_blue_boy: 'Team Blue Boy',
  kyle: 'Kyle',
};

export const SOURCE_LABEL: Record<TrackSource, string> = {
  '1m1_5x_winner': '1M1 5X WINNER',
  playlist_auto: 'PLAYLIST AUTO',
};

export const STUDIO_URL = 'https://1m1stories.com/c/dezock';
export const STUDIO_SHORT = '1m1stories.com/c/dezock';
