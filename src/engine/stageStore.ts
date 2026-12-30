import { useSyncExternalStore } from 'react';
import { NYE_TARGET_ISO, type StageState } from './types';

export const initialState = (): StageState => ({
  host: 'team_blue_girl',
  expression: 'idle',
  actionClip: null,
  camera: 'booth_wide',
  venue: 'split_flap_terminal',
  sceneTransition: null,
  nowPlaying: null,
  battle: null,
  loopRunning: true,
  pausedAt: null,
  swapping: false,
  speech: null,
  shoutout: null,
  countdown: { targetMs: Date.parse(NYE_TARGET_ISO), dryRun: false },
  midnightAt: null,
  queue: [],
  audioMode: 'idle',
  audioRunning: false,
  voiceProvider: '—',
  remote: 'off',
});

type Listener = () => void;

/** Tiny external store shared by the engine controller and React components. */
export class StageStore {
  private state: StageState = initialState();
  private listeners = new Set<Listener>();

  get = () => this.state;

  subscribe = (l: Listener) => {
    this.listeners.add(l);
    return () => {
      this.listeners.delete(l);
    };
  };

  set(patch: Partial<StageState>) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((l) => l());
  }

  replace(next: StageState) {
    this.state = next;
    this.listeners.forEach((l) => l());
  }
}

export function useStageState(store: StageStore): StageState {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}
