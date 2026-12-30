import { AudioVoiceEngine } from './AudioVoiceEngine';
import type { TurntableStage3D } from './TurntableStage3D';
import { StageStore } from './stageStore';
import { extractActiveHost, extractCommands, extractVotes, fetchLive, normalizeBattle, REMOTE_URL } from './liveApi';
import { NYE_BEATS, NYE_DRY_RUN_BEATS, type NyeBeat } from './nyeScript';
import { DJ_CLIP_BY_ID, type DjClipId } from './spiderversePack';
import {
  BATTLE_MS,
  NYE_TARGET_ISO,
  optionScore,
  type Battle,
  type CameraPreset,
  type Command,
  type Expression,
  type HostId,
  type Mood,
  type StageState,
  type Track,
  type TrackSource,
  type VenueId,
} from './types';

export const CHANNEL_NAME = 'dezock-stage';
const VENUE_ORDER: VenueId[] = ['split_flap_terminal', 'concert_stage', 'midnight_rooftop'];
const DEMO_HANDLES = ['nyc_nova', 'tor_tunes', 'afrohouse_ade', 'midnight.mia', 'blue_kofi', 'amapiano_amy', 'dj_zainab', 'yungstoryteller'];

/**
 * StageController — the authority behind the OBS stage (`/`): owns audio, the 5-minute
 * Next-Song Battle loop, vinyl swaps, the NYE run-of-show, BroadcastChannel commands from the
 * control deck and (optionally) the 1M1 live-stage API.
 */
export class StageController {
  readonly store = new StageStore();
  readonly audio = new AudioVoiceEngine();
  private stage: TurntableStage3D | null = null;
  private channel: BroadcastChannel | null = null;
  private tickTimer = 0;
  private pollTimer = 0;
  private lastBroadcast = 0;
  private playlist: Track[] = [];
  private cursor = 0;
  private fired = new Set<string>();
  private seenVotes = new Set<string>();
  private seenCommands = new Set<string>();
  private idSeq = 1;
  private lastVoteSpeech = 0;
  private lastCtaAt = 0;
  private demoTrickle = false;
  private lastTrickle = 0;
  private dryRunTimer = 0;
  private expressionTimer = 0;
  private clipTimer = 0;
  private shatterTimer = 0;
  private baseExpression: Expression = 'idle';
  private ready = false;
  private primed = false;
  private lastRemoteHost: HostId | null = null;
  private voteFlip = 0;

  attachStage(stage: TurntableStage3D | null) {
    this.stage = stage;
    if (stage) {
      const s = this.store.get();
      stage.setCameraPreset(s.camera, true);
      stage.setTrack(s.nowPlaying?.track ?? null, s.nowPlaying?.source ?? 'playlist_auto');
    }
  }

  async init() {
    if (this.ready) return;
    this.ready = true;
    const qp = new URLSearchParams(location.search);
    this.demoTrickle = qp.has('demo');
    const urlVenue = qp.get('venue');
    const initialVenue: VenueId =
      urlVenue === 'midnight_rooftop'
        ? 'midnight_rooftop'
        : urlVenue === 'concert_stage'
          ? 'concert_stage'
          : 'split_flap_terminal';
    const urlClip = qp.get('clip') as DjClipId | null;
    void this.audio.loadSfxManifest();
    this.playlist = await this.audio.loadPlaylist();
    this.cursor = 0;
    const first = this.playlist[0];
    this.store.set({
      venue: initialVenue,
      queue: this.playlist,
      nowPlaying: { track: first, source: 'playlist_auto', startedAt: Date.now() },
      battle: this.newBattle(),
      remote: REMOTE_URL ? 'ok' : 'off',
      voiceProvider: this.audio.voiceProvider,
      actionClip: urlClip && DJ_CLIP_BY_ID[urlClip] ? { id: this.idSeq++, clip: urlClip, startedAt: Date.now() } : null,
    });
    this.stage?.setTrack(first, 'playlist_auto');

    this.channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CHANNEL_NAME) : null;
    if (this.channel) {
      this.channel.onmessage = (e: MessageEvent) => {
        const m = e.data as { kind?: string; cmd?: Command; cid?: string };
        if (m?.kind === 'cmd' && m.cmd) {
          // the control deck also mirrors the command to the API: execute each command id once
          if (m.cid) {
            if (this.seenCommands.has(m.cid)) return;
            this.seenCommands.add(m.cid);
          }
          void this.dispatch(m.cmd);
        }
        else if (m?.kind === 'hello') this.broadcast(true);
      };
    }
    this.audio.onChange(() => this.store.set({ audioMode: this.audio.mode, audioRunning: this.audio.running, voiceProvider: this.audio.voiceProvider }));
    this.tickTimer = window.setInterval(() => this.tick(), 250);
    if (REMOTE_URL) {
      this.pollTimer = window.setInterval(() => void this.pollRemote(), 3000);
      void this.pollRemote();
    }
    if (qp.has('shatter')) {
      window.setTimeout(() => this.triggerVenueShatter(), 1400);
    }
    void this.tryStartAudio();
  }

  dispose() {
    window.clearInterval(this.tickTimer);
    window.clearInterval(this.pollTimer);
    window.clearTimeout(this.dryRunTimer);
    window.clearTimeout(this.expressionTimer);
    window.clearTimeout(this.clipTimer);
    window.clearTimeout(this.shatterTimer);
    this.channel?.close();
    this.audio.dispose();
  }

  // ───────────── audio ─────────────

  async tryStartAudio(): Promise<boolean> {
    const ok = await this.audio.start();
    this.store.set({ audioRunning: ok });
    if (ok && this.audio.mode === 'idle') {
      const np = this.store.get().nowPlaying;
      if (np) {
        await this.audio.playTrack(np.track);
        this.store.set({ audioMode: this.audio.mode, audioRunning: true });
      }
    }
    return ok;
  }

  // ───────────── commands ─────────────

  async dispatch(cmd: Command): Promise<void> {
    switch (cmd.type) {
      case 'say':
        await this.say(cmd.text, cmd.mood, cmd.speak);
        break;
      case 'setHost':
        this.store.set({ host: cmd.host });
        break;
      case 'setExpression':
        this.baseExpression = cmd.expression;
        this.store.set({ expression: cmd.expression, actionClip: null });
        break;
      case 'playClip':
        this.triggerClip(cmd.clip);
        break;
      case 'setCamera':
        this.setCamera(cmd.camera);
        break;
      case 'shatterVenue':
        this.triggerVenueShatter(cmd.venue);
        break;
      case 'loop':
        this.setLoop(cmd.running);
        break;
      case 'nextSong':
        await this.resolveBattle(true);
        break;
      case 'shoutoutDemo':
        this.registerWebVote(DEMO_HANDLES[(Math.random() * DEMO_HANDLES.length) | 0], undefined, true);
        break;
      case 'dryRunNye':
        this.startDryRun();
        break;
      case 'startAudio':
        await this.tryStartAudio();
        break;
      case 'playSfx':
        this.audio.playSfx(cmd.sfx);
        break;
    }
    this.broadcast(true);
  }

  /** Trigger a prepared Spider-Verse DJ dance or reaction clip with optional auto-return. */
  triggerClip(clip: DjClipId, durationOverrideMs?: number) {
    window.clearTimeout(this.clipTimer);
    if (clip === 'IDLE_GROOVE') {
      this.store.set({ actionClip: null });
      return;
    }
    if ((clip === 'SCRATCH_LEFT' || clip === 'SCRATCH_RIGHT') && this.audio.running) {
      this.audio.playSfx('record_scratch', 0.65);
    }
    const meta = DJ_CLIP_BY_ID[clip];
    const dur = durationOverrideMs ?? meta?.durationMs ?? null;
    this.store.set({ actionClip: { id: this.idSeq++, clip, startedAt: Date.now() } });
    if (dur !== null) {
      this.clipTimer = window.setTimeout(() => {
        this.store.set({ actionClip: null });
        this.broadcast(true);
      }, dur);
    }
  }

  triggerVenueShatter(target?: VenueId) {
    const cur = this.store.get();
    const curIdx = VENUE_ORDER.indexOf(cur.venue);
    const next: VenueId = target ?? VENUE_ORDER[(curIdx + 1 + VENUE_ORDER.length) % VENUE_ORDER.length];
    if (cur.sceneTransition) return;
    window.clearTimeout(this.shatterTimer);
    const id = this.idSeq++;
    this.audio.playSfx('transition_sweep', 0.85);
    this.triggerClip('SHATTER_REACT', 1950);
    this.store.set({
      sceneTransition: { id, from: cur.venue, to: next, startedAt: Date.now() },
    });
    // Swap the underlying backdrop right at the midpoint behind the incoming shards
    window.setTimeout(() => {
      this.audio.playSfx('drop_impact', 0.9);
      this.store.set({ venue: next });
    }, 1020);
    // Hype pop right as the new room locks in with impact shake
    window.setTimeout(() => {
      this.flashExpression('hype', 2800);
    }, 1580);
    this.shatterTimer = window.setTimeout(() => {
      this.store.set({ sceneTransition: null });
      this.broadcast(true);
    }, 2050);
  }

  setCamera(camera: CameraPreset) {
    this.store.set({ camera });
    void this.stage?.setCameraPreset(camera);
  }

  setLoop(running: boolean) {
    const s = this.store.get();
    if (running === s.loopRunning) return;
    if (!running) {
      this.store.set({ loopRunning: false, pausedAt: Date.now() });
      return;
    }
    if (s.pausedAt && s.battle) {
      const shift = Date.now() - s.pausedAt;
      this.store.set({ battle: { ...s.battle, endsAt: s.battle.endsAt + shift, startedAt: s.battle.startedAt + shift } });
    }
    this.store.set({ loopRunning: true, pausedAt: null });
  }

  /** Flash an expression (e.g. hype) then fall back to the host's base expression. */
  flashExpression(e: Expression, ms: number) {
    window.clearTimeout(this.expressionTimer);
    this.store.set({ expression: e });
    this.expressionTimer = window.setTimeout(() => this.store.set({ expression: this.baseExpression }), ms);
  }

  async say(text: string, mood: Mood, speak: boolean) {
    const host = this.store.get().host;
    this.store.set({ speech: { id: this.idSeq++, text, mood, ts: Date.now(), host } });
    if (mood === 'hype' || mood === 'celebrate') this.flashExpression('hype', Math.min(9000, 2500 + text.length * 45));
    if (speak) {
      const provider = await this.audio.speak(text, { host, mood });
      this.store.set({ voiceProvider: provider });
    }
  }

  // ───────────── battle / vinyl loop ─────────────

  private nextTracks(n: number): Track[] {
    const out: Track[] = [];
    for (let i = 1; i <= n; i++) out.push(this.playlist[(this.cursor + i) % this.playlist.length]);
    return out;
  }

  private newBattle(): Battle {
    const [a, b] = this.nextTracks(2);
    const now = Date.now();
    return {
      episodeId: `ep-${now.toString(36)}`,
      startedAt: now,
      endsAt: now + BATTLE_MS,
      options: [
        { id: 'A', track: a, web: 0, twitch: 0 },
        { id: 'B', track: b ?? a, web: 0, twitch: 0 },
      ],
    };
  }

  private async resolveBattle(force = false) {
    const s = this.store.get();
    if (!s.battle || s.swapping) return;
    const [A, B] = s.battle.options;
    const sa = optionScore(A);
    const sb = optionScore(B);
    const voted = sa + sb > 0;
    const winner = sb > sa ? B : A;
    const source: TrackSource = voted ? '1m1_5x_winner' : 'playlist_auto';
    if (!force && !s.loopRunning) return;
    await this.playNext(winner.track, source);
    this.store.set({ battle: this.newBattle() });
  }

  async playNext(track: Track, source: TrackSource) {
    const s = this.store.get();
    if (s.swapping) return;
    this.store.set({ swapping: true });
    this.triggerClip('VINYL_SWAP', 3400);
    const idx = this.playlist.findIndex((t) => t.id === track.id);
    if (idx >= 0) this.cursor = idx;
    const intro =
      source === '1m1_5x_winner'
        ? `The crowd has spoken. Up next: ${track.title} by ${track.artist}. 5 times power, locked in.`
        : `Rolling into ${track.title} by ${track.artist}.`;
    void this.say(intro, 'hype', true);
    const prevSfx = s.nowPlaying?.track.transitionSfx;
    const bridgeOutSfx = prevSfx === 'transition_sweep' ? 'transition_sweep' : 'vinyl_brake';
    this.audio.beginBridgeOut(1.5, bridgeOutSfx);
    const swap = this.stage
      ? this.stage.triggerVinylSwap(track, source, {
          onOldLifted: () => {
            this.audio.playSfx('riser', 0.85);
          },
          onNeedleDrop: () => {
            this.audio.playSfx('drop_impact', 0.92);
            if (source === '1m1_5x_winner') this.audio.playSfx('crowd_swell', 0.65);
            this.store.set({ nowPlaying: { track, source, startedAt: Date.now() } });
            void this.audio
              .playTrack(track, { transition: 'bridge', autoSfx: false })
              .then(() => this.store.set({ audioMode: this.audio.mode, audioRunning: this.audio.running }));
          },
        })
      : Promise.resolve().then(async () => {
          this.audio.playSfx('riser', 0.85);
          await new Promise<void>((r) => window.setTimeout(r, 950));
          this.audio.playSfx('drop_impact', 0.92);
          if (source === '1m1_5x_winner') this.audio.playSfx('crowd_swell', 0.65);
          this.store.set({ nowPlaying: { track, source, startedAt: Date.now() } });
          await this.audio.playTrack(track, { transition: 'bridge', autoSfx: false });
          this.store.set({ audioMode: this.audio.mode, audioRunning: this.audio.running });
        });
    try {
      await swap;
    } finally {
      this.store.set({ swapping: false });
    }
  }

  // ───────────── votes ─────────────

  registerWebVote(handle: string, optionId?: 'A' | 'B', demo = false) {
    const s = this.store.get();
    const clean = handle.replace(/^@/, '');
    if (demo && s.battle) {
      const idx = optionId ? (optionId === 'A' ? 0 : 1) : Math.random() > 0.5 ? 1 : 0;
      const options = s.battle.options.map((o, i) => (i === idx ? { ...o, web: o.web + 1 } : o)) as Battle['options'];
      this.store.set({ battle: { ...s.battle, options } });
    }
    this.store.set({ shoutout: { id: this.idSeq++, handle: clean, ts: Date.now() } });
    this.flashExpression('hype', 2800);
    if (!s.swapping && !s.sceneTransition) {
      const clip: DjClipId = this.voteFlip++ % 2 === 0 ? 'REACT_WHOA' : 'DROP_HYPE';
      this.triggerClip(clip, clip === 'REACT_WHOA' ? 2400 : 3200);
    }
    const now = Date.now();
    if (now - this.lastVoteSpeech > 14000) {
      this.lastVoteSpeech = now;
      void this.say(`Five times power vote from @${clean}! Respect.`, 'hype', true);
    }
  }

  private trickle() {
    const s = this.store.get();
    if (!s.battle) return;
    const idx = Math.random() > 0.5 ? 1 : 0;
    const key = Math.random() > 0.8 ? 'web' : 'twitch';
    const options = s.battle.options.map((o, i) => (i === idx ? { ...o, [key]: o[key] + 1 } : o)) as Battle['options'];
    this.store.set({ battle: { ...s.battle, options } });
    if (key === 'web') this.registerWebVote(DEMO_HANDLES[(Math.random() * DEMO_HANDLES.length) | 0]);
  }

  // ───────────── NYE ─────────────

  private startDryRun() {
    window.clearTimeout(this.dryRunTimer);
    const target = Date.now() + 10_000;
    this.store.set({ countdown: { targetMs: target, dryRun: true }, midnightAt: null });
    this.fired.clear();
    // return to the real countdown 45 s after the dry-run midnight
    this.dryRunTimer = window.setTimeout(() => {
      this.store.set({ countdown: { targetMs: Date.parse(NYE_TARGET_ISO), dryRun: false }, midnightAt: null });
    }, 10_000 + 45_000);
  }

  private runBeat(b: NyeBeat) {
    if (b.camera) this.setCamera(b.camera);
    if (b.burst) {
      this.audio.playSfx('drop_impact', 1.0);
      this.audio.playSfx('crowd_swell', 0.95);
      this.store.set({ midnightAt: Date.now() });
      this.triggerClip('NYE_CELEBRATE', 18000);
      this.stage?.triggerMidnightBurst();
    } else if (b.at <= 15 && b.at > 0) {
      this.audio.playSfx('countdown_braam', 0.82);
    }
    void this.say(b.text, b.mood, true);
  }

  private checkBeats(now: number) {
    const cd = this.store.get().countdown;
    const rem = (cd.targetMs - now) / 1000;
    const beats = cd.dryRun ? NYE_DRY_RUN_BEATS : NYE_BEATS;
    for (const b of beats) {
      const key = `${cd.targetMs}:${b.at}`;
      if (this.fired.has(key)) continue;
      if (rem <= b.at && rem > b.at - 4) {
        this.fired.add(key);
        this.runBeat(b);
      }
    }
  }

  // ───────────── tick / sync ─────────────

  private tick() {
    const now = Date.now();
    const s = this.store.get();
    this.checkBeats(now);
    if (s.audioRunning !== this.audio.running) this.store.set({ audioRunning: this.audio.running, audioMode: this.audio.mode });
    if (s.loopRunning && s.battle && now >= s.battle.endsAt && !s.swapping) void this.resolveBattle();
    if (this.demoTrickle && now - this.lastTrickle > 2600) {
      this.lastTrickle = now;
      this.trickle();
    }
    // periodic creator CTA is rendered by the HUD; keep a timestamp here for rotation
    if (now - this.lastCtaAt > 90_000) this.lastCtaAt = now;
    if (now - this.lastBroadcast > 500) this.broadcast();
  }

  broadcast(force = false) {
    const now = Date.now();
    if (!force && now - this.lastBroadcast < 450) return;
    this.lastBroadcast = now;
    const s: StageState = this.store.get();
    try {
      this.channel?.postMessage({ kind: 'state', state: s });
    } catch {
      /* structured clone failure — ignore */
    }
  }

  private async pollRemote() {
    if (!REMOTE_URL) return;
    try {
      const json = await fetchLive();
      this.store.set({ remote: 'ok' });
      const s = this.store.get();
      const remoteHost = extractActiveHost(json);
      if (remoteHost && remoteHost !== this.lastRemoteHost) {
        this.lastRemoteHost = remoteHost;
        this.store.set({ host: remoteHost });
      }
      const remote = normalizeBattle(json);
      if (remote) {
        if (!s.battle || s.battle.episodeId !== remote.episodeId) {
          if (!s.swapping) this.store.set({ battle: remote });
        } else {
          this.store.set({ battle: { ...s.battle, endsAt: remote.endsAt, options: remote.options } });
        }
      }
      // the very first poll only primes the dedupe sets (no replayed shoutouts/commands on page load)
      const first = !this.primed;
      this.primed = true;
      for (const v of extractVotes(json)) {
        if (this.seenVotes.has(v.id)) continue;
        this.seenVotes.add(v.id);
        if (!first) this.registerWebVote(v.handle);
      }
      for (const c of extractCommands(json)) {
        if (this.seenCommands.has(c.id)) continue;
        this.seenCommands.add(c.id);
        if (!first) void this.dispatch(c.command);
      }
    } catch {
      this.store.set({ remote: 'error' });
    }
  }
}

export const HOSTS: HostId[] = ['team_blue_girl', 'team_blue_boy', 'kyle'];
