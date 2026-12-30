import type { SpiderverseStateKey } from './spiderversePack';

export type GenreKey = 'amapiano' | 'afrobeats' | 'rnb' | 'hiphop' | 'afrohouse';

export interface GenreSubBeat {
  /** Exact timestamp range inside MINA Playgrnd Series (54:04). */
  timestamp: string;
  /** Duration of this sub-move in seconds. */
  durationSec: number;
  /** Grounded visual description of Mina's body/arm/booth choreography. */
  move: string;
}

export interface GenreActionStep {
  /** Existing static-mask Kitsune sprite key used today (zero blink/lip-sync). */
  frameKey: Exclude<SpiderverseStateKey, 'idle_blink'>;
  /** Beat count for this step when quantized to track BPM. */
  beats: number;
  /** Optional Spider-Verse RGB chromatic aberration punch on the accent beat. */
  rgbHit?: boolean;
}

export interface GenreActionSequence {
  id: string;
  genreKey: GenreKey;
  genreLabel: string;
  label: string;
  /** Video hold range in MINA Playgrnd Series (`MM:SS-MM:SS`). */
  videoTimestamp: string;
  durationSec: number;
  /** Number of extracted reference frames in the contact sheet / analysis pass. */
  frameCount: number;
  /** Spine chapter anchor inside `playlist_flowchart.json`. */
  spineChapter: string;
  /** Combined sub-moves observed in the continuous camera hold. */
  subBeats: GenreSubBeat[];
  /** Playback step loop mapped onto the 25 static-mask Kitsune sprites. */
  steps: GenreActionStep[];
  /** Optional drop-in folder for future bespoke Nano Banana sprite sheets (`{CUSTOM_PACK_BASE}/{id}/frame_01.png`). */
  customPackSubdir: string;
  /** Whether this sequence is reserved primarily for NYE peak / countdown celebration. */
  isPeakShowcase?: boolean;
}

export const GENRE_LABEL: Record<GenreKey, string> = {
  amapiano: 'Amapiano',
  afrobeats: 'Afrobeats',
  rnb: 'R&B',
  hiphop: 'Hip-Hop',
  afrohouse: 'Afro-House',
};

/** Optional drop-in base path for user-generated MINA genre sprite sheets. */
export const CUSTOM_GENRE_PACK_BASE = '/assets/packs/kitsune_mina_genre';

/**
 * 11 Genre-Mapped Continuous DJ Long-Hold Action Sequences extracted from
 * MINA Playgrnd Series (54:04, `/tmp/mina_analysis/mina_ref.mp4`).
 *
 * Static porcelain Kitsune mask: ZERO lip-sync or blinking — all expression comes
 * from shoulder pops, head tilts, hand/arm choreography, headphone cueing, and deck work.
 */
export const GENRE_ACTION_SEQUENCES: GenreActionSequence[] = [
  {
    id: 'amapiano_action_1',
    genreKey: 'amapiano',
    genreLabel: 'Amapiano',
    label: 'Amapiano 1 · Bounce & Laptop Cue',
    videoTimestamp: '00:43-00:48',
    durationSec: 5,
    frameCount: 10,
    spineChapter: 'ch1 (Opener · 00:00-06:35)',
    customPackSubdir: 'amapiano_action_1',
    subBeats: [
      {
        timestamp: '00:43-00:46',
        durationSec: 3,
        move: 'Dance Sequence 1: side-angle shoulder bounce behind laptop stepping into front-facing double-arm raise with alternating index-finger point & chest groove.',
      },
      {
        timestamp: '00:46-00:48',
        durationSec: 2,
        move: 'Turntable & Laptop Cue: drops smoothly onto CDJ mixer and reaches right arm across to cue laptop / turntable before crowd cut.',
      },
    ],
    steps: [
      { frameKey: 'idle_groove_1', beats: 1 },
      { frameKey: 'hype_1', beats: 1 },
      { frameKey: 'react_point_battle', beats: 1, rgbHit: true },
      { frameKey: 'hype_2', beats: 1 },
      { frameKey: 'mix_knobs_1', beats: 1 },
      { frameKey: 'scratch_right_1', beats: 1 },
      { frameKey: 'cue_headphones', beats: 1 },
      { frameKey: 'mix_knobs_2', beats: 1 },
    ],
  },
  {
    id: 'amapiano_action_2',
    genreKey: 'amapiano',
    genreLabel: 'Amapiano',
    label: 'Amapiano 2 · Log-Drum Sky Point',
    videoTimestamp: '29:10-29:26',
    durationSec: 16,
    frameCount: 16,
    spineChapter: 'ch5 (Percussive Lift · 27:23-35:43)',
    customPackSubdir: 'amapiano_action_2',
    subBeats: [
      {
        timestamp: '29:10-29:14',
        durationSec: 4,
        move: 'Low forward lean into decks -> double-hand log-drum shoulder bounce -> left-hand fader touch.',
      },
      {
        timestamp: '29:15-29:20',
        durationSec: 6,
        move: 'Side-profile shoulder roll & two-hand chest rhythm, snapping back front onto the log-drum pocket.',
      },
      {
        timestamp: '29:21-29:26',
        durationSec: 6,
        move: 'Big diagonal right-arm sky point (29:22) -> hand-behind-head groove (29:23) -> two-hand drop bounce & calm reset.',
      },
    ],
    steps: [
      { frameKey: 'mix_knobs_1', beats: 2 },
      { frameKey: 'idle_groove_2', beats: 2 },
      { frameKey: 'scratch_left_1', beats: 1 },
      { frameKey: 'talk_mid', beats: 1 },
      { frameKey: 'idle_groove_1', beats: 2 },
      { frameKey: 'react_point_qr', beats: 2, rgbHit: true },
      { frameKey: 'drop_build', beats: 2 },
      { frameKey: 'hype_2', beats: 2 },
      { frameKey: 'idle_groove_2', beats: 2 },
    ],
  },
  {
    id: 'rnb_action_1',
    genreKey: 'rnb',
    genreLabel: 'R&B',
    label: 'R&B 1 · Pocket Sway & Wingspan',
    videoTimestamp: '01:40-02:00',
    durationSec: 20,
    frameCount: 20,
    spineChapter: 'ch1 (Jersey/R&B Flip · 00:00-06:35)',
    customPackSubdir: 'rnb_action_1',
    subBeats: [
      {
        timestamp: '01:40-01:46',
        durationSec: 6,
        move: 'Over-shoulder crowd check-in, turn front into rhythmic chest-level two-hand pocket groove & shoulder roll.',
      },
      {
        timestamp: '01:47-01:54',
        durationSec: 8,
        move: 'Hands pull near collarbone -> wide open-arm sway -> cross-arm clasp & head-tilt shy-groove react -> upright pocket reset.',
      },
      {
        timestamp: '01:55-02:00',
        durationSec: 6,
        move: 'Sweeping right-to-left diagonal arm wave across booth -> raised hand hype -> wide wingspan embrace.',
      },
    ],
    steps: [
      { frameKey: 'idle_groove_1', beats: 2 },
      { frameKey: 'talk_open', beats: 2 },
      { frameKey: 'idle_groove_2', beats: 2 },
      { frameKey: 'react_smirk', beats: 2 },
      { frameKey: 'react_laugh', beats: 2 },
      { frameKey: 'talk_mid', beats: 2 },
      { frameKey: 'shatter_coil', beats: 2 },
      { frameKey: 'hype_1', beats: 2, rgbHit: true },
      { frameKey: 'nye_celebrate', beats: 2 },
      { frameKey: 'idle_groove_1', beats: 2 },
    ],
  },
  {
    id: 'rnb_action_2',
    genreKey: 'rnb',
    genreLabel: 'R&B',
    label: 'R&B 2 · Vocal Pocket & Dual-Deck EQ',
    videoTimestamp: '10:28-10:44',
    durationSec: 16,
    frameCount: 16,
    spineChapter: 'ch2 (R&B Remix Pocket · 06:35-12:45)',
    customPackSubdir: 'rnb_action_2',
    subBeats: [
      {
        timestamp: '10:28-10:33',
        durationSec: 5,
        move: 'Centered two-hand EQ & fader sculpting with smooth torso sway.',
      },
      {
        timestamp: '10:34-10:38',
        durationSec: 5,
        move: 'Right-hand chest tap & head-nod groove with subtle side glance.',
      },
      {
        timestamp: '10:39-10:44',
        durationSec: 6,
        move: 'Crisp dual-deck knob adjustment -> forward lean into open vocal pocket.',
      },
    ],
    steps: [
      { frameKey: 'mix_knobs_1', beats: 2 },
      { frameKey: 'mix_knobs_2', beats: 2 },
      { frameKey: 'idle_groove_2', beats: 2 },
      { frameKey: 'talk_smile_open', beats: 2 },
      { frameKey: 'cue_headphones', beats: 2 },
      { frameKey: 'mix_knobs_2', beats: 2 },
      { frameKey: 'idle_groove_1', beats: 2 },
      { frameKey: 'talk_mid', beats: 2 },
    ],
  },
  {
    id: 'afrobeats_action_1',
    genreKey: 'afrobeats',
    genreLabel: 'Afrobeats',
    label: 'Afrobeats 1 · Wave, Jog & Guest Palm',
    videoTimestamp: '02:06-02:18',
    durationSec: 12,
    frameCount: 12,
    spineChapter: 'ch1 -> ch4 Bridge (02:06-02:18)',
    customPackSubdir: 'afrobeats_action_1',
    subBeats: [
      {
        timestamp: '02:06-02:08',
        durationSec: 2,
        move: 'Right arm raised high crowd wave while left hand stays anchored on deck.',
      },
      {
        timestamp: '02:08-02:13',
        durationSec: 5,
        move: 'Drops into rhythmic CDJ jog-wheel & mixer fader work with steady head-nod & shoulder bounce.',
      },
      {
        timestamp: '02:14-02:18',
        durationSec: 5,
        move: 'Turns left toward booth guest with expressive open-palm hand gesture & shoulder tilt.',
      },
    ],
    steps: [
      { frameKey: 'hype_1', beats: 2 },
      { frameKey: 'scratch_right_1', beats: 1 },
      { frameKey: 'scratch_right_2', beats: 1 },
      { frameKey: 'mix_knobs_1', beats: 2 },
      { frameKey: 'mix_knobs_2', beats: 2 },
      { frameKey: 'talk_open', beats: 2 },
      { frameKey: 'react_point_battle', beats: 2 },
    ],
  },
  {
    id: 'afrobeats_action_2',
    genreKey: 'afrobeats',
    genreLabel: 'Afrobeats',
    label: 'Afrobeats 2 · Essence Chest Sway',
    videoTimestamp: '39:19-39:29',
    durationSec: 10,
    frameCount: 10,
    spineChapter: 'ch6 (R&B × Afrobeats · 35:43-42:47)',
    customPackSubdir: 'afrobeats_action_2',
    subBeats: [
      {
        timestamp: '39:19-39:22',
        durationSec: 3,
        move: 'Warm side-profile waist & shoulder sway looking left across the booth.',
      },
      {
        timestamp: '39:23-39:25',
        durationSec: 3,
        move: 'Both hands brought to chest in heartfelt singalong groove.',
      },
      {
        timestamp: '39:26-39:29',
        durationSec: 4,
        move: 'Arms swing wide open & overhead in joyful celebration before dropping back to decks.',
      },
    ],
    steps: [
      { frameKey: 'idle_groove_1', beats: 2 },
      { frameKey: 'react_smirk', beats: 2 },
      { frameKey: 'talk_smile_open', beats: 2 },
      { frameKey: 'hype_2', beats: 2, rgbHit: true },
      { frameKey: 'nye_celebrate', beats: 2 },
      { frameKey: 'mix_knobs_1', beats: 2 },
    ],
  },
  {
    id: 'hiphop_action_1',
    genreKey: 'hiphop',
    genreLabel: 'Hip-Hop',
    label: 'Hip-Hop 1 · Booth Lean & Shoulder Pop',
    videoTimestamp: '15:11-15:27',
    durationSec: 16,
    frameCount: 16,
    spineChapter: 'ch3 (Hip-Hop Bounce · 12:45-20:44)',
    customPackSubdir: 'hiphop_action_1',
    subBeats: [
      {
        timestamp: '15:11-15:15',
        durationSec: 4,
        move: 'Wide booth lean & heavy half-time head-nod over CDJ platter.',
      },
      {
        timestamp: '15:16-15:21',
        durationSec: 6,
        move: 'Right-hand mixer stab -> sharp torso pivot & alternating shoulder pop.',
      },
      {
        timestamp: '15:22-15:27',
        durationSec: 6,
        move: 'Double-hand chest bounce & confident upright pocket reset.',
      },
    ],
    steps: [
      { frameKey: 'scratch_left_1', beats: 2 },
      { frameKey: 'scratch_left_2', beats: 2 },
      { frameKey: 'mix_knobs_2', beats: 2 },
      { frameKey: 'shatter_coil', beats: 2 },
      { frameKey: 'drop_build', beats: 2 },
      { frameKey: 'idle_groove_2', beats: 2 },
      { frameKey: 'react_smirk', beats: 2 },
    ],
  },
  {
    id: 'hiphop_action_2',
    genreKey: 'hiphop',
    genreLabel: 'Hip-Hop',
    label: 'Hip-Hop 2 · Clap Hype & Crossfader Drop',
    videoTimestamp: '18:26-18:41',
    durationSec: 15,
    frameCount: 15,
    spineChapter: 'ch3 (Hip-Hop Peak · 12:45-20:44)',
    customPackSubdir: 'hiphop_action_2',
    subBeats: [
      {
        timestamp: '18:26-18:29',
        durationSec: 3,
        move: 'Double arms raised overhead clap & hype bounce.',
      },
      {
        timestamp: '18:30-18:34',
        durationSec: 5,
        move: 'Fierce front-facing shoulder drop & decisive finger point.',
      },
      {
        timestamp: '18:35-18:41',
        durationSec: 7,
        move: 'Deep right-side lean toward crowd -> drop back onto crossfader.',
      },
    ],
    steps: [
      { frameKey: 'hype_1', beats: 2, rgbHit: true },
      { frameKey: 'hype_2', beats: 2 },
      { frameKey: 'react_point_battle', beats: 2 },
      { frameKey: 'react_whoa', beats: 2, rgbHit: true },
      { frameKey: 'scratch_right_1', beats: 1 },
      { frameKey: 'scratch_right_2', beats: 1 },
      { frameKey: 'mix_knobs_1', beats: 2 },
    ],
  },
  {
    id: 'afrohouse_action_1',
    genreKey: 'afrohouse',
    genreLabel: 'Afro-House',
    label: 'Afro-House 1 · 4×4 Lock & Arm Swing',
    videoTimestamp: '47:49-48:04',
    durationSec: 15,
    frameCount: 15,
    spineChapter: 'ch7 (Late-Night Afro Finale · 42:47-54:04)',
    customPackSubdir: 'afrohouse_action_1',
    subBeats: [
      {
        timestamp: '47:49-47:51',
        durationSec: 3,
        move: 'Locked-in mixer sweep with driving four-on-the-floor head-nod.',
      },
      {
        timestamp: '47:52-47:56',
        durationSec: 5,
        move: 'Right-arm punch-point hype -> rhythmic two-hand chest pump.',
      },
      {
        timestamp: '47:57-48:04',
        durationSec: 7,
        move: 'Big sweeping arm swing & torso turn -> double-hand rhythmic clap groove.',
      },
    ],
    steps: [
      { frameKey: 'mix_knobs_1', beats: 2 },
      { frameKey: 'mix_knobs_2', beats: 2 },
      { frameKey: 'react_point_qr', beats: 2, rgbHit: true },
      { frameKey: 'drop_build', beats: 2 },
      { frameKey: 'hype_1', beats: 2 },
      { frameKey: 'hype_2', beats: 2 },
      { frameKey: 'idle_groove_1', beats: 2 },
    ],
  },
  {
    id: 'afrohouse_action_2',
    genreKey: 'afrohouse',
    genreLabel: 'Afro-House',
    label: 'Afro-House 2 · Wingspan & Ear-Cup Cue',
    videoTimestamp: '50:29-50:41',
    durationSec: 12,
    frameCount: 12,
    spineChapter: 'ch7 (Late-Night Afro Finale · 42:47-54:04)',
    customPackSubdir: 'afrohouse_action_2',
    subBeats: [
      {
        timestamp: '50:29-50:32',
        durationSec: 4,
        move: 'Deep lean & sweeping left-arm extension across the DJ booth.',
      },
      {
        timestamp: '50:33-50:36',
        durationSec: 4,
        move: 'Focused CDJ jog-wheel & fader transition.',
      },
      {
        timestamp: '50:37-50:41',
        durationSec: 4,
        move: 'Wide wingspan open-arm sway (50:39) -> crisp left-hand headphone ear-cup cue while right hand rides EQ (50:40-50:41).',
      },
    ],
    steps: [
      { frameKey: 'scratch_left_1', beats: 1 },
      { frameKey: 'scratch_left_2', beats: 1 },
      { frameKey: 'mix_knobs_2', beats: 2 },
      { frameKey: 'vinyl_hold', beats: 2 },
      { frameKey: 'shatter_boom', beats: 2, rgbHit: true },
      { frameKey: 'cue_headphones', beats: 2 },
      { frameKey: 'mix_knobs_1', beats: 2 },
    ],
  },
  {
    id: 'nye_peak_action_1',
    genreKey: 'afrohouse',
    genreLabel: 'Afro-House / NYE Peak',
    label: 'NYE Peak 1 · Sky Salute & Sign-Off',
    videoTimestamp: '53:14-53:28',
    durationSec: 14,
    frameCount: 14,
    spineChapter: 'ch7 (Resurgence Finale · 52:30-54:04)',
    customPackSubdir: 'nye_peak_action_1',
    isPeakShowcase: true,
    subBeats: [
      {
        timestamp: '53:14-53:17',
        durationSec: 4,
        move: 'Right arm sky-high celebratory salute over the booth.',
      },
      {
        timestamp: '53:18-53:21',
        durationSec: 4,
        move: 'Energetic pocket chest bounce & crowd nod.',
      },
      {
        timestamp: '53:22-53:28',
        durationSec: 6,
        move: 'Victory two-finger salute & wide crowd wave -> celebratory NYE sign-off.',
      },
    ],
    steps: [
      { frameKey: 'hype_1', beats: 2, rgbHit: true },
      { frameKey: 'idle_groove_2', beats: 2 },
      { frameKey: 'nye_celebrate', beats: 4, rgbHit: true },
      { frameKey: 'hype_2', beats: 2 },
      { frameKey: 'talk_smile_open', beats: 2 },
    ],
  },
];

export const GENRE_ACTION_BY_ID: Record<string, GenreActionSequence> = Object.fromEntries(
  GENRE_ACTION_SEQUENCES.map((seq) => [seq.id, seq]),
);

/**
 * Infer canonical `GenreKey` from free-form track `genre` or `genreTag` strings
 * in `playlist.json` / `playlist_flowchart.json`.
 */
export function inferGenreKey(genre?: string): GenreKey {
  const g = (genre ?? '').toLowerCase();
  if (g.includes('amapiano')) return 'amapiano';
  if (g.includes('afro-house') || g.includes('afrohouse') || g.includes('groove house') || g.includes('house')) {
    return 'afrohouse';
  }
  if (g.includes('hip-hop') || g.includes('hiphop') || g.includes('rap') || g.includes('trap')) {
    return 'hiphop';
  }
  if (g.includes('afrobeats') || g.includes('afropop') || g.includes('alté') || g.includes('alte')) {
    return 'afrobeats';
  }
  if (g.includes('r&b') || g.includes('rnb') || g.includes('soul')) {
    return 'rnb';
  }
  return 'afrobeats';
}

export function getSequencesForGenre(genreKey: GenreKey, includePeakShowcase = false): GenreActionSequence[] {
  const primary = GENRE_ACTION_SEQUENCES.filter(
    (s) => s.genreKey === genreKey && (includePeakShowcase || !s.isPeakShowcase),
  );
  return primary.length > 0 ? primary : [GENRE_ACTION_SEQUENCES[0]];
}

/**
 * Build an optional custom sprite URL for future user-generated MINA genre sheets.
 * Drop 1-indexed PNGs (`frame_01.png`, ...) into `/public/assets/packs/kitsune_mina_genre/<actionId>/`.
 */
export function getCustomGenreFrameUrl(actionId: string, stepIndex: number): string {
  const n = String(stepIndex + 1).padStart(2, '0');
  return `${CUSTOM_GENRE_PACK_BASE}/${actionId}/frame_${n}.png`;
}

function sampleSequenceAt(
  seq: GenreActionSequence,
  elapsedMs: number,
  bpm: number,
): { frameKey: string; actionId: string; actionLabel: string; rgbHit: boolean } {
  const safeBpm = Math.max(70, Math.min(160, bpm || 115));
  const beatMs = 60000 / safeBpm;
  const totalBeats = seq.steps.reduce((acc, s) => acc + Math.max(1, s.beats), 0) || 1;
  const tBeats = (Math.max(0, elapsedMs) / beatMs) % totalBeats;

  let cursor = 0;
  for (const step of seq.steps) {
    cursor += Math.max(1, step.beats);
    if (tBeats < cursor) {
      return {
        frameKey: step.frameKey,
        actionId: seq.id,
        actionLabel: seq.label,
        rgbHit: Boolean(step.rgbHit),
      };
    }
  }
  const last = seq.steps[seq.steps.length - 1];
  return {
    frameKey: last?.frameKey ?? 'idle_groove_1',
    actionId: seq.id,
    actionLabel: seq.label,
    rgbHit: Boolean(last?.rgbHit),
  };
}

/**
 * Resolve a specific MINA genre action sequence by `actionId` at `elapsedMs`,
 * quantized to the active track's `bpm`.
 */
export function resolveGenreSequenceFrame(
  actionId: string,
  elapsedMs: number,
  bpm = 115,
): { frameKey: string; actionId: string; actionLabel: string; rgbHit: boolean } {
  const seq = GENRE_ACTION_BY_ID[actionId] ?? GENRE_ACTION_SEQUENCES[0];
  return sampleSequenceAt(seq, elapsedMs, bpm);
}

/**
 * Automatically rotate through the MINA genre choreography sequences matching `genreKey`
 * over `elapsedMs` (switching cleanly between `_action_1` and `_action_2` every sequence cycle).
 */
export function resolveGenreActionFrame(
  genreKey: GenreKey,
  elapsedMs: number,
  bpm = 115,
): { frameKey: string; actionId: string; actionLabel: string; rgbHit: boolean } {
  const pool = getSequencesForGenre(genreKey, false);
  const safeBpm = Math.max(70, Math.min(160, bpm || 115));
  const beatMs = 60000 / safeBpm;
  const t = Math.max(0, elapsedMs);

  const cycleLengths = pool.map((seq) =>
    Math.max(1, seq.steps.reduce((acc, s) => acc + Math.max(1, s.beats), 0)) * beatMs,
  );
  const totalCycleMs = cycleLengths.reduce((a, b) => a + b, 0) || beatMs * 8;
  let rem = t % totalCycleMs;

  for (let i = 0; i < pool.length; i++) {
    if (rem < cycleLengths[i]) {
      return sampleSequenceAt(pool[i], rem, safeBpm);
    }
    rem -= cycleLengths[i];
  }
  return sampleSequenceAt(pool[0], rem, safeBpm);
}
