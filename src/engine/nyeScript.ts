import type { CameraPreset, Mood } from './types';

/**
 * Run-of-show for EST midnight New Year's 2027 (New York • Toronto), 2027-01-01T05:00:00Z.
 * `at` is seconds before midnight (negative = after). Mirrors persona/nye_2027_script.json.
 */
export interface NyeBeat {
  at: number;
  text: string;
  mood: Mood;
  camera?: CameraPreset;
  burst?: boolean;
}

export const LAUNCH_SPEECH =
  "One minute to 2027, family. Tonight is more than a countdown — it's a launch. " +
  'One Minute One Stories is live: every story you watch is one you shape. ' +
  'Vote on the next song with five times the power, build your own interactive stage for free at 1m1stories.com, ' +
  "and let's step into the new year together. Team Blue, we are LIVE!";

export const NYE_BEATS: NyeBeat[] = [
  { at: 300, mood: 'hype', camera: 'booth_wide', text: "Five minutes to midnight in New York and Toronto! Lock in your votes, the room is about to go crazy." },
  { at: 60, mood: 'celebrate', camera: 'host_closeup', text: LAUNCH_SPEECH },
  { at: 15, mood: 'hype', camera: 'booth_wide', text: 'Fifteen seconds! Everybody on the count with me.' },
  { at: 10, mood: 'celebrate', camera: 'booth_wide', text: 'Ten! Nine! Eight! Seven! Six! Five! Four! Three! Two! One!' },
  { at: 0, mood: 'celebrate', camera: 'booth_wide', burst: true, text: "Happy New Year 2027! One Minute One Stories is live! Let's gooo!" },
  { at: -30, mood: 'hype', camera: 'turntable_macro', text: "That's midnight, family! After-party mode: next vinyl is on you. Vote now." },
];

export const NYE_DRY_RUN_BEATS: NyeBeat[] = NYE_BEATS.filter((b) => b.at <= 10 && b.at !== -30);
