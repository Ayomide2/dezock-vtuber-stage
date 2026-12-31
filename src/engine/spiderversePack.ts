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

export interface DjClipMeta {
  id: DjClipId;
  label: string;
  category: 'dance' | 'reaction';
  /** Auto-clear duration in ms (null = stays active until replaced or cleared). */
  durationMs: number | null;
  /** True when the clip benefits from Spider-Verse RGB chromatic aberration hit. */
  rgbHit?: boolean;
}

export const DJ_CLIP_LIST: DjClipMeta[] = [
  { id: 'IDLE_GROOVE', label: 'Pocket Groove', category: 'dance', durationMs: null },
  { id: 'CUE_MIX', label: 'Cue & Mix', category: 'dance', durationMs: 8000 },
  { id: 'SCRATCH_LEFT', label: 'Scratch Left', category: 'dance', durationMs: 5000 },
  { id: 'SCRATCH_RIGHT', label: 'Scratch Right', category: 'dance', durationMs: 5000 },
  { id: 'VINYL_SWAP', label: 'Vinyl Swap', category: 'dance', durationMs: 3400 },
  { id: 'DROP_HYPE', label: 'Drop Hype', category: 'dance', durationMs: 5000, rgbHit: true },
  { id: 'NYE_CELEBRATE', label: 'NYE 2027', category: 'dance', durationMs: 12000, rgbHit: true },
  { id: 'REACT_WHOA', label: 'Whoa!', category: 'reaction', durationMs: 2400, rgbHit: true },
  { id: 'REACT_LAUGH', label: 'Laugh', category: 'reaction', durationMs: 2600 },
  { id: 'REACT_SMIRK', label: 'Smirk', category: 'reaction', durationMs: 2200 },
  { id: 'REACT_POINT_BATTLE', label: 'Point Battle', category: 'reaction', durationMs: 3200 },
  { id: 'REACT_POINT_QR', label: 'Point QR 5×', category: 'reaction', durationMs: 3200 },
  { id: 'SHATTER_REACT', label: 'Shatter Boom', category: 'reaction', durationMs: 1950, rgbHit: true },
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
}

/**
 * Resolve which preloaded Kitsune DJ Spider-Verse frame to display at `elapsedMs`,
 * beat-quantized to the active track's BPM (static mask — no lip-sync frames).
 */
export function resolveClipFrame(clip: DjClipId, elapsedMs: number, bpm = 115): ClipSample {
  const safeBpm = Math.max(70, Math.min(160, bpm || 115));
  const beatMs = 60000 / safeBpm;
  const t = Math.max(0, elapsedMs);

  switch (clip) {
    case 'IDLE_GROOVE': {
      const seq = ['idle_groove_1', 'idle_groove_2', 'mix_knobs_1', 'mix_knobs_2'];
      const idx = Math.floor(t / (beatMs * 0.5)) % seq.length;
      return { frameKey: seq[idx], rgbHit: false };
    }
    case 'CUE_MIX': {
      if (t < beatMs * 1.5) return { frameKey: 'cue_headphones', rgbHit: false };
      const seq = ['mix_knobs_1', 'mix_knobs_2', 'cue_headphones', 'mix_knobs_2'];
      const idx = Math.floor((t - beatMs * 1.5) / (beatMs * 0.5)) % seq.length;
      return { frameKey: seq[idx], rgbHit: false };
    }
    case 'SCRATCH_LEFT': {
      const idx = Math.floor(t / (beatMs * 0.4)) % 2;
      return { frameKey: idx === 0 ? 'scratch_left_1' : 'scratch_left_2', rgbHit: false };
    }
    case 'SCRATCH_RIGHT': {
      const idx = Math.floor(t / (beatMs * 0.4)) % 2;
      return { frameKey: idx === 0 ? 'scratch_right_1' : 'scratch_right_2', rgbHit: false };
    }
    case 'VINYL_SWAP': {
      if (t < 1800) return { frameKey: 'vinyl_hold', rgbHit: false };
      if (t < 2450) return { frameKey: 'drop_build', rgbHit: false };
      const step = Math.floor((t - 2450) / 280) % 2;
      return { frameKey: step === 0 ? 'hype_1' : 'hype_2', rgbHit: t < 3100 };
    }
    case 'DROP_HYPE': {
      if (t < beatMs * 1.2) return { frameKey: 'drop_build', rgbHit: false };
      const seq = ['hype_1', 'hype_2', 'drop_build', 'hype_1'];
      const idx = Math.floor((t - beatMs * 1.2) / (beatMs * 0.5)) % seq.length;
      return { frameKey: seq[idx], rgbHit: idx === 0 };
    }
    case 'NYE_CELEBRATE': {
      const seq = ['nye_celebrate', 'hype_1', 'hype_2', 'nye_celebrate', 'drop_build', 'hype_2'];
      const idx = Math.floor(t / (beatMs * 0.5)) % seq.length;
      return { frameKey: seq[idx], rgbHit: seq[idx] === 'nye_celebrate' };
    }
    case 'TALK_CYCLE': {
      // Calm masked-DJ hand-gesture cadence (smooth flow, zero rapid syllable flapping)
      const seq = ['talk_mid', 'talk_open', 'talk_smile_open', 'talk_open', 'talk_mid', 'mix_knobs_1'];
      const idx = Math.floor(t / 420) % seq.length;
      return { frameKey: seq[idx], rgbHit: false };
    }
    case 'SHATTER_REACT': {
      if (t < 520) return { frameKey: 'shatter_coil', rgbHit: false };
      return { frameKey: 'shatter_boom', rgbHit: t < 1150 };
    }
    case 'REACT_WHOA':
      return { frameKey: 'react_whoa', rgbHit: t < 650 };
    case 'REACT_LAUGH':
      return { frameKey: Math.floor(t / 650) % 2 === 0 ? 'react_laugh' : 'idle_groove_2', rgbHit: false };
    case 'REACT_SMIRK':
      return { frameKey: 'react_smirk', rgbHit: false };
    case 'REACT_POINT_BATTLE':
      return { frameKey: 'react_point_battle', rgbHit: false };
    case 'REACT_POINT_QR':
      return { frameKey: 'react_point_qr', rgbHit: false };
    default:
      return { frameKey: 'idle_groove_1', rgbHit: false };
  }
}
