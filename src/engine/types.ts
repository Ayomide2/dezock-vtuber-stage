import type { DjClipId } from './spiderversePack';

export type HostId = 'team_blue_girl' | 'team_blue_boy' | 'kyle';
export type Expression = 'idle' | 'talking' | 'hype';
export type CameraPreset = 'booth_wide' | 'turntable_macro' | 'host_closeup';
export type VenueId = 'split_flap_terminal' | 'concert_stage' | 'midnight_rooftop';
export type SfxKind = 'riser' | 'vinyl_brake' | 'drop_impact' | 'transition_sweep' | 'crowd_swell';
export type TrackSource = '1m1_5x_winner' | 'playlist_auto';
export type Mood = 'chill' | 'hype' | 'warm' | 'celebrate';

export interface ActionClipState {
  id: number;
  clip: DjClipId;
  startedAt: number;
}

export interface SceneTransition {
  id: number;
  from: VenueId;
  to: VenueId;
  startedAt: number;
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  label?: string;
  genre?: string;
  bpm?: number;
  camelotKey?: string;
  energy?: number | string;
  phase?: string;
  bridgeNote?: string;
  transitionSfx?: SfxKind | string;
  clearance?: 'epidemic' | 'twitch_dj_catalog' | 'verify_twitch_catalog' | string;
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
  actionClip: ActionClipState | null;
  camera: CameraPreset;
  venue: VenueId;
  sceneTransition: SceneTransition | null;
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
  | { type: 'playClip'; clip: DjClipId }
  | { type: 'setCamera'; camera: CameraPreset }
  | { type: 'shatterVenue'; venue?: VenueId }
  | { type: 'loop'; running: boolean }
  | { type: 'nextSong' }
  | { type: 'shoutoutDemo' }
  | { type: 'dryRunNye' }
  | { type: 'startAudio' }
  | { type: 'playSfx'; sfx: SfxKind };

export const HOST_LABEL: Record<HostId, string> = {
  team_blue_girl: 'Team Blue Kitsune',
  team_blue_boy: 'Team Blue Boy',
  kyle: 'Kyle',
};

export const VENUE_LABEL: Record<VenueId, string> = {
  split_flap_terminal: 'NYE 2027 Terminal',
  concert_stage: 'Spider-Verse Concert',
  midnight_rooftop: 'Spider-Verse Rooftop',
};

export const VENUE_IMAGE: Record<VenueId, string> = {
  split_flap_terminal: '/assets/venues/split_flap_terminal.jpg',
  concert_stage: '/assets/venues/concert_stage.jpg',
  midnight_rooftop: '/assets/venues/midnight_rooftop.jpg',
};

export const SOURCE_LABEL: Record<TrackSource, string> = {
  '1m1_5x_winner': '1M1 5X WINNER',
  playlist_auto: 'PLAYLIST AUTO',
};

export const STUDIO_URL = 'https://1m1stories.com/c/dezock';
export const STUDIO_SHORT = '1m1stories.com/c/dezock';
