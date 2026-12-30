import { useEffect, useRef } from 'react';
import { animate } from 'animejs';
import type { AudioLevels } from '../engine/AudioVoiceEngine';
import type { TurntableStage3D, VTuberRect } from '../engine/TurntableStage3D';
import type { Expression, HostId, StageState } from '../engine/types';

interface HostAsset {
  idle: string;
  talking: string;
  hype: string;
  /** true when talking/hype art is missing and we fake it with motion + grading */
  synthetic: boolean;
}

export const HOST_ASSETS: Record<HostId, HostAsset> = {
  team_blue_girl: {
    idle: '/assets/dj/team_blue_girl_idle.png',
    talking: '/assets/dj/team_blue_girl_talking.png',
    hype: '/assets/dj/team_blue_girl_hype.png',
    synthetic: false,
  },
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

const HOSTS = Object.keys(HOST_ASSETS) as HostId[];
const EXPRESSIONS: Expression[] = ['idle', 'talking', 'hype'];
const BASE_H = 1000; // px, portrait is 3:4
const BASE_W = 750;

interface Props {
  state: StageState;
  getLevels: () => AudioLevels;
  getStage: () => TurntableStage3D | null;
}

/**
 * Layered 2.5D VTuber sitting behind the 3D decks. The portrait is anchored to a world-space plane
 * in the 3D scene, so `vtuberRect` (projected every frame) keeps it perspective-correct through
 * every camera preset. Expressions swap between pre-rendered frames; `talking` auto-alternates
 * with `idle` on audio amplitude for lip-sync, plus beat-reactive head-bob and breathing.
 */
export function DjVtuberLayer({ state, getLevels, getStage }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const bobRef = useRef<HTMLDivElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const imgs = useRef<Record<string, HTMLImageElement | null>>({});
  const live = useRef({ host: state.host, expression: state.expression });
  live.current.host = state.host;
  live.current.expression = state.expression;

  // quick pop when the live host is switched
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
    let lastKey = '';
    let lastRect: VTuberRect | null = null;
    const rect: VTuberRect = { cx: 0.5, bottom: 0.22, height: 0.8 };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const root = rootRef.current;
      const frame = frameRef.current;
      const bob = bobRef.current;
      if (!root || !frame || !bob) return;
      const L = getLevels();
      const t = now / 1000;
      const { host, expression } = live.current;
      const asset = HOST_ASSETS[host];

      // ── expression selection ──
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
      const key = `${host}:${eff}`;
      if (key !== lastKey) {
        lastKey = key;
        for (const h of HOSTS) {
          const a = HOST_ASSETS[h];
          for (const e of EXPRESSIONS) {
            const el = imgs.current[`${h}:${e}`];
            if (!el) continue;
            // synthetic hosts only render their single frame
            const visible = h === host && (a.synthetic ? e === 'idle' : e === eff);
            el.style.visibility = visible ? 'visible' : 'hidden';
          }
        }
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

      // ── anime "animate on twos" stepped rhythm + curved arc head-bob & breathing ──
      // Quantize subtle sway/bob to ~15fps (on-twos anime feel) so motion reads hand-drawn, not robotic
      const tStep = Math.floor(t * 15) / 15;
      const hype = eff === 'hype' ? 1.85 : L.isSpeaking ? 1.2 : 1;
      const beat = L.beat * hype;
      // Curved parabolic arc: horizontal sway couples with vertical lift
      const arcX = Math.sin(tStep * 1.45) * (4.5 + L.mid * 5 * hype);
      const bobY = -beat * 14 - L.bass * 7 * hype - Math.abs(Math.cos(tStep * 1.45)) * 4 + Math.sin(tStep * 1.7) * 2.5;
      const rot = Math.sin(tStep * 1.45) * (0.85 + L.mid * 0.65 * hype) + (L.isSpeaking ? Math.sin(tStep * 9) * L.voice * 0.8 : 0);
      // Squash-and-stretch breathing pulse on beat hits
      const squashY = 1 + Math.sin(tStep * 1.6) * 0.007 + beat * 0.016 + L.voice * 0.008;
      const squashX = 1 / Math.sqrt(squashY);
      let filter = `brightness(${(1 + L.level * 0.06 + beat * 0.06).toFixed(3)})`;
      if (asset.synthetic && eff === 'hype') filter += ' saturate(1.25) brightness(1.08)';
      const synthTalk = asset.synthetic && eff === 'talking' ? 1 + Math.sin(tStep * 22) * 0.004 : 1;
      bob.style.transform = `translate3d(${arcX.toFixed(2)}px, ${bobY.toFixed(2)}px, 0) rotate(${rot.toFixed(3)}deg) scale(${(squashX * synthTalk).toFixed(4)}, ${(squashY * synthTalk).toFixed(4)})`;
      bob.style.filter = filter;
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [getLevels, getStage]);

  return (
    <div className="vt-layer" ref={rootRef} aria-hidden>
      <div className="vt-frame" ref={frameRef} style={{ width: BASE_W, height: BASE_H }}>
        <div className="vt-pop" ref={popRef}>
        <div className="vt-bob" ref={bobRef}>
          {HOSTS.flatMap((h) =>
            EXPRESSIONS.map((e) => {
              const a = HOST_ASSETS[h];
              if (a.synthetic && e !== 'idle') return null;
              return (
                <img
                  key={`${h}:${e}`}
                  ref={(el) => {
                    imgs.current[`${h}:${e}`] = el;
                  }}
                  src={a[e]}
                  alt=""
                  draggable={false}
                  style={{ visibility: h === 'team_blue_girl' && e === 'idle' ? 'visible' : 'hidden' }}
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
