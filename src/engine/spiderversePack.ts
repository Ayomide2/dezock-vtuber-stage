/**
 * Spider-Verse × MINA 2.5D Animation Pack Loader, Clip Frame Resolver &
 * Sentence-Length / Word-Count Lip-Sync Engine.
 *
 * Zero external runtime deps, zero fetch latency in OBS Browser Source: all
 * 43 pre-keyed 768×768 RGBA sprites live under `/assets/packs/team_blue_girl_spiderverse/`.
 */

export const PACK_BASE = '/assets/packs/team_blue_girl_spiderverse';

export type SpiderverseStateKey =
  | 'idle_groove_1'
  | 'idle_blink'
  | 'talk_mid'
  | 'talk_open'
  | 'talk_smile_open'
  | 'vinyl_hold'
  | 'mix_eq_focus'
  | 'hype_1'
  | 'react_hands_face'
  | 'react_vocal_feel'
  | 'react_side_gesture'
  | 'react_whoa'
  | 'react_laugh'
  | 'react_smirk'
  | 'react_point_battle'
  | 'react_point_qr'
  | 'shatter_coil'
  | 'shatter_boom'
  | 'nye_celebrate';

export type SpiderverseSheetId = 'cycle_a_pocket' | 'cycle_b_sway' | 'cycle_c_cue' | 'cycle_d_launch';

export type DjClipId =
  | 'IDLE_GROOVE'
  | 'SHOULDER_SWAY'
  | 'WIDE_SWAY_CUE'
  | 'DROP_LAUNCH'
  | 'TALK_CYCLE'
  | 'EQ_FOCUS'
  | 'VINYL_SWAP'
  | 'SHATTER_REACT'
  | 'REACT_HANDS_FACE'
  | 'REACT_VOCAL_FEEL'
  | 'REACT_SIDE_GESTURE'
  | 'REACT_WHOA'
  | 'REACT_LAUGH'
  | 'REACT_SMIRK'
  | 'REACT_POINT_BATTLE'
  | 'REACT_POINT_QR'
  | 'NYE_CELEBRATE';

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
  { id: 'SHOULDER_SWAY', label: 'Shoulder Sway', category: 'dance', durationMs: 8000 },
  { id: 'WIDE_SWAY_CUE', label: 'Wing Sway → Cue', category: 'dance', durationMs: 3600 },
  { id: 'DROP_LAUNCH', label: 'Drop Launch', category: 'dance', durationMs: 3400, rgbHit: true },
  { id: 'EQ_FOCUS', label: 'EQ Focus', category: 'dance', durationMs: 8000 },
  { id: 'VINYL_SWAP', label: 'Hold Vinyl', category: 'dance', durationMs: 3400 },
  { id: 'NYE_CELEBRATE', label: 'NYE 2027', category: 'dance', durationMs: 12000, rgbHit: true },
  { id: 'REACT_WHOA', label: 'Whoa!', category: 'reaction', durationMs: 2400, rgbHit: true },
  { id: 'REACT_LAUGH', label: 'Laugh', category: 'reaction', durationMs: 2600 },
  { id: 'REACT_SMIRK', label: 'Smirk', category: 'reaction', durationMs: 2200 },
  { id: 'REACT_HANDS_FACE', label: 'Hands to Face', category: 'reaction', durationMs: 2600 },
  { id: 'REACT_VOCAL_FEEL', label: 'Vocal Feel', category: 'reaction', durationMs: 2800 },
  { id: 'REACT_SIDE_GESTURE', label: 'Side Gesture', category: 'reaction', durationMs: 2400 },
  { id: 'REACT_POINT_BATTLE', label: 'Point Battle', category: 'reaction', durationMs: 3200 },
  { id: 'REACT_POINT_QR', label: 'Point QR 5×', category: 'reaction', durationMs: 3200 },
  { id: 'SHATTER_REACT', label: 'Shatter Boom', category: 'reaction', durationMs: 1950, rgbHit: true },
];

export const DJ_CLIP_BY_ID: Partial<Record<DjClipId, DjClipMeta>> = Object.fromEntries(
  DJ_CLIP_LIST.map((m) => [m.id, m]),
);

const STATE_FILES: Record<SpiderverseStateKey, string> = {
  idle_groove_1: `${PACK_BASE}/idle_groove_1.png`,
  idle_blink: `${PACK_BASE}/idle_blink.png`,
  talk_mid: `${PACK_BASE}/talk_mid.png`,
  talk_open: `${PACK_BASE}/talk_open.png`,
  talk_smile_open: `${PACK_BASE}/talk_smile_open.png`,
  vinyl_hold: `${PACK_BASE}/vinyl_hold.png`,
  mix_eq_focus: `${PACK_BASE}/mix_eq_focus.png`,
  hype_1: `${PACK_BASE}/hype_1.png`,
  react_hands_face: `${PACK_BASE}/react_hands_face.png`,
  react_vocal_feel: `${PACK_BASE}/react_vocal_feel.png`,
  react_side_gesture: `${PACK_BASE}/react_side_gesture.png`,
  react_whoa: `${PACK_BASE}/react_whoa.png`,
  react_laugh: `${PACK_BASE}/react_laugh.png`,
  react_smirk: `${PACK_BASE}/react_smirk.png`,
  react_point_battle: `${PACK_BASE}/react_point_battle.png`,
  react_point_qr: `${PACK_BASE}/react_point_qr.png`,
  shatter_coil: `${PACK_BASE}/shatter_coil.png`,
  shatter_boom: `${PACK_BASE}/shatter_boom.png`,
  nye_celebrate: `${PACK_BASE}/nye_celebrate.png`,
};

function sheetRange(id: SpiderverseSheetId, count: number): Record<string, string> {
  const out: Record<string, string> = {};
  for (let i = 0; i < count; i++) {
    out[`${id}_${i}`] = `${PACK_BASE}/frames/${id}_${i}.png`;
  }
  return out;
}

/** Complete flat map of all 43 preloaded Spider-Verse frame URLs keyed by frame id. */
export const SPIDERVERSE_FRAME_URLS: Record<string, string> = {
  ...STATE_FILES,
  ...sheetRange('cycle_a_pocket', 4),
  ...sheetRange('cycle_b_sway', 6),
  ...sheetRange('cycle_c_cue', 6),
  ...sheetRange('cycle_d_launch', 8),
};

export const SPIDERVERSE_FRAME_KEYS = Object.keys(SPIDERVERSE_FRAME_URLS);

const SHEET_SEQUENCES: Record<SpiderverseSheetId, string[]> = {
  // Ping-pong 4-frame pocket bounce: 0,1,2,3,2,1
  cycle_a_pocket: [0, 1, 2, 3, 2, 1].map((i) => `cycle_a_pocket_${i}`),
  // Ping-pong 6-frame shoulder-pop & cross-body sway: 0..5..1
  cycle_b_sway: [0, 1, 2, 3, 4, 5, 4, 3, 2, 1].map((i) => `cycle_b_sway_${i}`),
  // Sequential 6-frame laptop lean -> wide-arm wing sway -> one-ear left cue
  cycle_c_cue: [0, 1, 2, 3, 4, 5].map((i) => `cycle_c_cue_${i}`),
  // Sequential 8-frame coiled hover -> dip -> launch -> diagonal punch -> return
  cycle_d_launch: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `cycle_d_launch_${i}`),
};

export interface ClipSample {
  frameKey: string;
  rgbHit: boolean;
}

/**
 * Resolve which preloaded Spider-Verse frame to display for a prepared DJ clip at `elapsedMs`,
 * beat-quantized to the active track's BPM (flooring near comic 12 fps "on twos").
 */
export function resolveClipFrame(clip: DjClipId, elapsedMs: number, bpm = 115): ClipSample {
  const safeBpm = Math.max(70, Math.min(160, bpm || 115));
  const beatMs = 60000 / safeBpm;
  // Quantize to half-beat or full-beat steps for crisp hand-inked feel
  const t = Math.max(0, elapsedMs);

  switch (clip) {
    case 'IDLE_GROOVE': {
      const seq = SHEET_SEQUENCES.cycle_a_pocket;
      const idx = Math.floor(t / (beatMs * 0.9)) % seq.length;
      return { frameKey: seq[idx], rgbHit: false };
    }
    case 'SHOULDER_SWAY': {
      const seq = SHEET_SEQUENCES.cycle_b_sway;
      const idx = Math.floor(t / (beatMs * 0.72)) % seq.length;
      return { frameKey: seq[idx], rgbHit: false };
    }
    case 'WIDE_SWAY_CUE': {
      const seq = SHEET_SEQUENCES.cycle_c_cue;
      const step = Math.min(seq.length - 1, Math.floor(t / 460));
      return { frameKey: seq[step], rgbHit: false };
    }
    case 'DROP_LAUNCH': {
      const seq = SHEET_SEQUENCES.cycle_d_launch;
      const step = Math.min(seq.length - 1, Math.floor(t / 340));
      return { frameKey: seq[step], rgbHit: step === 5 || step === 6 };
    }
    case 'EQ_FOCUS': {
      return { frameKey: 'mix_eq_focus', rgbHit: false };
    }
    case 'VINYL_SWAP': {
      if (t < 2100) return { frameKey: 'vinyl_hold', rgbHit: false };
      if (t < 2520) return { frameKey: 'shatter_coil', rgbHit: false };
      return { frameKey: 'hype_1', rgbHit: t < 3100 };
    }
    case 'SHATTER_REACT': {
      if (t < 420) return { frameKey: 'shatter_coil', rgbHit: false };
      return { frameKey: 'shatter_boom', rgbHit: t < 1650 };
    }
    case 'REACT_HANDS_FACE':
      return { frameKey: 'react_hands_face', rgbHit: false };
    case 'REACT_VOCAL_FEEL':
      return { frameKey: 'react_vocal_feel', rgbHit: false };
    case 'REACT_SIDE_GESTURE':
      return { frameKey: 'react_side_gesture', rgbHit: false };
    case 'REACT_WHOA':
      return { frameKey: 'react_whoa', rgbHit: t < 900 };
    case 'REACT_LAUGH': {
      const step = Math.floor(t / 320) % 2;
      return { frameKey: step === 0 ? 'react_laugh' : 'talk_smile_open', rgbHit: false };
    }
    case 'REACT_SMIRK':
      return { frameKey: 'react_smirk', rgbHit: false };
    case 'REACT_POINT_BATTLE':
      return { frameKey: 'react_point_battle', rgbHit: false };
    case 'REACT_POINT_QR':
      return { frameKey: 'react_point_qr', rgbHit: false };
    case 'NYE_CELEBRATE': {
      const beatIdx = Math.floor(t / (beatMs * 0.85)) % 4;
      const frames = ['nye_celebrate', 'hype_1', 'cycle_d_launch_5', 'nye_celebrate'];
      return { frameKey: frames[beatIdx], rgbHit: beatIdx === 1 || beatIdx === 2 };
    }
    case 'TALK_CYCLE': {
      const frames: SpiderverseStateKey[] = ['idle_groove_1', 'talk_mid', 'talk_open', 'talk_smile_open'];
      const idx = Math.floor(t / 150) % frames.length;
      return { frameKey: frames[idx], rgbHit: false };
    }
  }
}

export interface LipSyncSegment {
  startMs: number;
  endMs: number;
  state: SpiderverseStateKey;
}

export interface LipSyncTimeline {
  totalMs: number;
  segments: LipSyncSegment[];
  sample: (elapsedMs: number) => SpiderverseStateKey;
}

const CLOSED_PUNCT_MS: Record<string, number> = {
  ',': 165,
  ';': 200,
  ':': 190,
  '.': 280,
  '!': 280,
  '?': 300,
  '…': 340,
  '—': 180,
};

function countSyllables(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!clean) return 1;
  if (clean.length <= 3) return 1;
  const trimmed = clean.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  const matches = trimmed.match(/[aeiouy]{1,2}/g);
  return Math.max(1, matches ? matches.length : 1);
}

/**
 * Deterministic text-to-lip-sync timeline scaled directly from sentence word count,
 * syllable clusters, and punctuation pauses (~2.6 words/sec) using ONLY pixel-locked
 * Batch 1 visemes (`idle_groove_1`, `talk_mid`, `talk_open`, `talk_smile_open`).
 */
export function buildLipSyncTimeline(text: string, excited = false): LipSyncTimeline {
  const segments: LipSyncSegment[] = [];
  let t = 0;

  const push = (state: SpiderverseStateKey, durMs: number) => {
    if (durMs <= 0) return;
    segments.push({ startMs: t, endMs: t + durMs, state });
    t += durMs;
  };

  const isHype = excited || /!/.test(text);
  const tokens = text.match(/[\w'’]+|[,;:.!?…—]+/g) ?? [];

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (/^[,;:.!?…—]+$/.test(tok)) {
      const pause = CLOSED_PUNCT_MS[tok[0]] ?? 180;
      push('idle_groove_1', pause);
      continue;
    }

    const syllables = countSyllables(tok);
    for (let s = 0; s < syllables; s++) {
      // Alternate wide open & mid-open across syllables; swap in happy smile open on hype lines
      const wide = isHype ? (s % 2 === 0 ? 'talk_smile_open' : 'talk_open') : s % 2 === 0 ? 'talk_open' : 'talk_mid';
      const mid: SpiderverseStateKey = s % 3 === 1 && isHype ? 'talk_smile_open' : 'talk_mid';
      const openDur = Math.max(85, Math.min(165, 115 + (tok.length > 6 ? 18 : 0)));
      push(s === 0 ? wide : s % 2 === 0 ? wide : mid, openDur);
      if (s < syllables - 1) {
        // Quick consonant closure between syllables inside multi-syllable words
        push('idle_groove_1', 42);
      }
    }

    // Natural word boundary closure
    push('idle_groove_1', 58);
  }

  // Ensure crisp closed ending hold
  if (segments.length === 0) {
    push('idle_groove_1', 200);
  }

  const totalMs = t;
  const sample = (elapsedMs: number): SpiderverseStateKey => {
    if (elapsedMs < 0 || elapsedMs >= totalMs) return 'idle_groove_1';
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      if (elapsedMs >= seg.startMs && elapsedMs < seg.endMs) return seg.state;
    }
    return 'idle_groove_1';
  };

  return { totalMs, segments, sample };
}
