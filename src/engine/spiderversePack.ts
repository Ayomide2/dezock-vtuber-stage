/**
 * Team Blue Kitsune DJ (Spider-Verse Static Mask Pack) Loader & Clip Frame Resolver.
 *
 * Static porcelain Kitsune mask eliminates the need for mouth lip-sync or blinking:
 * speaking states drive calm hand/body gesture loops while all 25 pre-keyed 768×768
 * RGBA sprites live under `/assets/packs/team_blue_kitsune_dj_spiderverse/`.
 */

export const PACK_BASE = '/assets/packs/team_blue_kitsune_dj_spiderverse';

export type SpiderverseStateKey =
  | 'idle_groove_1'
  | 'idle_groove_2'
  | 'idle_blink'
  | 'talk_mid'
  | 'talk_open'
  | 'talk_smile_open'
  | 'cue_headphones'
  | 'mix_knobs_1'
  | 'mix_knobs_2'
  | 'scratch_left_1'
  | 'scratch_left_2'
  | 'scratch_right_1'
  | 'scratch_right_2'
  | 'vinyl_hold'
  | 'drop_build'
  | 'hype_1'
  | 'hype_2'
  | 'react_whoa'
  | 'react_laugh'
  | 'react_smirk'
  | 'react_point_battle'
  | 'react_point_qr'
  | 'shatter_coil'
  | 'shatter_boom'
  | 'nye_celebrate'
  | 'amapiano_action_1_f01'
  | 'amapiano_action_1_f02'
  | 'amapiano_action_1_f03'
  | 'amapiano_action_1_f04'
  | 'amapiano_action_1_f05'
  | 'amapiano_action_1_f06'
  | 'rnb_action_1_f01'
  | 'rnb_action_1_f02'
  | 'rnb_action_1_f03'
  | 'rnb_action_1_f04'
  | 'rnb_action_1_f05'
  | 'rnb_action_1_f06'
  | 'hiphop_bounce_1_f01'
  | 'hiphop_bounce_1_f02'
  | 'hiphop_bounce_1_f03'
  | 'hiphop_bounce_1_f05'
  | 'hiphop_scratch_2_f01'
  | 'hiphop_scratch_2_f02'
  | 'house_groove_1_f01'
  | 'house_groove_1_f03'
  | 'house_groove_1_f06'
  | 'edm_peak_1_f01'
  | 'edm_peak_1_f02'
  | 'edm_peak_1_f03'
  | 'edm_peak_1_f04';

export type DjClipId =
  | 'IDLE_GROOVE'
  | 'CUE_MIX'
  | 'SCRATCH_LEFT'
  | 'SCRATCH_RIGHT'
  | 'VINYL_SWAP'
  | 'DROP_HYPE'
  | 'NYE_CELEBRATE'
  | 'TALK_CYCLE'
  | 'SHATTER_REACT'
  | 'REACT_WHOA'
  | 'REACT_LAUGH'
  | 'REACT_SMIRK'
  | 'REACT_POINT_BATTLE'
  | 'REACT_POINT_QR';

export type TurntableControlEvent =
  | 'platter_groove'
  | 'eq_sweep'
  | 'crossfader_cut'
  | 'scratch_left'
  | 'scratch_right'
  | 'cue_headphones'
  | 'drop_build'
  | 'hype_cut'
  | 'vinyl_swap'
  | 'talk_hand_cue'
  | 'nye_burst';

export interface DjClipMeta {
  id: DjClipId;
  label: string;
  category: 'dance' | 'reaction';
  /** Auto-clear duration in ms (null = stays active until replaced or cleared). */
  durationMs: number | null;
  /** Primary 3D turntable / mixer control event paired with this clip. */
  turntableEvent: TurntableControlEvent;
  /** True when the clip benefits from Spider-Verse RGB chromatic aberration hit. */
  rgbHit?: boolean;
}

export const DJ_CLIP_LIST: DjClipMeta[] = [
  { id: 'IDLE_GROOVE', label: 'Pocket Groove', category: 'dance', durationMs: null, turntableEvent: 'platter_groove' },
  { id: 'CUE_MIX', label: 'Cue & Mix', category: 'dance', durationMs: 8000, turntableEvent: 'cue_headphones' },
  { id: 'SCRATCH_LEFT', label: 'Scratch Left', category: 'dance', durationMs: 5000, turntableEvent: 'scratch_left' },
  { id: 'SCRATCH_RIGHT', label: 'Scratch Right', category: 'dance', durationMs: 5000, turntableEvent: 'scratch_right' },
  { id: 'VINYL_SWAP', label: 'Vinyl Swap', category: 'dance', durationMs: 3400, turntableEvent: 'vinyl_swap' },
  { id: 'DROP_HYPE', label: 'Drop Hype', category: 'dance', durationMs: 5000, turntableEvent: 'hype_cut', rgbHit: true },
  { id: 'NYE_CELEBRATE', label: 'NYE 2027', category: 'dance', durationMs: 12000, turntableEvent: 'nye_burst', rgbHit: true },
  { id: 'TALK_CYCLE', label: 'Talk Hand Cue', category: 'reaction', durationMs: null, turntableEvent: 'talk_hand_cue' },
  { id: 'REACT_WHOA', label: 'Whoa!', category: 'reaction', durationMs: 2400, turntableEvent: 'hype_cut', rgbHit: true },
  { id: 'REACT_LAUGH', label: 'Laugh', category: 'reaction', durationMs: 2600, turntableEvent: 'platter_groove' },
  { id: 'REACT_SMIRK', label: 'Smirk', category: 'reaction', durationMs: 2200, turntableEvent: 'crossfader_cut' },
  { id: 'REACT_POINT_BATTLE', label: 'Point Battle', category: 'reaction', durationMs: 3200, turntableEvent: 'drop_build' },
  { id: 'REACT_POINT_QR', label: 'Point QR 5×', category: 'reaction', durationMs: 3200, turntableEvent: 'eq_sweep' },
  { id: 'SHATTER_REACT', label: 'Shatter Boom', category: 'reaction', durationMs: 1950, turntableEvent: 'nye_burst', rgbHit: true },
];

export const DJ_CLIP_BY_ID: Partial<Record<DjClipId, DjClipMeta>> = Object.fromEntries(
  DJ_CLIP_LIST.map((m) => [m.id, m]),
);

const MINA_GENRE_BASE = '/assets/packs/kitsune_mina_genre';

const STATE_FILES: Record<SpiderverseStateKey, string> = {
  idle_groove_1: `${PACK_BASE}/idle_groove_1.png`,
  idle_groove_2: `${PACK_BASE}/idle_groove_2.png`,
  idle_blink: `${PACK_BASE}/idle_blink.png`,
  talk_mid: `${PACK_BASE}/talk_mid.png`,
  talk_open: `${PACK_BASE}/talk_open.png`,
  talk_smile_open: `${PACK_BASE}/talk_smile_open.png`,
  cue_headphones: `${PACK_BASE}/cue_headphones.png`,
  mix_knobs_1: `${PACK_BASE}/mix_knobs_1.png`,
  mix_knobs_2: `${PACK_BASE}/mix_knobs_2.png`,
  scratch_left_1: `${PACK_BASE}/scratch_left_1.png`,
  scratch_left_2: `${PACK_BASE}/scratch_left_2.png`,
  scratch_right_1: `${PACK_BASE}/scratch_right_1.png`,
  scratch_right_2: `${PACK_BASE}/scratch_right_2.png`,
  vinyl_hold: `${PACK_BASE}/vinyl_hold.png`,
  drop_build: `${PACK_BASE}/drop_build.png`,
  hype_1: `${PACK_BASE}/hype_1.png`,
  hype_2: `${PACK_BASE}/hype_2.png`,
  react_whoa: `${PACK_BASE}/react_whoa.png`,
  react_laugh: `${PACK_BASE}/react_laugh.png`,
  react_smirk: `${PACK_BASE}/react_smirk.png`,
  react_point_battle: `${PACK_BASE}/react_point_battle.png`,
  react_point_qr: `${PACK_BASE}/react_point_qr.png`,
  shatter_coil: `${PACK_BASE}/shatter_coil.png`,
  shatter_boom: `${PACK_BASE}/shatter_boom.png`,
  nye_celebrate: `${PACK_BASE}/nye_celebrate.png`,
  amapiano_action_1_f01: `${MINA_GENRE_BASE}/amapiano_action_1/frame_01.png`,
  amapiano_action_1_f02: `${MINA_GENRE_BASE}/amapiano_action_1/frame_02.png`,
  amapiano_action_1_f03: `${MINA_GENRE_BASE}/amapiano_action_1/frame_03.png`,
  amapiano_action_1_f04: `${MINA_GENRE_BASE}/amapiano_action_1/frame_04.png`,
  amapiano_action_1_f05: `${MINA_GENRE_BASE}/amapiano_action_1/frame_05.png`,
  amapiano_action_1_f06: `${MINA_GENRE_BASE}/amapiano_action_1/frame_06.png`,
  rnb_action_1_f01: `${MINA_GENRE_BASE}/rnb_action_1/frame_01.png`,
  rnb_action_1_f02: `${MINA_GENRE_BASE}/rnb_action_1/frame_02.png`,
  rnb_action_1_f03: `${MINA_GENRE_BASE}/rnb_action_1/frame_03.png`,
  rnb_action_1_f04: `${MINA_GENRE_BASE}/rnb_action_1/frame_04.png`,
  rnb_action_1_f05: `${MINA_GENRE_BASE}/rnb_action_1/frame_05.png`,
  rnb_action_1_f06: `${MINA_GENRE_BASE}/rnb_action_1/frame_06.png`,
  hiphop_bounce_1_f01: `${MINA_GENRE_BASE}/hiphop_bounce_scene_1/frame_01.png`,
  hiphop_bounce_1_f02: `${MINA_GENRE_BASE}/hiphop_bounce_scene_1/frame_02.png`,
  hiphop_bounce_1_f03: `${MINA_GENRE_BASE}/hiphop_bounce_scene_1/frame_03.png`,
  hiphop_bounce_1_f05: `${MINA_GENRE_BASE}/hiphop_bounce_scene_1/frame_05.png`,
  hiphop_scratch_2_f01: `${MINA_GENRE_BASE}/hiphop_scratch_scene_2/frame_01.png`,
  hiphop_scratch_2_f02: `${MINA_GENRE_BASE}/hiphop_scratch_scene_2/frame_02.png`,
  house_groove_1_f01: `${MINA_GENRE_BASE}/house_groove_scene_1/frame_01.png`,
  house_groove_1_f03: `${MINA_GENRE_BASE}/house_groove_scene_1/frame_03.png`,
  house_groove_1_f06: `${MINA_GENRE_BASE}/house_groove_scene_1/frame_06.png`,
  edm_peak_1_f01: `${MINA_GENRE_BASE}/edm_peak_drop_scene_1/frame_01.png`,
  edm_peak_1_f02: `${MINA_GENRE_BASE}/edm_peak_drop_scene_1/frame_02.png`,
  edm_peak_1_f03: `${MINA_GENRE_BASE}/edm_peak_drop_scene_1/frame_03.png`,
  edm_peak_1_f04: `${MINA_GENRE_BASE}/edm_peak_drop_scene_1/frame_04.png`,
};

/** Complete flat map of all 50 preloaded Kitsune DJ Spider-Verse frame URLs keyed by state id. */
export const SPIDERVERSE_FRAME_URLS: Record<string, string> = { ...STATE_FILES };

export const SPIDERVERSE_FRAME_KEYS = Object.keys(SPIDERVERSE_FRAME_URLS);

export interface ClipSample {
  frameKey: string;
  rgbHit: boolean;
  turntableEvent: TurntableControlEvent;
}

/**
 * Resolve which preloaded Kitsune DJ Spider-Verse frame to display at `elapsedMs`,
 * beat-quantized to the active track's BPM (static mask — no lip-sync frames).
 * Every returned sample carries an explicit `turntableEvent` for live 3D deck/mixer sync.
 */
export function resolveClipFrame(clip: DjClipId, elapsedMs: number, bpm = 115): ClipSample {
  const safeBpm = Math.max(70, Math.min(160, bpm || 115));
  const beatMs = 60000 / safeBpm;
  const t = Math.max(0, elapsedMs);

  switch (clip) {
    case 'IDLE_GROOVE': {
      const seq: Array<{ frameKey: string; event: TurntableControlEvent }> = [
        { frameKey: 'idle_groove_1', event: 'platter_groove' },
        { frameKey: 'idle_groove_2', event: 'platter_groove' },
        { frameKey: 'mix_knobs_1', event: 'eq_sweep' },
        { frameKey: 'mix_knobs_2', event: 'eq_sweep' },
      ];
      const idx = Math.floor(t / (beatMs * 0.5)) % seq.length;
      return { frameKey: seq[idx].frameKey, rgbHit: false, turntableEvent: seq[idx].event };
    }
    case 'CUE_MIX': {
      if (t < beatMs * 1.5) return { frameKey: 'cue_headphones', rgbHit: false, turntableEvent: 'cue_headphones' };
      const seq: Array<{ frameKey: string; event: TurntableControlEvent }> = [
        { frameKey: 'mix_knobs_1', event: 'eq_sweep' },
        { frameKey: 'mix_knobs_2', event: 'crossfader_cut' },
        { frameKey: 'cue_headphones', event: 'cue_headphones' },
        { frameKey: 'mix_knobs_2', event: 'eq_sweep' },
      ];
      const idx = Math.floor((t - beatMs * 1.5) / (beatMs * 0.5)) % seq.length;
      return { frameKey: seq[idx].frameKey, rgbHit: false, turntableEvent: seq[idx].event };
    }
    case 'SCRATCH_LEFT': {
      const idx = Math.floor(t / (beatMs * 0.4)) % 2;
      return { frameKey: idx === 0 ? 'scratch_left_1' : 'scratch_left_2', rgbHit: false, turntableEvent: 'scratch_left' };
    }
    case 'SCRATCH_RIGHT': {
      const idx = Math.floor(t / (beatMs * 0.4)) % 2;
      return { frameKey: idx === 0 ? 'scratch_right_1' : 'scratch_right_2', rgbHit: false, turntableEvent: 'scratch_right' };
    }
    case 'VINYL_SWAP': {
      if (t < 1800) return { frameKey: 'vinyl_hold', rgbHit: false, turntableEvent: 'vinyl_swap' };
      if (t < 2450) return { frameKey: 'drop_build', rgbHit: false, turntableEvent: 'drop_build' };
      const step = Math.floor((t - 2450) / 280) % 2;
      return { frameKey: step === 0 ? 'hype_1' : 'hype_2', rgbHit: t < 3100, turntableEvent: 'hype_cut' };
    }
    case 'DROP_HYPE': {
      if (t < beatMs * 1.2) return { frameKey: 'drop_build', rgbHit: false, turntableEvent: 'drop_build' };
      const seq: Array<{ frameKey: string; event: TurntableControlEvent }> = [
        { frameKey: 'hype_1', event: 'hype_cut' },
        { frameKey: 'hype_2', event: 'hype_cut' },
        { frameKey: 'drop_build', event: 'drop_build' },
        { frameKey: 'hype_1', event: 'crossfader_cut' },
      ];
      const idx = Math.floor((t - beatMs * 1.2) / (beatMs * 0.5)) % seq.length;
      return { frameKey: seq[idx].frameKey, rgbHit: idx === 0, turntableEvent: seq[idx].event };
    }
    case 'NYE_CELEBRATE': {
      const seq: Array<{ frameKey: string; event: TurntableControlEvent }> = [
        { frameKey: 'nye_celebrate', event: 'nye_burst' },
        { frameKey: 'hype_1', event: 'hype_cut' },
        { frameKey: 'hype_2', event: 'hype_cut' },
        { frameKey: 'nye_celebrate', event: 'nye_burst' },
        { frameKey: 'drop_build', event: 'drop_build' },
        { frameKey: 'hype_2', event: 'nye_burst' },
      ];
      const idx = Math.floor(t / (beatMs * 0.5)) % seq.length;
      return { frameKey: seq[idx].frameKey, rgbHit: seq[idx].frameKey === 'nye_celebrate', turntableEvent: seq[idx].event };
    }
    case 'TALK_CYCLE': {
      // Sequential masked-DJ talking gesture flow (zero blinking, zero lip-sync):
      // talk_mid -> talk_open -> talk_smile_open -> mix_knobs_1 -> cue_headphones -> talk_mid
      const seq: Array<{ frameKey: string; event: TurntableControlEvent }> = [
        { frameKey: 'talk_mid', event: 'talk_hand_cue' },
        { frameKey: 'talk_open', event: 'talk_hand_cue' },
        { frameKey: 'talk_smile_open', event: 'talk_hand_cue' },
        { frameKey: 'mix_knobs_1', event: 'eq_sweep' },
        { frameKey: 'cue_headphones', event: 'cue_headphones' },
        { frameKey: 'talk_mid', event: 'talk_hand_cue' },
      ];
      const idx = Math.floor(t / 480) % seq.length;
      return { frameKey: seq[idx].frameKey, rgbHit: false, turntableEvent: seq[idx].event };
    }
    case 'SHATTER_REACT': {
      if (t < 520) return { frameKey: 'shatter_coil', rgbHit: false, turntableEvent: 'drop_build' };
      return { frameKey: 'shatter_boom', rgbHit: t < 1150, turntableEvent: 'nye_burst' };
    }
    case 'REACT_WHOA':
      return { frameKey: 'react_whoa', rgbHit: t < 650, turntableEvent: 'hype_cut' };
    case 'REACT_LAUGH':
      return { frameKey: Math.floor(t / 650) % 2 === 0 ? 'react_laugh' : 'idle_groove_2', rgbHit: false, turntableEvent: 'platter_groove' };
    case 'REACT_SMIRK':
      return { frameKey: 'react_smirk', rgbHit: false, turntableEvent: 'crossfader_cut' };
    case 'REACT_POINT_BATTLE':
      return { frameKey: 'react_point_battle', rgbHit: false, turntableEvent: 'drop_build' };
    case 'REACT_POINT_QR':
      return { frameKey: 'react_point_qr', rgbHit: false, turntableEvent: 'eq_sweep' };
    default:
      return { frameKey: 'idle_groove_1', rgbHit: false, turntableEvent: 'platter_groove' };
  }
}
