import { useEffect, useRef } from 'react';
import { animate } from 'animejs';
import type { AudioLevels } from '../engine/AudioVoiceEngine';
import type { TurntableStage3D, VTuberRect } from '../engine/TurntableStage3D';
import {
  SPIDERVERSE_FRAME_KEYS,
  SPIDERVERSE_FRAME_URLS,
  resolveClipFrame,
  type DjClipId,
} from '../engine/spiderversePack';
import type { Expression, HostId, StageState } from '../engine/types';

interface LegacyHostAsset {
  idle: string;
  talking: string;
  hype: string;
  synthetic: boolean;
}

export const HOST_ASSETS: Record<Exclude<HostId, 'team_blue_girl'>, LegacyHostAsset> = {
  team_blue_boy: {
    idle: '/assets/dj/team_blue_boy_idle.png',
    talking: '/assets/dj/team_blue_boy_idle.png',
    hype: '/assets/dj/team_blue_boy_idle.png',
    synthetic: true,
  },
  kyle: {
    idle: '/assets/kyle/kyle_idle.png',
    talking: '/assets/kyle/kyle_talking.png',
    hype: '/assets/kyle/kyle_hype.png',
    synthetic: false,
  },
};

const LEGACY_HOSTS = Object.keys(HOST_ASSETS) as Array<Exclude<HostId, 'team_blue_girl'>>;
const EXPRESSIONS: Expression[] = ['idle', 'talking', 'hype'];
const AUTO_ROTATION: DjClipId[] = [
  'IDLE_GROOVE',
  'CUE_MIX',
  'IDLE_GROOVE',
  'SCRATCH_LEFT',
  'IDLE_GROOVE',
  'SCRATCH_RIGHT',
];

// 1:1 square anchor so wide-arm Spider-Verse poses (shatter_boom, nye_celebrate) never clip
const BASE_H = 1000;
const BASE_W = 1000;

interface Props {
  state: StageState;
  getLevels: () => AudioLevels;
  getStage: () => TurntableStage3D | null;
}

/**
 * Layered 2.5D VTuber anchored to the world-space plane behind the 3D decks.
 *
 * For `team_blue_girl` (default Lead DJ — **Team Blue Kitsune**), drives the full
 * **25-state Static-Mask Spider-Verse Pack**:
 *  - Static porcelain Kitsune mask eliminates mouth lip-sync and eye blinking
 *  - Calm masked-DJ hand-gesture cadence while speaking
 *  - Beat-quantized groove, headphone cue & knob mixing, and left/right scratch loops
 *  - Prepared reaction one-shots (vinyl hold, shatter coil->boom, whoa, laugh, smirk, etc.)
 *  - Single `.is-active` frame class + eager sync decode (zero ghosting, zero blank swaps)
 *  - 12 fps "animate on twos" stepped rhythm, volume-preserving beat squash-and-stretch,
 *    and RGB chromatic aberration hit punch.
 */
export function DjVtuberLayer({ state, getLevels, getStage }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const bobRef = useRef<HTMLDivElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const svImgs = useRef<Record<string, HTMLImageElement | null>>({});
  const legacyImgs = useRef<Record<string, HTMLImageElement | null>>({});

  const live = useRef({
    host: state.host,
    expression: state.expression,
    actionClip: state.actionClip,
    speech: state.speech,
    bpm: state.nowPlaying?.track.bpm ?? 115,
    shoutoutAt: state.shoutout?.ts ?? 0,
  });
  live.current.host = state.host;
  live.current.expression = state.expression;
  live.current.actionClip = state.actionClip;
  live.current.speech = state.speech;
  live.current.bpm = state.nowPlaying?.track.bpm ?? 115;
  live.current.shoutoutAt = state.shoutout?.ts ?? 0;

  // Quick pop when switching hosts
  const firstHost = useRef(true);
  useEffect(() => {
    if (firstHost.current) {
      firstHost.current = false;
      return;
    }
    const el = popRef.current;
    if (el) animate(el, { translateY: ['4%', '0%'], scale: [0.97, 1], duration: 650, ease: 'outQuint' });
  }, [state.host]);

  useEffect(() => {
    let raf = 0;
    let talkHold = 0;
    let talkOn = false;
    let activeImg: HTMLImageElement | null = null;
    let lastHost: HostId | null = null;
    let lastRgb = false;
    let lastRect: VTuberRect | null = null;
    const rect: VTuberRect = { cx: 0.5, bottom: 0.22, height: 0.8 };

    const clearAllActive = () => {
      for (const k of SPIDERVERSE_FRAME_KEYS) {
        svImgs.current[k]?.classList.remove('is-active');
      }
      for (const h of LEGACY_HOSTS) {
        for (const e of EXPRESSIONS) {
          legacyImgs.current[`${h}:${e}`]?.classList.remove('is-active');
        }
      }
      activeImg = null;
    };

    const activateImg = (next: HTMLImageElement | null) => {
      if (next === activeImg) return;
      if (next && !next.complete && activeImg?.complete) return;
      if (activeImg) activeImg.classList.remove('is-active');
      if (next) next.classList.add('is-active');
      activeImg = next;
    };

    // Defensive reset on mount so strictly one frame starts visible, and eagerly decode all sprites
    clearAllActive();
    for (const k of SPIDERVERSE_FRAME_KEYS) {
      svImgs.current[k]?.decode?.().catch(() => {});
    }
    activateImg(svImgs.current.idle_groove_1 ?? null);

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const root = rootRef.current;
      const frame = frameRef.current;
      const bob = bobRef.current;
      if (!root || !frame || !bob) return;

      const L = getLevels();
      const t = now / 1000;
      const wallNow = Date.now();
      const { host, expression, actionClip, speech, bpm, shoutoutAt } = live.current;

      if (host !== lastHost) {
        clearAllActive();
        lastHost = host;
      }

      // ── 12 fps "animate on twos" stepped rhythm ──
      const tStep = Math.floor(t * 12) / 12;
      let rgbHit = false;
      let motionIntensity = 1;

      if (host === 'team_blue_girl') {
        // Priority: 1. Major event clip (shatter/vinyl) -> 2. Explicit actionClip ->
        //           3. Calm masked-DJ speaking gestures -> 4. expression hype ->
        //           5. Auto-Choreography Director (10s rotation)
        let frameKey = 'idle_groove_1';
        const isPriorityEvent = actionClip && (actionClip.clip === 'SHATTER_REACT' || actionClip.clip === 'VINYL_SWAP');
        const speechDuration = speech ? Math.max(4500, speech.text.length * 62) : 0;
        const speechElapsed = speech ? wallNow - speech.ts : Infinity;
        const speechActive = !!speech && speechElapsed >= 0 && speechElapsed < speechDuration;

        if (isPriorityEvent && actionClip) {
          const s = resolveClipFrame(actionClip.clip, wallNow - actionClip.startedAt, bpm);
          frameKey = s.frameKey;
          rgbHit = s.rgbHit;
          motionIntensity = actionClip.clip === 'SHATTER_REACT' ? 1.65 : 1.25;
        } else if (actionClip) {
          const s = resolveClipFrame(actionClip.clip, wallNow - actionClip.startedAt, bpm);
          frameKey = s.frameKey;
          rgbHit = s.rgbHit;
          motionIntensity = actionClip.clip === 'DROP_HYPE' || actionClip.clip === 'NYE_CELEBRATE' ? 1.5 : 1.15;
        } else if (speechActive || L.isSpeaking || expression === 'talking') {
          const talkElapsed = speechActive ? speechElapsed : now;
          const s = resolveClipFrame('TALK_CYCLE', talkElapsed, bpm);
          frameKey = s.frameKey;
          motionIntensity = 1.15;
        } else if (expression === 'hype') {
          const s = resolveClipFrame('DROP_HYPE', now, bpm);
          frameKey = s.frameKey;
          rgbHit = s.rgbHit;
          motionIntensity = 1.5;
        } else {
          // Auto-Choreography Director: rotate smoothly every 10s through groove, cue/mix, and scratches
          const slot = Math.floor(t / 10) % AUTO_ROTATION.length;
          const autoClip = AUTO_ROTATION[slot];
          const slotElapsed = (t % 10) * 1000;
          const s = resolveClipFrame(autoClip, slotElapsed, bpm);
          frameKey = s.frameKey;
        }

        // Brief RGB split on fresh 5× Power Vote shoutouts
        if (shoutoutAt > 0 && wallNow - shoutoutAt < 650) rgbHit = true;

        activateImg(svImgs.current[frameKey] ?? svImgs.current.idle_groove_1 ?? null);
      } else {
        const asset = HOST_ASSETS[host];
        let eff: Expression = 'idle';
        if (expression === 'hype') eff = 'hype';
        else if (L.isSpeaking) {
          if (L.voice > 0.18) {
            talkOn = true;
            talkHold = now + 90;
          } else if (now > talkHold) talkOn = false;
          eff = talkOn ? 'talking' : 'idle';
        } else if (expression === 'talking') {
          eff = Math.floor(now / 170) % 3 === 0 ? 'idle' : 'talking';
        }
        motionIntensity = eff === 'hype' ? 1.85 : L.isSpeaking ? 1.2 : 1;
        const targetKey = `${host}:${asset.synthetic ? 'idle' : eff}`;
        activateImg(legacyImgs.current[targetKey] ?? null);
        let filter = `brightness(${(1 + L.level * 0.06 + L.beat * 0.06).toFixed(3)})`;
        if (asset.synthetic && eff === 'hype') filter += ' saturate(1.25) brightness(1.08)';
        bob.style.filter = filter;
      }

      if (rgbHit !== lastRgb) {
        lastRgb = rgbHit;
        bob.classList.toggle('is-rgb-hit', rgbHit);
      }

      // ── position from the 3D camera ──
      const stage = getStage();
      const r = stage ? stage.vtuberRect : rect;
      const W = root.clientWidth || 1920;
      const H = root.clientHeight || 1080;
      const h = r.height * H;
      const s = h / BASE_H;
      const left = r.cx * W - (BASE_W * s) / 2;
      const top = H - r.bottom * H - h;
      if (!lastRect || lastRect.cx !== r.cx || lastRect.bottom !== r.bottom || lastRect.height !== r.height) {
        frame.style.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0) scale(${s.toFixed(4)})`;
        lastRect = { ...r };
      }

      // ── Volume-preserving beat-synced squash-and-stretch + parabolic head-bob ──
      const beat = L.beat * motionIntensity;
      const arcX = Math.sin(tStep * 1.45) * (3.5 + L.mid * 4.5 * motionIntensity);
      const bobY = -beat * 12 - L.bass * 6 * motionIntensity - Math.abs(Math.cos(tStep * 1.45)) * 3 + Math.sin(tStep * 1.7) * 2;
      const rot = Math.sin(tStep * 1.45) * (0.7 + L.mid * 0.55 * motionIntensity);
      const squashY = 1 + Math.sin(tStep * 1.6) * 0.008 + beat * 0.022 + L.voice * 0.008;
      const squashX = 1 / Math.sqrt(squashY);
      if (host === 'team_blue_girl') {
        bob.style.filter = `brightness(${(1 + L.level * 0.04 + beat * 0.05).toFixed(3)})`;
      }
      bob.style.transform = `translate3d(${arcX.toFixed(2)}px, ${bobY.toFixed(2)}px, 0) rotate(${rot.toFixed(3)}deg) scale(${squashX.toFixed(4)}, ${squashY.toFixed(4)})`;
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [getLevels, getStage]);

  return (
    <div className="vt-layer" ref={rootRef} aria-hidden>
      <div className="vt-frame" ref={frameRef} style={{ width: BASE_W, height: BASE_H }}>
        <div className="vt-pop" ref={popRef}>
          <div className="vt-bob" ref={bobRef}>
            {SPIDERVERSE_FRAME_KEYS.map((key) => (
              <img
                key={`sv:${key}`}
                ref={(el) => {
                  svImgs.current[key] = el;
                }}
                src={SPIDERVERSE_FRAME_URLS[key]}
                alt=""
                draggable={false}
                loading="eager"
                decoding="sync"
              />
            ))}
            {LEGACY_HOSTS.flatMap((h) =>
              EXPRESSIONS.map((e) => {
                const a = HOST_ASSETS[h];
                if (a.synthetic && e !== 'idle') return null;
                return (
                  <img
                    key={`${h}:${e}`}
                    ref={(el) => {
                      legacyImgs.current[`${h}:${e}`] = el;
                    }}
                    src={a[e]}
                    alt=""
                    draggable={false}
                    loading="eager"
                    decoding="sync"
                  />
                );
              }),
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
