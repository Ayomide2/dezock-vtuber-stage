import type { SpiderverseStateKey, TurntableControlEvent } from './spiderversePack';

export type { TurntableControlEvent };
export type GenreKey = 'hiphop' | 'rnb' | 'afrobeats' | 'amapiano' | 'house' | 'edm';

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
  /** 3D turntable / mixer control event driven while this step is active. */
  turntableEvent: TurntableControlEvent;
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
  /** Total extracted reference frames across all 6-panel pages (`pages * 6`). */
  frameCount: number;
  /** Number of 6-panel Mina-highlighted pose-replacement pages for this scene. */
  pageCount: number;
  /** Spine chapter anchor inside `playlist_flowchart.json`. */
  spineChapter: string;
  /** Primary 3D turntable / mixer control event for this scene. */
  turntableEvent: TurntableControlEvent;
  /** Human-readable description of what the 3D booth/turntables do during this scene. */
  controlSummary: string;
  /** Combined sub-moves observed in the continuous camera hold. */
  subBeats: GenreSubBeat[];
  /** Strictly chronological playback step loop mapped onto the static-mask Kitsune sprites. */
  steps: GenreActionStep[];
  /** Optional drop-in folder for user-generated 6-panel replacement PNGs (`{CUSTOM_PACK_BASE}/{id}/frame_01.png`). */
  customPackSubdir: string;
  /** Whether this sequence is reserved primarily for NYE peak / countdown celebration. */
  isPeakShowcase?: boolean;
}

export const GENRE_LABEL: Record<GenreKey, string> = {
  hiphop: 'Hip-Hop',
  rnb: 'R&B',
  afrobeats: 'Afrobeats',
  amapiano: 'Amapiano',
  house: 'House',
  edm: 'EDM',
};

/** Optional drop-in base path for user-generated MINA 6-panel replacement sprite sheets. */
export const CUSTOM_GENRE_PACK_BASE = '/assets/packs/kitsune_mina_genre';

/**
 * 6 Full Continuous DJ Long-Hold Scene Packs (25 six-panel pages = 150 frames total)
 * extracted from MINA Playgrnd Series (54:04, `/tmp/mina_analysis/mina_ref.mp4`)
 * covering the full open-format set: Hip-Hop -> R&B -> Afrobeats/Amapiano -> House -> EDM.
 *
 * Static porcelain Kitsune mask: ZERO lip-sync, ZERO blinking, ZERO facial expression changes.
 */
export const GENRE_ACTION_SEQUENCES: GenreActionSequence[] = [
  {
    id: 'hiphop_bounce_scene_1',
    genreKey: 'hiphop',
    genreLabel: 'Hip-Hop',
    label: 'Hip-Hop 1 · Booth Lean & Shoulder Pop',
    videoTimestamp: '15:11-15:27',
    durationSec: 16,
    frameCount: 24,
    pageCount: 4,
    spineChapter: 'ch3 (Hip-Hop Bounce · 15:11-15:27)',
    turntableEvent: 'platter_groove',
    controlSummary: 'Steady half-time platter pocket into mid-phrase EQ stab and clean crossfader reset.',
    customPackSubdir: 'hiphop_bounce_scene_1',
    subBeats: [
      {
        timestamp: '15:11-15:15',
        durationSec: 4,
        move: 'Wide booth lean & heavy half-time head-nod over deck platter.',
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
      { frameKey: 'hiphop_bounce_1_f01', beats: 0.5, turntableEvent: 'platter_groove' },
      { frameKey: 'hiphop_bounce_1_f02', beats: 0.5, turntableEvent: 'platter_groove' },
      { frameKey: 'hiphop_bounce_1_f03', beats: 0.5, turntableEvent: 'eq_sweep' },
      { frameKey: 'mix_knobs_2', beats: 0.5, turntableEvent: 'eq_sweep' },
      { frameKey: 'hiphop_bounce_1_f05', beats: 0.5, turntableEvent: 'crossfader_cut' },
      { frameKey: 'idle_groove_2', beats: 0.5, turntableEvent: 'platter_groove' },
    ],
  },
  {
    id: 'hiphop_scratch_scene_2',
    genreKey: 'hiphop',
    genreLabel: 'Hip-Hop',
    label: 'Hip-Hop 2 · Clap Hype & Crossfader Drop',
    videoTimestamp: '18:26-18:41',
    durationSec: 15,
    frameCount: 24,
    pageCount: 4,
    spineChapter: 'ch3 (Hip-Hop Peak · 18:26-18:41)',
    turntableEvent: 'scratch_right',
    controlSummary: 'Hype cut into right-deck scratch, crossfader cut through center, and left-deck scratch reply.',
    customPackSubdir: 'hiphop_scratch_scene_2',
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
        move: 'Deep right-side lean toward camera -> drop back onto crossfader.',
      },
    ],
    steps: [
      { frameKey: 'hiphop_scratch_2_f01', beats: 0.5, turntableEvent: 'hype_cut', rgbHit: true },
      { frameKey: 'hiphop_scratch_2_f02', beats: 0.5, turntableEvent: 'hype_cut' },
      { frameKey: 'react_point_battle', beats: 0.5, turntableEvent: 'drop_build' },
      { frameKey: 'scratch_right_1', beats: 0.5, turntableEvent: 'scratch_right' },
      { frameKey: 'scratch_right_2', beats: 0.5, turntableEvent: 'scratch_right' },
      { frameKey: 'mix_knobs_1', beats: 0.5, turntableEvent: 'crossfader_cut' },
      { frameKey: 'scratch_left_1', beats: 0.5, turntableEvent: 'scratch_left' },
      { frameKey: 'scratch_left_2', beats: 0.5, turntableEvent: 'scratch_left' },
    ],
  },
  {
    id: 'rnb_groove_scene_1',
    genreKey: 'rnb',
    genreLabel: 'R&B',
    label: 'R&B 1 · Smooth Groove & Wingspan Sway',
    videoTimestamp: '01:40-02:00',
    durationSec: 20,
    frameCount: 30,
    pageCount: 5,
    spineChapter: 'ch1 (R&B Pocket · 01:40-02:00)',
    turntableEvent: 'eq_sweep',
    controlSummary: 'Silky steady platter glide with gentle EQ filter sweep and smooth crossfader blend.',
    customPackSubdir: 'rnb_groove_scene_1',
    subBeats: [
      {
        timestamp: '01:40-01:46',
        durationSec: 7,
        move: 'Back-glance groove & smooth chest bounce swaying across the booth.',
      },
      {
        timestamp: '01:47-01:53',
        durationSec: 7,
        move: 'Head-tilt glide & sweeping wave hand motion tracking the vocal.',
      },
      {
        timestamp: '01:54-02:00',
        durationSec: 6,
        move: 'Wide open-arm wingspan sway settling gently back over the mixer.',
      },
    ],
    steps: [
      { frameKey: 'rnb_action_1_f01', beats: 0.5, turntableEvent: 'platter_groove' },
      { frameKey: 'rnb_action_1_f02', beats: 0.5, turntableEvent: 'platter_groove' },
      { frameKey: 'rnb_action_1_f03', beats: 0.5, turntableEvent: 'eq_sweep' },
      { frameKey: 'rnb_action_1_f04', beats: 0.5, turntableEvent: 'eq_sweep' },
      { frameKey: 'rnb_action_1_f05', beats: 0.5, turntableEvent: 'crossfader_cut' },
      { frameKey: 'rnb_action_1_f06', beats: 0.5, turntableEvent: 'platter_groove' },
    ],
  },
  {
    id: 'afro_amapiano_scene_1',
    genreKey: 'afrobeats',
    genreLabel: 'Afrobeats / Amapiano',
    label: 'Afro / Amapiano · Bounce & Deck Cue',
    videoTimestamp: '00:44-00:48 + 02:06-02:18',
    durationSec: 16,
    frameCount: 24,
    pageCount: 4,
    spineChapter: 'ch1 (Afro & Amapiano · 00:44-00:48, 02:06-02:18)',
    turntableEvent: 'cue_headphones',
    controlSummary: 'Log-drum platter bounce stepping into headphone cue, shaker EQ sculpt, and crossfader transition.',
    customPackSubdir: 'afro_amapiano_scene_1',
    subBeats: [
      {
        timestamp: '00:44-00:48',
        durationSec: 4,
        move: 'Double-arm shoulder bounce stepping down to turntable & laptop cue.',
      },
      {
        timestamp: '02:06-02:12',
        durationSec: 7,
        move: 'High wave -> jog-wheel/mixer bounce riding percussion shakers.',
      },
      {
        timestamp: '02:13-02:18',
        durationSec: 5,
        move: 'Fader sculpt & warm side-palm gesture into next phrase.',
      },
    ],
    steps: [
      { frameKey: 'amapiano_action_1_f01', beats: 0.5, turntableEvent: 'platter_groove' },
      { frameKey: 'amapiano_action_1_f02', beats: 0.5, turntableEvent: 'cue_headphones' },
      { frameKey: 'amapiano_action_1_f03', beats: 0.5, turntableEvent: 'eq_sweep', rgbHit: true },
      { frameKey: 'amapiano_action_1_f04', beats: 0.5, turntableEvent: 'platter_groove' },
      { frameKey: 'amapiano_action_1_f05', beats: 0.5, turntableEvent: 'eq_sweep' },
      { frameKey: 'amapiano_action_1_f06', beats: 0.5, turntableEvent: 'crossfader_cut' },
    ],
  },
  {
    id: 'house_groove_scene_1',
    genreKey: 'house',
    genreLabel: 'House',
    label: 'House 1 · 4×4 Lock & Arm Swing',
    videoTimestamp: '47:49-48:04',
    durationSec: 15,
    frameCount: 24,
    pageCount: 4,
    spineChapter: 'ch7 (House Peak 4×4 · 47:49-48:04)',
    turntableEvent: 'crossfader_cut',
    controlSummary: 'Four-on-the-floor platter lock ramping through EQ sweep, tension build, hype cut, and phrase crossfade.',
    customPackSubdir: 'house_groove_scene_1',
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
        move: 'Big sweeping arm swing & torso turn -> rhythmic double-hand clap groove.',
      },
    ],
    steps: [
      { frameKey: 'house_groove_1_f01', beats: 0.5, turntableEvent: 'platter_groove' },
      { frameKey: 'mix_knobs_2', beats: 0.5, turntableEvent: 'eq_sweep' },
      { frameKey: 'house_groove_1_f03', beats: 0.5, turntableEvent: 'drop_build', rgbHit: true },
      { frameKey: 'drop_build', beats: 0.5, turntableEvent: 'drop_build' },
      { frameKey: 'hype_1', beats: 0.5, turntableEvent: 'hype_cut' },
      { frameKey: 'house_groove_1_f06', beats: 0.5, turntableEvent: 'crossfader_cut' },
    ],
  },
  {
    id: 'edm_peak_drop_scene_1',
    genreKey: 'edm',
    genreLabel: 'EDM',
    label: 'EDM 1 · Festival Build & Sky Salute',
    videoTimestamp: '53:14-53:28',
    durationSec: 14,
    frameCount: 24,
    pageCount: 4,
    spineChapter: 'ch7 (EDM Festival Peak · 53:14-53:28)',
    turntableEvent: 'nye_burst',
    controlSummary: 'Festival tension drop_build escalating into hype_cut and peak nye_burst lighting/EQ surge.',
    customPackSubdir: 'edm_peak_drop_scene_1',
    isPeakShowcase: true,
    subBeats: [
      {
        timestamp: '53:14-53:17',
        durationSec: 4,
        move: 'Right arm sky-high celebratory salute holding peak tension over booth.',
      },
      {
        timestamp: '53:18-53:21',
        durationSec: 4,
        move: 'High-energy pocket chest bounce & punchy head-nod on drop.',
      },
      {
        timestamp: '53:22-53:28',
        durationSec: 6,
        move: 'Victory double-arm salute & wide wave celebrating NYE 2027 drop.',
      },
    ],
    steps: [
      { frameKey: 'edm_peak_1_f01', beats: 0.5, turntableEvent: 'drop_build', rgbHit: true },
      { frameKey: 'edm_peak_1_f02', beats: 0.5, turntableEvent: 'drop_build' },
      { frameKey: 'edm_peak_1_f03', beats: 0.5, turntableEvent: 'hype_cut', rgbHit: true },
      { frameKey: 'edm_peak_1_f04', beats: 0.5, turntableEvent: 'hype_cut' },
      { frameKey: 'nye_celebrate', beats: 0.75, turntableEvent: 'nye_burst', rgbHit: true },
      { frameKey: 'hype_2', beats: 0.5, turntableEvent: 'hype_cut' },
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
  if (
    g.includes('edm') ||
    g.includes('festival') ||
    g.includes('big room') ||
    g.includes('dubstep') ||
    g.includes('bass') ||
    g.includes('melodic edm') ||
    g.includes('tech house')
  ) {
    return 'edm';
  }
  if (
    g.includes('house') ||
    g.includes('french house') ||
    g.includes('groove house') ||
    g.includes('afro-house') ||
    g.includes('afrohouse') ||
    g.includes('dance') ||
    g.includes('electronic')
  ) {
    return 'house';
  }
  if (g.includes('hip-hop') || g.includes('hiphop') || g.includes('rap') || g.includes('trap')) {
    return 'hiphop';
  }
  if (g.includes('amapiano')) return 'amapiano';
  if (g.includes('afrobeats') || g.includes('afropop') || g.includes('alté') || g.includes('alte')) {
    return 'afrobeats';
  }
  if (g.includes('r&b') || g.includes('rnb') || g.includes('soul')) {
    return 'rnb';
  }
  return 'house';
}

export function getSequencesForGenre(genreKey: GenreKey, includePeakShowcase = false): GenreActionSequence[] {
  if (genreKey === 'amapiano') {
    const afro = GENRE_ACTION_SEQUENCES.filter((s) => s.genreKey === 'afrobeats');
    if (afro.length > 0) return afro;
  }
  const primary = GENRE_ACTION_SEQUENCES.filter(
    (s) => s.genreKey === genreKey && (includePeakShowcase || !s.isPeakShowcase),
  );
  if (primary.length > 0) return primary;
  const fallbackWithPeak = GENRE_ACTION_SEQUENCES.filter((s) => s.genreKey === genreKey);
  return fallbackWithPeak.length > 0 ? fallbackWithPeak : [GENRE_ACTION_SEQUENCES[0]];
}

/**
 * Build an optional custom sprite URL for future user-generated MINA genre sheets.
 * Drop 1-indexed PNGs (`frame_01.png`, ...) into `/public/assets/packs/kitsune_mina_genre/<actionId>/`.
 */
export function getCustomGenreFrameUrl(actionId: string, stepIndex: number): string {
  const n = String(stepIndex + 1).padStart(2, '0');
  return `${CUSTOM_GENRE_PACK_BASE}/${actionId}/frame_${n}.png`;
}

export interface GenreFrameSample {
  frameKey: string;
  actionId: string;
  actionLabel: string;
  rgbHit: boolean;
  turntableEvent: TurntableControlEvent;
}

function sampleSequenceAt(seq: GenreActionSequence, elapsedMs: number, bpm: number): GenreFrameSample {
  const safeBpm = Math.max(70, Math.min(160, bpm || 120));
  const beatMs = 60000 / safeBpm;
  const totalBeats = seq.steps.reduce((acc, s) => acc + Math.max(0.25, s.beats), 0) || 1;
  const tBeats = (Math.max(0, elapsedMs) / beatMs) % totalBeats;

  let cursor = 0;
  for (const step of seq.steps) {
    cursor += Math.max(0.25, step.beats);
    if (tBeats < cursor) {
      return {
        frameKey: step.frameKey,
        actionId: seq.id,
        actionLabel: seq.label,
        rgbHit: Boolean(step.rgbHit),
        turntableEvent: step.turntableEvent,
      };
    }
  }
  const last = seq.steps[seq.steps.length - 1];
  return {
    frameKey: last?.frameKey ?? 'idle_groove_1',
    actionId: seq.id,
    actionLabel: seq.label,
    rgbHit: Boolean(last?.rgbHit),
    turntableEvent: last?.turntableEvent ?? seq.turntableEvent,
  };
}

/**
 * Resolve a specific MINA genre action sequence by `actionId` at `elapsedMs`,
 * quantized to the active track's `bpm`.
 */
export function resolveGenreSequenceFrame(actionId: string, elapsedMs: number, bpm = 120): GenreFrameSample {
  const seq = GENRE_ACTION_BY_ID[actionId] ?? GENRE_ACTION_SEQUENCES[0];
  return sampleSequenceAt(seq, elapsedMs, bpm);
}

/**
 * Automatically rotate through the MINA genre choreography sequences matching `genreKey`
 * over `elapsedMs`.
 */
export function resolveGenreActionFrame(genreKey: GenreKey, elapsedMs: number, bpm = 120): GenreFrameSample {
  const pool = getSequencesForGenre(genreKey, genreKey === 'edm');
  const safeBpm = Math.max(70, Math.min(160, bpm || 120));
  const beatMs = 60000 / safeBpm;
  const t = Math.max(0, elapsedMs);

  const cycleLengths = pool.map((seq) =>
    Math.max(1, seq.steps.reduce((acc, s) => acc + Math.max(0.25, s.beats), 0)) * beatMs,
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
