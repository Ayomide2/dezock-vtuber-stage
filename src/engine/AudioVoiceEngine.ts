import { requestFishAudioTts, TTS_URL } from './liveApi';
import type { HostId, Mood, SfxKind, Track } from './types';

/**
 * AudioVoiceEngine
 * ----------------
 * 1. Dual-deck DJ mixer (Deck A / Deck B + procedural demo groove) with per-deck BiquadFilter
 *    sweeps and equal-power crossfades, supporting R2/HTTPS streams, Epidemic previews, and local
 *    `/tracks/*.mp3`.
 * 2. DJ Transition SFX engine: loads `/sfx/manifest.json` buffers with crisp procedural Web Audio
 *    synth fallbacks (`riser`, `vinyl_brake`, `drop_impact`, `transition_sweep`, `crowd_swell`).
 * 3. Voice fallback chain: 1m1stories.com Fish Audio (Jen Voice ID) proxy -> `VITE_FISH_AUDIO_URL`
 *    -> `VITE_EPIDEMIC_VOICE_URL` -> browser Web Speech API. All drive `voice` / `isSpeaking`
 *    through `voiceAnalyser` and smoothly duck the music bus.
 */

export interface AudioLevels {
  bass: number;
  mid: number;
  high: number;
  /** overall music level 0..1 */
  level: number;
  /** 1 on a detected kick, decays quickly */
  beat: number;
  /** voice amplitude 0..1 */
  voice: number;
  isSpeaking: boolean;
}

export type AudioMode = 'idle' | 'file' | 'demo';

export interface PlayTrackOptions {
  transition?: 'bridge' | 'cut';
  crossfadeSec?: number;
  /** Set to false when caller already orchestrated SFX (e.g. vinyl swap ritual). */
  autoSfx?: boolean;
}

interface Env {
  VITE_EPIDEMIC_STREAM_URL?: string;
  VITE_EPIDEMIC_VOICE_URL?: string;
  VITE_FISH_AUDIO_URL?: string;
}
const env = import.meta.env as unknown as Env;

const EXTRA_SFX_KINDS = ['record_scratch', 'countdown_braam', 'air_horn'] as const;
export type AnySfxKind = SfxKind | (typeof EXTRA_SFX_KINDS)[number];
const SFX_KINDS: readonly SfxKind[] = ['riser', 'vinyl_brake', 'drop_impact', 'transition_sweep', 'crowd_swell'];
const ALL_SFX_KINDS: readonly AnySfxKind[] = [...SFX_KINDS, ...EXTRA_SFX_KINDS];
const isAnySfxKind = (v: unknown): v is AnySfxKind => typeof v === 'string' && (ALL_SFX_KINDS as readonly string[]).includes(v);
const isHttpUrl = (v?: string): boolean => !!v && /^https?:\/\//i.test(v);

export const FALLBACK_PLAYLIST: Track[] = [
  { id: 'demo-warmup-1', title: 'Golden Hour Groove', artist: '1M1 House Band', genre: 'Afro-House', bpm: 108, phase: 'warm-up', energy: 3 },
  { id: 'demo-warmup-2', title: 'Lagos Sunset', artist: '1M1 House Band', genre: 'Afrobeats', bpm: 100, phase: 'warm-up', energy: 3 },
  { id: 'demo-build-1', title: 'Midnight Runner', artist: '1M1 House Band', genre: 'House', bpm: 120, phase: 'build-up', energy: 6 },
  { id: 'demo-build-2', title: 'Amapiano Fire', artist: '1M1 House Band', genre: 'Amapiano', bpm: 113, phase: 'build-up', energy: 6 },
  { id: 'demo-peak-1', title: 'Countdown Anthem', artist: '1M1 House Band', genre: 'EDM', bpm: 126, phase: 'peak', energy: 9 },
  { id: 'demo-peak-2', title: 'Team Blue Takeover', artist: '1M1 House Band', genre: 'Afro-House', bpm: 124, phase: 'peak', energy: 9 },
];

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const midiHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/** Build an equal-power fade curve (`out`: cos, `in`: sin) for smooth DJ crossfades. */
function equalPowerCurve(direction: 'in' | 'out', steps = 32): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(new ArrayBuffer(steps * 4));
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    const val = direction === 'in' ? Math.sin(t * Math.PI * 0.5) : Math.cos(t * Math.PI * 0.5);
    curve[i] = Math.max(0.0001, val);
  }
  return curve;
}

interface DeckNodes {
  el: HTMLAudioElement;
  filter: BiquadFilterNode | null;
  gain: GainNode | null;
  pauseTimer: number;
}

export class AudioVoiceEngine {
  ctx: AudioContext | null = null;
  playlist: Track[] = [];
  mode: AudioMode = 'idle';
  voiceProvider: string = TTS_URL ? 'Fish Audio · Jen' : 'Web Speech';

  readonly levels: AudioLevels = { bass: 0, mid: 0, high: 0, level: 0, beat: 0, voice: 0, isSpeaking: false };

  private master!: GainNode;
  private musicBus!: GainNode;
  private musicGain!: GainNode;
  private voiceGain!: GainNode;
  private sfxGain!: GainNode;
  private demoBus!: GainNode;
  private demoFilter!: BiquadFilterNode;
  private demoFade!: GainNode;
  private padBus!: GainNode;
  private analyser!: AnalyserNode;
  private voiceAnalyser!: AnalyserNode;
  private freq = new Uint8Array(512);
  private voiceFreq = new Uint8Array(256);

  private decks: [DeckNodes, DeckNodes];
  private activeDeck: 0 | 1 = 0;
  private voiceEl: HTMLAudioElement;
  private noiseBuf: AudioBuffer | null = null;

  private sfxUrls = new Map<AnySfxKind, string>();
  private sfxRaw = new Map<AnySfxKind, ArrayBuffer>();
  private sfxBuffers = new Map<AnySfxKind, AudioBuffer>();
  private sfxManifestPromise: Promise<void> | null = null;
  private sfxDecodeStarted = false;

  private bassAvg = 0;
  private lastBeat = 0;
  private lastSample = 0;
  private speakingFlag = false;
  private webSpeechSynthetic = false;
  private speakToken = 0;
  private bridgeActive = false;
  private demoStopTimer = 0;
  private demoState = { timer: 0, step: 0, next: 0, bpm: 118, root: 33, startedAt: 0 };
  private endedListeners = new Set<() => void>();
  private modeListeners = new Set<() => void>();
  private currentTrack: Track | null = null;

  constructor() {
    const makeEl = (idx: 0 | 1) => {
      const el = new Audio();
      el.crossOrigin = 'anonymous';
      el.preload = 'auto';
      el.loop = true; // loop until the stage swaps the vinyl (battle winner / next song)
      el.addEventListener('ended', () => {
        if (this.activeDeck === idx) this.endedListeners.forEach((l) => l());
      });
      return el;
    };
    this.decks = [
      { el: makeEl(0), filter: null, gain: null, pauseTimer: 0 },
      { el: makeEl(1), filter: null, gain: null, pauseTimer: 0 },
    ];
    this.voiceEl = new Audio();
    this.voiceEl.crossOrigin = 'anonymous';
  }

  get running() {
    return !!this.ctx && this.ctx.state === 'running';
  }

  get track() {
    return this.currentTrack;
  }

  onTrackEnded(l: () => void) {
    this.endedListeners.add(l);
    return () => this.endedListeners.delete(l);
  }

  onChange(l: () => void) {
    this.modeListeners.add(l);
    return () => this.modeListeners.delete(l);
  }

  /** 0..1 progress through the current track (demo mode loops every 3 minutes). */
  get progress(): number {
    const activeEl = this.decks[this.activeDeck].el;
    if (this.mode === 'file' && activeEl.duration > 0) return activeEl.currentTime / activeEl.duration;
    if (this.mode === 'demo' && this.ctx) return ((this.ctx.currentTime - this.demoState.startedAt) % 180) / 180;
    return 0;
  }

  // ───────────────────────────── context ─────────────────────────────

  /** Must be called (or retried) from a user gesture in regular browsers; OBS CEF autoplays. */
  async start(): Promise<boolean> {
    this.ensureContext();
    try {
      await this.ctx!.resume();
    } catch {
      /* gesture required */
    }
    void this.loadSfxManifest();
    this.decodeCachedSfx();
    this.modeListeners.forEach((l) => l());
    return this.running;
  }

  private ensureContext() {
    if (this.ctx) return;
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx({ latencyHint: 'interactive' });
    this.ctx = ctx;

    this.master = ctx.createGain();
    this.master.gain.value = 0.9;

    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = 1;

    this.musicGain = ctx.createGain();
    this.musicGain.gain.value = 1;

    this.voiceGain = ctx.createGain();
    this.voiceGain.gain.value = 1;

    this.sfxGain = ctx.createGain();
    this.sfxGain.gain.value = 0.88;

    this.demoBus = ctx.createGain();
    this.demoBus.gain.value = 0.55;
    this.demoFilter = ctx.createBiquadFilter();
    this.demoFilter.type = 'lowpass';
    this.demoFilter.frequency.value = 20000;
    this.demoFilter.Q.value = 0.8;
    this.demoFade = ctx.createGain();
    this.demoFade.gain.value = 1;
    this.padBus = ctx.createGain();

    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 1024;
    this.analyser.smoothingTimeConstant = 0.7;

    this.voiceAnalyser = ctx.createAnalyser();
    this.voiceAnalyser.fftSize = 512;
    this.voiceAnalyser.smoothingTimeConstant = 0.5;

    // Wire dual HTML5 audio decks (A & B) with dedicated DJ filters and equal-power gains
    for (const deck of this.decks) {
      const src = ctx.createMediaElementSource(deck.el);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 20000;
      filter.Q.value = 0.8;
      const gain = ctx.createGain();
      gain.gain.value = 0.0001;
      src.connect(filter).connect(gain).connect(this.musicBus);
      deck.filter = filter;
      deck.gain = gain;
    }

    // Demo groove chain
    this.padBus.connect(this.demoBus);
    this.demoBus.connect(this.demoFilter).connect(this.demoFade).connect(this.musicBus);

    // Music bus -> voice-ducked musicGain -> master
    this.musicBus.connect(this.musicGain).connect(this.master);

    // SFX bus -> master (bypasses music fade & voice ducking so risers/drops stay crisp)
    this.sfxGain.connect(this.master);

    // Voice bus -> master + voiceAnalyser
    const voiceSrc = ctx.createMediaElementSource(this.voiceEl);
    voiceSrc.connect(this.voiceGain);
    voiceSrc.connect(this.voiceAnalyser);
    this.voiceGain.connect(this.master);

    this.master.connect(this.analyser);
    this.analyser.connect(ctx.destination);

    // Reusable 2-second white-noise buffer for hats/claps/risers/sweeps
    const len = ctx.sampleRate * 2;
    this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    this.decodeCachedSfx();
  }

  // ───────────────────────────── SFX manifest & synth ─────────────────────────────

  private normalizeSfxPath(path: string): string {
    if (isHttpUrl(path) || path.startsWith('/')) return path;
    return `/sfx/${path.replace(/^\.?\//, '')}`;
  }

  /**
   * Load DJ transition SFX paths from `/sfx/manifest.json` and prefetch their audio buffers.
   * Missing files are harmless: `playSfx` seamlessly falls back to procedural Web Audio synthesis.
   */
  async loadSfxManifest(): Promise<void> {
    if (this.sfxManifestPromise) return this.sfxManifestPromise;
    this.sfxManifestPromise = (async () => {
      try {
        const res = await fetch('/sfx/manifest.json', { cache: 'no-store' });
        if (!res.ok) return;
        const json = (await res.json()) as unknown;
        const register = (key: unknown, val: unknown) => {
          if (!isAnySfxKind(key)) return;
          if (typeof val === 'string' && val.trim()) {
            this.sfxUrls.set(key, this.normalizeSfxPath(val.trim()));
          } else if (val && typeof val === 'object') {
            const obj = val as Record<string, unknown>;
            const raw = obj.file ?? obj.url ?? obj.path ?? obj.src;
            if (typeof raw === 'string' && raw.trim()) {
              this.sfxUrls.set(key, this.normalizeSfxPath(raw.trim()));
            }
          }
        };

        if (Array.isArray(json)) {
          for (const item of json) {
            if (item && typeof item === 'object') {
              const r = item as Record<string, unknown>;
              register(r.id ?? r.kind ?? r.name, r.file ?? r.url ?? r.path ?? r.src);
            }
          }
        } else if (json && typeof json === 'object') {
          const root = json as Record<string, unknown>;
          for (const group of [root.cues, root.files, root.sfx, root.assets, root.items]) {
            if (Array.isArray(group)) {
              for (const item of group) {
                if (item && typeof item === 'object') {
                  const r = item as Record<string, unknown>;
                  register(r.id ?? r.kind ?? r.name, r.file ?? r.url ?? r.path ?? r.src);
                }
              }
            } else if (group && typeof group === 'object') {
              for (const [k, v] of Object.entries(group as Record<string, unknown>)) register(k, v);
            }
          }
          // Also check top-level keys (flat manifest format: `{ riser: "/sfx/riser.mp3", ... }`)
          for (const [k, v] of Object.entries(root)) register(k, v);
        }

        // Prefetch available SFX binaries in parallel
        await Promise.all(
          Array.from(this.sfxUrls.entries()).map(async ([kind, url]) => {
            try {
              const r = await fetch(url);
              if (!r.ok) return;
              const ct = r.headers.get('content-type') ?? '';
              if (/html|text/i.test(ct)) return;
              const ab = await r.arrayBuffer();
              if (ab.byteLength > 256) this.sfxRaw.set(kind, ab);
            } catch {
              /* fallback synth will handle this kind */
            }
          }),
        );
        this.sfxDecodeStarted = false;
        this.decodeCachedSfx();
      } catch {
        /* manifest absent — procedural synth fallbacks stay ready */
      }
    })();
    return this.sfxManifestPromise;
  }

  private decodeCachedSfx() {
    if (!this.ctx || this.sfxDecodeStarted || this.sfxRaw.size === 0) return;
    this.sfxDecodeStarted = true;
    const ctx = this.ctx;
    for (const [kind, raw] of this.sfxRaw.entries()) {
      if (this.sfxBuffers.has(kind)) continue;
      // slice(0) because decodeAudioData detaches the ArrayBuffer
      ctx.decodeAudioData(raw.slice(0))
        .then((buf) => {
          this.sfxBuffers.set(kind, buf);
        })
        .catch(() => {
          /* keep procedural fallback */
        });
    }
  }

  /**
   * Fire a DJ transition or hype SFX. Uses decoded `/sfx/*` AudioBuffer when loaded,
   * otherwise synthesizes a punchy procedural Web Audio equivalent immediately.
   */
  playSfx(kind: AnySfxKind, volume = 0.85): void {
    this.ensureContext();
    const ctx = this.ctx;
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => undefined);
    }

    const buf = this.sfxBuffers.get(kind);
    if (buf) {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      g.gain.value = Math.min(1.2, Math.max(0.05, volume));
      src.connect(g).connect(this.sfxGain);
      src.start();
      return;
    }

    this.playSynthSfx(kind, Math.min(1.2, Math.max(0.05, volume)));
  }

  private playSynthSfx(kind: AnySfxKind, volume: number) {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuf) return;
    const t = ctx.currentTime + 0.01;
    const out = ctx.createGain();
    out.gain.value = volume;
    out.connect(this.sfxGain);

    switch (kind) {
      case 'riser': {
        const dur = 1.85;
        // Filtered noise climb
        const nSrc = ctx.createBufferSource();
        nSrc.buffer = this.noiseBuf;
        nSrc.loop = true;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = 4.2;
        bp.frequency.setValueAtTime(280, t);
        bp.frequency.exponentialRampToValueAtTime(6400, t + dur);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.001, t);
        ng.gain.exponentialRampToValueAtTime(0.36, t + dur - 0.08);
        ng.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.04);
        nSrc.connect(bp).connect(ng).connect(out);
        nSrc.start(t);
        nSrc.stop(t + dur + 0.06);

        // Upward pitch-sweeping synth shimmer
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(165, t);
        osc.frequency.exponentialRampToValueAtTime(880, t + dur);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(500, t);
        lp.frequency.exponentialRampToValueAtTime(4800, t + dur);
        const og = ctx.createGain();
        og.gain.setValueAtTime(0.001, t);
        og.gain.exponentialRampToValueAtTime(0.16, t + dur - 0.06);
        og.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.04);
        osc.connect(lp).connect(og).connect(out);
        osc.start(t);
        osc.stop(t + dur + 0.06);
        break;
      }
      case 'vinyl_brake': {
        const dur = 0.72;
        // Turntable platter spin-down resonance
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(290, t);
        osc.frequency.exponentialRampToValueAtTime(30, t + dur);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.Q.value = 3.5;
        lp.frequency.setValueAtTime(2200, t);
        lp.frequency.exponentialRampToValueAtTime(140, t + dur);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.32, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(lp).connect(g).connect(out);
        osc.start(t);
        osc.stop(t + dur + 0.04);

        // Subtle needle friction noise
        const nSrc = ctx.createBufferSource();
        nSrc.buffer = this.noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1800, t);
        bp.frequency.exponentialRampToValueAtTime(260, t + dur);
        bp.Q.value = 2.4;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.18, t);
        ng.gain.exponentialRampToValueAtTime(0.001, t + dur);
        nSrc.connect(bp).connect(ng).connect(out);
        nSrc.start(t);
        nSrc.stop(t + dur + 0.04);
        break;
      }
      case 'drop_impact': {
        // Sub-bass 808 boom
        const sub = ctx.createOscillator();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(140, t);
        sub.frequency.exponentialRampToValueAtTime(34, t + 0.62);
        const sg = ctx.createGain();
        sg.gain.setValueAtTime(0.85, t);
        sg.gain.exponentialRampToValueAtTime(0.001, t + 0.78);
        sub.connect(sg).connect(out);
        sub.start(t);
        sub.stop(t + 0.82);

        // Punchy transient click + cinematic tail
        const nSrc = ctx.createBufferSource();
        nSrc.buffer = this.noiseBuf;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(3800, t);
        lp.frequency.exponentialRampToValueAtTime(180, t + 0.68);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.42, t);
        ng.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
        nSrc.connect(lp).connect(ng).connect(out);
        nSrc.start(t);
        nSrc.stop(t + 0.75);
        break;
      }
      case 'transition_sweep': {
        const dur = 1.15;
        const nSrc = ctx.createBufferSource();
        nSrc.buffer = this.noiseBuf;
        nSrc.loop = true;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = 3.2;
        bp.frequency.setValueAtTime(380, t);
        bp.frequency.exponentialRampToValueAtTime(3800, t + dur * 0.52);
        bp.frequency.exponentialRampToValueAtTime(520, t + dur);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.001, t);
        ng.gain.linearRampToValueAtTime(0.32, t + dur * 0.48);
        ng.gain.exponentialRampToValueAtTime(0.001, t + dur);
        nSrc.connect(bp).connect(ng).connect(out);
        nSrc.start(t);
        nSrc.stop(t + dur + 0.05);
        break;
      }
      case 'crowd_swell': {
        const dur = 1.8;
        const freqs = [620, 1450, 2650];
        for (const f0 of freqs) {
          const nSrc = ctx.createBufferSource();
          nSrc.buffer = this.noiseBuf;
          nSrc.loop = true;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.Q.value = 2.6;
          bp.frequency.setValueAtTime(f0 * 0.88, t);
          bp.frequency.linearRampToValueAtTime(f0 * 1.14, t + dur * 0.55);
          bp.frequency.linearRampToValueAtTime(f0 * 0.94, t + dur);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.16, t + dur * 0.45);
          g.gain.exponentialRampToValueAtTime(0.001, t + dur);
          nSrc.connect(bp).connect(g).connect(out);
          nSrc.start(t, Math.random() * 0.7);
          nSrc.stop(t + dur + 0.05);
        }
        break;
      }
      case 'record_scratch': {
        // Quick chirpy forward-back vinyl scratch synth fallback
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(190, t);
        osc.frequency.exponentialRampToValueAtTime(620, t + 0.09);
        osc.frequency.exponentialRampToValueAtTime(160, t + 0.21);
        osc.frequency.exponentialRampToValueAtTime(540, t + 0.31);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1400;
        bp.Q.value = 2.8;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.32, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
        osc.connect(bp).connect(g).connect(out);
        osc.start(t);
        osc.stop(t + 0.38);
        break;
      }
      case 'countdown_braam': {
        const dur = 1.9;
        for (const det of [-8, 0, 8]) {
          const osc = ctx.createOscillator();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(65, t);
          osc.frequency.exponentialRampToValueAtTime(48, t + dur);
          osc.detune.value = det;
          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(950, t);
          lp.frequency.exponentialRampToValueAtTime(220, t + dur);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.24, t + 0.14);
          g.gain.exponentialRampToValueAtTime(0.001, t + dur);
          osc.connect(lp).connect(g).connect(out);
          osc.start(t);
          osc.stop(t + dur + 0.05);
        }
        break;
      }
      case 'air_horn': {
        const dur = 0.65;
        for (const f of [466.16, 587.33, 698.46]) {
          const osc = ctx.createOscillator();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(f * 0.96, t);
          osc.frequency.linearRampToValueAtTime(f, t + 0.05);
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = 1400;
          bp.Q.value = 1.6;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.18, t + 0.03);
          g.gain.exponentialRampToValueAtTime(0.001, t + dur);
          osc.connect(bp).connect(g).connect(out);
          osc.start(t);
          osc.stop(t + dur + 0.04);
        }
        break;
      }
    }
  }

  // ───────────────────────────── playlist ─────────────────────────────

  async loadPlaylist(): Promise<Track[]> {
    try {
      const res = await fetch('/tracks/playlist.json', { cache: 'no-store' });
      if (!res.ok) throw new Error(String(res.status));
      const json = await res.json();
      const arr: unknown[] = Array.isArray(json) ? json : Array.isArray(json?.tracks) ? json.tracks : [];
      const tracks = arr
        .filter((t): t is Record<string, unknown> => !!t && typeof t === 'object')
        .map((t, i): Track => {
          const title = String(t.title ?? `Track ${i + 1}`);
          const rawFile = typeof t.file === 'string' ? t.file.trim() : undefined;
          const file = rawFile
            ? isHttpUrl(rawFile) || rawFile.startsWith('/')
              ? rawFile
              : `/tracks/${rawFile}`
            : undefined;
          return {
            id: String(t.id ?? slug(title) ?? `t${i}`),
            title,
            artist: String(t.artist ?? 'Unknown'),
            label: t.label ? String(t.label) : undefined,
            genre: t.genre ? String(t.genre) : undefined,
            bpm: Number(t.bpm) || undefined,
            camelotKey: t.camelotKey ? String(t.camelotKey) : undefined,
            energy: typeof t.energy === 'number' || typeof t.energy === 'string' ? t.energy : undefined,
            phase: t.phase ? String(t.phase) : undefined,
            bridgeNote: t.bridgeNote ? String(t.bridgeNote) : undefined,
            transitionSfx: t.transitionSfx ? String(t.transitionSfx) : undefined,
            clearance: t.clearance ? String(t.clearance) : undefined,
            file,
            epidemicId: t.epidemicId ? String(t.epidemicId) : undefined,
            streamUrl: typeof t.streamUrl === 'string' ? t.streamUrl : typeof t.previewUrl === 'string' ? t.previewUrl : undefined,
          };
        });
      this.playlist = tracks.length ? tracks : FALLBACK_PLAYLIST;
    } catch {
      this.playlist = FALLBACK_PLAYLIST;
    }
    return this.playlist;
  }

  // ───────────────────────────── playback & DJ bridging ─────────────────────────────

  private async probe(url: string): Promise<boolean> {
    try {
      const res = await fetch(url, { method: 'HEAD' });
      const ct = res.headers.get('content-type') ?? '';
      return res.ok && /audio|ogg|mpeg|mp4|wav|octet-stream/i.test(ct);
    } catch {
      return false;
    }
  }

  private async resolveUrl(track: Track): Promise<string | null> {
    // Support R2-hosted & external HTTPS streams directly
    if (track.streamUrl && (isHttpUrl(track.streamUrl) || track.streamUrl.startsWith('/'))) {
      return track.streamUrl;
    }
    if (track.file && isHttpUrl(track.file)) {
      return track.file;
    }
    if (track.epidemicId && env.VITE_EPIDEMIC_STREAM_URL) {
      const url = env.VITE_EPIDEMIC_STREAM_URL.replace('{id}', encodeURIComponent(track.epidemicId));
      try {
        const res = await fetch(url, { headers: { Accept: 'application/json, audio/*' } });
        const ct = res.headers.get('content-type') ?? '';
        if (res.ok && ct.includes('json')) {
          const j = await res.json();
          const u = j.url ?? j.streamUrl ?? j.previewUrl ?? j.preview_url;
          if (typeof u === 'string') return u;
        } else if (res.ok && /audio|octet/.test(ct)) {
          res.body?.cancel().catch(() => undefined);
          return url;
        }
      } catch {
        /* fall through to local file */
      }
    }
    if (track.file && (await this.probe(track.file))) return track.file;
    return null;
  }

  private sweepDeckOut(deck: DeckNodes, seconds: number) {
    if (!this.ctx || !deck.gain || !deck.filter) return;
    const now = this.ctx.currentTime;
    const dur = Math.max(0.25, seconds);

    // High-pass DJ wash-out sweep
    deck.filter.type = 'highpass';
    deck.filter.Q.cancelScheduledValues(now);
    deck.filter.Q.setValueAtTime(1.2, now);
    deck.filter.Q.linearRampToValueAtTime(3.2, now + dur * 0.85);
    deck.filter.frequency.cancelScheduledValues(now);
    deck.filter.frequency.setValueAtTime(55, now);
    deck.filter.frequency.exponentialRampToValueAtTime(2400, now + dur);

    // Equal-power cosine fade-out
    deck.gain.gain.cancelScheduledValues(now);
    try {
      deck.gain.gain.setValueCurveAtTime(equalPowerCurve('out'), now, dur);
    } catch {
      deck.gain.gain.setValueAtTime(Math.max(0.0001, deck.gain.gain.value), now);
      deck.gain.gain.linearRampToValueAtTime(0.0001, now + dur);
    }

    window.clearTimeout(deck.pauseTimer);
    deck.pauseTimer = window.setTimeout(() => {
      deck.el.pause();
    }, Math.ceil((dur + 0.08) * 1000));
  }

  private sweepDeckIn(deck: DeckNodes, seconds: number, filterOpen: boolean) {
    if (!this.ctx || !deck.gain || !deck.filter) return;
    const now = this.ctx.currentTime;
    const dur = Math.max(0.25, seconds);
    window.clearTimeout(deck.pauseTimer);

    // Low-pass filter opens smoothly from warm club muffling to crisp full-range
    deck.filter.type = 'lowpass';
    deck.filter.Q.cancelScheduledValues(now);
    deck.filter.frequency.cancelScheduledValues(now);
    if (filterOpen) {
      deck.filter.Q.setValueAtTime(2.6, now);
      deck.filter.Q.linearRampToValueAtTime(0.7, now + dur);
      deck.filter.frequency.setValueAtTime(420, now);
      deck.filter.frequency.exponentialRampToValueAtTime(20000, now + dur);
    } else {
      deck.filter.Q.setValueAtTime(0.7, now);
      deck.filter.frequency.setValueAtTime(20000, now);
    }

    // Equal-power sine fade-in
    deck.gain.gain.cancelScheduledValues(now);
    try {
      deck.gain.gain.setValueCurveAtTime(equalPowerCurve('in'), now, dur);
    } catch {
      deck.gain.gain.setValueAtTime(0.0001, now);
      deck.gain.gain.linearRampToValueAtTime(1, now + dur);
    }
  }

  private sweepDemoOut(seconds: number) {
    if (!this.ctx || !this.demoFade || !this.demoFilter) return;
    const now = this.ctx.currentTime;
    const dur = Math.max(0.25, seconds);
    this.demoFilter.type = 'highpass';
    this.demoFilter.Q.setValueAtTime(2.4, now);
    this.demoFilter.frequency.cancelScheduledValues(now);
    this.demoFilter.frequency.setValueAtTime(60, now);
    this.demoFilter.frequency.exponentialRampToValueAtTime(2200, now + dur);

    this.demoFade.gain.cancelScheduledValues(now);
    try {
      this.demoFade.gain.setValueCurveAtTime(equalPowerCurve('out'), now, dur);
    } catch {
      this.demoFade.gain.setValueAtTime(Math.max(0.0001, this.demoFade.gain.value), now);
      this.demoFade.gain.linearRampToValueAtTime(0.0001, now + dur);
    }
    window.clearTimeout(this.demoStopTimer);
    this.demoStopTimer = window.setTimeout(() => this.stopDemo(), Math.ceil((dur + 0.08) * 1000));
  }

  private sweepDemoIn(seconds: number, filterOpen: boolean) {
    if (!this.ctx || !this.demoFade || !this.demoFilter) return;
    const now = this.ctx.currentTime;
    const dur = Math.max(0.25, seconds);
    window.clearTimeout(this.demoStopTimer);
    this.demoFilter.type = 'lowpass';
    this.demoFilter.frequency.cancelScheduledValues(now);
    if (filterOpen) {
      this.demoFilter.Q.setValueAtTime(2.4, now);
      this.demoFilter.Q.linearRampToValueAtTime(0.7, now + dur);
      this.demoFilter.frequency.setValueAtTime(480, now);
      this.demoFilter.frequency.exponentialRampToValueAtTime(20000, now + dur);
    } else {
      this.demoFilter.Q.setValueAtTime(0.7, now);
      this.demoFilter.frequency.setValueAtTime(20000, now);
    }
    this.demoFade.gain.cancelScheduledValues(now);
    try {
      this.demoFade.gain.setValueCurveAtTime(equalPowerCurve('in'), now, dur);
    } catch {
      this.demoFade.gain.setValueAtTime(0.0001, now);
      this.demoFade.gain.linearRampToValueAtTime(1, now + dur);
    }
  }

  /**
   * Begin a smooth DJ transition out of the current track: high-pass filter wash +
   * equal-power fade-out + optional transition SFX (`vinyl_brake` or `transition_sweep`).
   */
  beginBridgeOut(seconds = 1.4, sfx: SfxKind | 'none' = 'vinyl_brake') {
    if (!this.ctx) return;
    this.bridgeActive = true;
    if (this.mode === 'file') {
      this.sweepDeckOut(this.decks[this.activeDeck], seconds);
    } else if (this.mode === 'demo') {
      this.sweepDemoOut(seconds);
    }
    if (sfx !== 'none' && this.mode !== 'idle') {
      this.playSfx(sfx, 0.78);
    }
  }

  /** Smoothly filter-sweep and fade the current music (used at the start of a vinyl swap). */
  fadeOut(seconds = 1.2) {
    this.beginBridgeOut(seconds, 'vinyl_brake');
  }

  async playTrack(track: Track, opts: PlayTrackOptions = {}): Promise<AudioMode> {
    this.ensureContext();
    const wasPlaying = this.mode !== 'idle';
    const isBridge = opts.transition !== 'cut' && (wasPlaying || this.bridgeActive);
    const crossfadeSec = opts.crossfadeSec ?? (isBridge ? 1.25 : 0.45);
    const outgoingDeck = this.decks[this.activeDeck];
    const nextIdx: 0 | 1 = this.activeDeck === 0 ? 1 : 0;
    const incomingDeck = this.decks[nextIdx];

    // If switching tracks directly without a prior vinyl-swap bridgeOut, run an automatic DJ crossfade + SFX
    if (wasPlaying && !this.bridgeActive && opts.transition !== 'cut') {
      if (this.mode === 'file') this.sweepDeckOut(outgoingDeck, crossfadeSec);
      else if (this.mode === 'demo') this.sweepDemoOut(crossfadeSec);
      if (opts.autoSfx !== false) {
        const preferred = isAnySfxKind(track.transitionSfx) ? track.transitionSfx : 'transition_sweep';
        this.playSfx(preferred, 0.72);
        window.setTimeout(() => this.playSfx('drop_impact', 0.8), Math.round(crossfadeSec * 520));
      }
    } else if (!isBridge) {
      this.stopAll();
    }

    this.bridgeActive = false;
    this.currentTrack = track;

    const url = await this.resolveUrl(track);
    if (url) {
      try {
        window.clearTimeout(incomingDeck.pauseTimer);
        incomingDeck.el.src = url;
        incomingDeck.el.currentTime = 0;
        await incomingDeck.el.play();
        if (this.mode === 'demo') this.sweepDemoOut(0.45);
        this.activeDeck = nextIdx;
        this.sweepDeckIn(incomingDeck, crossfadeSec, isBridge);
        this.mode = 'file';
        this.modeListeners.forEach((l) => l());
        return this.mode;
      } catch {
        /* autoplay blocked or decode error -> demo groove */
      }
    }

    if (this.mode === 'file') this.sweepDeckOut(outgoingDeck, 0.5);
    this.stopDemo();
    this.startDemo(track);
    this.sweepDemoIn(crossfadeSec, isBridge);
    this.mode = 'demo';
    this.modeListeners.forEach((l) => l());
    return this.mode;
  }

  private stopAll() {
    for (const d of this.decks) {
      window.clearTimeout(d.pauseTimer);
      d.el.pause();
    }
    window.clearTimeout(this.demoStopTimer);
    this.stopDemo();
    this.mode = 'idle';
  }

  // ───────────────────────────── demo groove ─────────────────────────────

  private startDemo(track: Track) {
    const ctx = this.ctx!;
    const seed = hash(track.id + track.title);
    this.demoState = {
      timer: 0,
      step: 0,
      next: ctx.currentTime + 0.12,
      bpm: Math.min(132, Math.max(92, track.bpm ?? 118)),
      root: 31 + (seed % 7),
      startedAt: ctx.currentTime,
    };
    this.demoState.timer = window.setInterval(() => this.tickDemo(), 25);
  }

  private stopDemo() {
    if (this.demoState.timer) window.clearInterval(this.demoState.timer);
    this.demoState.timer = 0;
  }

  private tickDemo() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') {
      if (ctx) this.demoState.next = Math.max(this.demoState.next, ctx.currentTime + 0.05);
      return;
    }
    const d = this.demoState;
    const stepDur = 60 / d.bpm / 4;
    while (d.next < ctx.currentTime + 0.15) {
      this.scheduleStep(d.step, d.next, stepDur);
      d.next += stepDur;
      d.step++;
    }
  }

  private scheduleStep(step: number, t: number, stepDur: number) {
    const s = step % 16;
    const bar = Math.floor(step / 16) % 4;
    const d = this.demoState;
    if (s % 4 === 0) {
      this.kick(t);
      // sidechain pump on pads
      this.padBus.gain.cancelScheduledValues(t);
      this.padBus.gain.setValueAtTime(0.35, t);
      this.padBus.gain.linearRampToValueAtTime(1, t + stepDur * 3.2);
    }
    if (s === 4 || s === 12) this.clap(t);
    if (s % 2 === 0 && s % 4 !== 0) this.hat(t, true);
    else this.hat(t, false);
    const rootOffsets = [0, -4, -9, -2];
    const root = d.root + rootOffsets[bar];
    if ([0, 3, 6, 10, 12, 14].includes(s)) this.bass(t, root, stepDur * (s === 0 ? 2.2 : 1.1));
    if (s === 0) {
      const minor = bar === 0;
      this.pad(t, root + 24, minor ? [0, 3, 7, 10] : [0, 4, 7, 11], stepDur * 15.5);
    }
    if ([3, 6, 10, 15].includes(s) && bar % 2 === 1) {
      const scale = [0, 3, 5, 7, 10, 12];
      this.pluck(t, root + 36 + scale[(step * 7) % scale.length], stepDur * 1.5);
    }
  }

  private kick(t: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(155, t);
    o.frequency.exponentialRampToValueAtTime(44, t + 0.12);
    g.gain.setValueAtTime(1, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    o.connect(g).connect(this.demoBus);
    o.start(t);
    o.stop(t + 0.4);
  }

  private noise(t: number, dur: number, type: BiquadFilterType, freq: number, gain: number, q = 0.7) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    src.connect(f).connect(g).connect(this.demoBus);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.02);
  }

  private hat(t: number, open: boolean) {
    this.noise(t, open ? 0.2 : 0.045, 'highpass', 7500, open ? 0.14 : 0.07);
  }

  private clap(t: number) {
    this.noise(t, 0.16, 'bandpass', 1700, 0.35, 0.9);
    this.noise(t + 0.012, 0.1, 'bandpass', 1300, 0.2, 0.9);
  }

  private bass(t: number, midi: number, dur: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = midiHz(midi);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.Q.value = 6;
    f.frequency.setValueAtTime(900, t);
    f.frequency.exponentialRampToValueAtTime(140, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.42, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(f).connect(g).connect(this.demoBus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private pad(t: number, rootMidi: number, chord: number[], dur: number) {
    const ctx = this.ctx!;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 1300;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.1, t + 0.35);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    f.connect(g).connect(this.padBus);
    chord.forEach((n, i) => {
      [-6, 6].forEach((det) => {
        const o = ctx.createOscillator();
        o.type = i % 2 ? 'triangle' : 'sawtooth';
        o.frequency.value = midiHz(rootMidi + n);
        o.detune.value = det;
        o.connect(f);
        o.start(t);
        o.stop(t + dur + 0.05);
      });
    });
  }

  private pluck(t: number, midi: number, dur: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = midiHz(midi);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.padBus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  // ───────────────────────────── analysis ─────────────────────────────

  /** Call once per animation frame. Updates `levels`. */
  sample(now = performance.now()) {
    const dt = Math.min(0.1, (now - this.lastSample) / 1000 || 0.016);
    this.lastSample = now;
    const L = this.levels;
    let bass = 0;
    let mid = 0;
    let high = 0;

    if (this.ctx && this.running && this.mode !== 'idle') {
      this.analyser.getByteFrequencyData(this.freq);
      const avg = (a: number, b: number) => {
        let s = 0;
        for (let i = a; i < b; i++) s += this.freq[i];
        return s / ((b - a) * 255);
      };
      bass = Math.pow(avg(1, 4), 1.2) * 1.5;
      mid = Math.pow(avg(4, 43), 1.1) * 1.9;
      high = Math.pow(avg(43, 170), 1.1) * 3.2;
    } else {
      // idle shimmer so the stage still feels alive before audio starts
      const t = now / 1000;
      bass = 0.1 + 0.05 * Math.sin(t * 1.6);
      mid = 0.12 + 0.05 * Math.sin(t * 2.3 + 1);
      high = 0.08 + 0.04 * Math.sin(t * 3.1 + 2);
    }
    bass = Math.min(1, bass);
    mid = Math.min(1, mid);
    high = Math.min(1, high);

    L.bass += (bass - L.bass) * (bass > L.bass ? 0.6 : 0.12);
    L.mid += (mid - L.mid) * (mid > L.mid ? 0.5 : 0.14);
    L.high += (high - L.high) * (high > L.high ? 0.5 : 0.16);
    L.level = Math.min(1, L.bass * 0.5 + L.mid * 0.35 + L.high * 0.15);

    this.bassAvg += (bass - this.bassAvg) * 0.04;
    if (bass > 0.4 && bass > this.bassAvg * 1.22 && now - this.lastBeat > 230) {
      L.beat = 1;
      this.lastBeat = now;
    }
    L.beat = Math.max(0, L.beat - dt * 3.6);

    // voice
    let voice = 0;
    if (this.speakingFlag) {
      if (this.webSpeechSynthetic) {
        const t = now / 1000;
        voice = 0.45 + 0.4 * Math.sin(t * 34) * Math.sin(t * 7.3 + 1.1);
        voice = Math.max(0.05, voice);
      } else {
        this.voiceAnalyser.getByteFrequencyData(this.voiceFreq);
        let s = 0;
        for (let i = 2; i < 64; i++) s += this.voiceFreq[i];
        voice = Math.min(1, (s / (62 * 255)) * 3.2);
      }
    }
    L.voice += (voice - L.voice) * 0.45;
    L.isSpeaking = this.speakingFlag;

    // duck music cleanly under Jen's voice (fast attack, smooth release)
    if (this.ctx && this.musicGain) {
      const target = this.speakingFlag ? 0.32 : 1;
      const tau = this.speakingFlag ? 0.12 : 0.28;
      this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, tau);
    }
  }

  // ───────────────────────────── voice ─────────────────────────────

  stopSpeaking() {
    this.speakToken++;
    this.voiceEl.pause();
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    this.speakingFlag = false;
    this.webSpeechSynthetic = false;
  }

  /**
   * Speak with the Fish Audio · Jen primary chain.
   * Priority:
   *  1. 1m1stories.com Fish Audio (Jen Voice ID) TTS proxy (`TTS_URL`)
   *  2. `VITE_FISH_AUDIO_URL` (optional custom endpoint)
   *  3. `VITE_EPIDEMIC_VOICE_URL` (optional)
   *  4. Browser Web Speech API fallback
   */
  async speak(text: string, opts: { host: HostId; mood?: Mood }): Promise<string> {
    this.ensureContext();
    if (this.ctx?.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    this.stopSpeaking();
    const token = this.speakToken;
    const mood = opts.mood ?? 'chill';
    const chain: Array<[string, () => Promise<void>]> = [];
    const jenOrKyle = opts.host === 'team_blue_girl' ? 'jen' : 'kyle';

    if (TTS_URL) {
      chain.push(['Fish Audio · Jen', () => this.speakFishProxy(text, opts.host, mood, token)]);
    }
    if (env.VITE_FISH_AUDIO_URL) {
      chain.push([
        'Fish Audio (Custom)',
        () => this.speakRemote(env.VITE_FISH_AUDIO_URL!, { text, voice: jenOrKyle, host: opts.host, mood }, token),
      ]);
    }
    if (env.VITE_EPIDEMIC_VOICE_URL) {
      chain.push(['Epidemic Voice', () => this.speakRemote(env.VITE_EPIDEMIC_VOICE_URL!, { text, host: opts.host, mood }, token)]);
    }
    chain.push(['Web Speech (Fallback)', () => this.speakWebSpeech(text, opts.host, mood, token)]);

    for (const [name, run] of chain) {
      if (token !== this.speakToken) return 'cancelled';
      try {
        this.voiceProvider = name;
        this.modeListeners.forEach((l) => l());
        await run();
        return name;
      } catch {
        /* fall through to next provider */
      }
    }
    this.voiceProvider = 'none';
    this.modeListeners.forEach((l) => l());
    return 'none';
  }

  private async speakFishProxy(text: string, host: HostId, mood: Mood, token: number): Promise<void> {
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 14000);
    let audioUrl: string;
    try {
      audioUrl = await requestFishAudioTts({ text, mood, host, signal: ctrl.signal });
    } finally {
      window.clearTimeout(timer);
    }
    if (token !== this.speakToken) {
      if (audioUrl.startsWith('blob:')) URL.revokeObjectURL(audioUrl);
      return;
    }
    await this.playVoiceUrl(audioUrl, token);
  }

  private async speakRemote(url: string, body: Record<string, unknown>, token: number): Promise<void> {
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 10000);
    let audioUrl: string;
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'audio/*, application/json' },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      });
      if (!res.ok) throw new Error(`voice ${res.status}`);
      const ct = res.headers.get('content-type') ?? '';
      if (ct.includes('json')) {
        const j = await res.json();
        const u = j.url ?? j.audioUrl ?? j.audio_url;
        if (typeof u !== 'string') throw new Error('no audio url');
        audioUrl = u;
      } else if (/audio|octet/.test(ct)) {
        audioUrl = URL.createObjectURL(await res.blob());
      } else {
        throw new Error('bad voice content-type');
      }
    } finally {
      window.clearTimeout(timer);
    }
    if (token !== this.speakToken) {
      if (audioUrl.startsWith('blob:')) URL.revokeObjectURL(audioUrl);
      return;
    }
    await this.playVoiceUrl(audioUrl, token);
  }

  private playVoiceUrl(url: string, token: number): Promise<void> {
    return new Promise((resolve, reject) => {
      const el = this.voiceEl;
      const done = (err?: Error) => {
        el.removeEventListener('ended', onEnd);
        el.removeEventListener('error', onErr);
        if (token === this.speakToken) this.speakingFlag = false;
        if (url.startsWith('blob:')) URL.revokeObjectURL(url);
        err ? reject(err) : resolve();
      };
      const onEnd = () => done();
      const onErr = () => done(new Error('voice playback failed'));
      el.addEventListener('ended', onEnd);
      el.addEventListener('error', onErr);
      el.src = url;
      el.play().then(
        () => {
          if (token === this.speakToken) {
            this.webSpeechSynthetic = false;
            this.speakingFlag = true;
          }
        },
        (e) => done(e instanceof Error ? e : new Error('play blocked')),
      );
    });
  }

  private pickVoice(host: HostId): SpeechSynthesisVoice | null {
    const voices = window.speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang));
    if (!voices.length) return null;
    const female = /female|samantha|zira|jenny|aria|karen|victoria|susan|serena|google uk english female/i;
    const male = /\bmale\b|daniel|david|guy|alex|fred|mark|george|google uk english male/i;
    const re = host === 'team_blue_girl' ? female : male;
    return voices.find((v) => re.test(v.name)) ?? voices[0];
  }

  private speakWebSpeech(text: string, host: HostId, mood: Mood, token: number): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!('speechSynthesis' in window)) return reject(new Error('no speech synthesis'));
      const u = new SpeechSynthesisUtterance(text);
      const v = this.pickVoice(host);
      if (v) u.voice = v;
      u.lang = 'en-US';
      u.rate = mood === 'hype' || mood === 'celebrate' ? 1.08 : 0.98;
      u.pitch = host === 'team_blue_girl' ? 1.1 : 0.9;
      u.volume = 1;
      u.onstart = () => {
        if (token !== this.speakToken) return;
        this.webSpeechSynthetic = true;
        this.speakingFlag = true;
      };
      const end = () => {
        if (token === this.speakToken) {
          this.speakingFlag = false;
          this.webSpeechSynthetic = false;
        }
        resolve();
      };
      u.onend = end;
      u.onerror = (e) => (e.error === 'canceled' || e.error === 'interrupted' ? end() : reject(new Error(e.error)));
      window.speechSynthesis.speak(u);
    });
  }

  dispose() {
    this.stopAll();
    this.stopSpeaking();
    this.ctx?.close().catch(() => undefined);
    this.ctx = null;
  }
}
