import { useEffect, useRef } from 'react';
import { animate, stagger } from 'animejs';
import { VENUE_IMAGE, VENUE_LABEL, type SceneTransition } from '../engine/types';

const COLS = 10;
const ROWS = 6;
const SHARDS = Array.from({ length: COLS * ROWS }, (_, idx) => {
  const col = idx % COLS;
  const row = Math.floor(idx / COLS);
  return { idx, col, row };
});

interface Props {
  transition: SceneTransition | null;
  stageElRef: React.RefObject<HTMLDivElement>;
}

/** Synthesize a crisp reverse-whoosh suck-in followed by a sub-bass impact drop via Web Audio. */
function playShatterSfx() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // 1. Reverse noise suck-in (0.00s -> 0.42s)
    const len = Math.floor(ctx.sampleRate * 0.44);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const p = i / len;
      data[i] = (Math.random() * 2 - 1) * Math.pow(p, 2.4);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(240, now);
    filter.frequency.exponentialRampToValueAtTime(3400, now + 0.42);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.01, now);
    nGain.gain.exponentialRampToValueAtTime(0.32, now + 0.41);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    noise.connect(filter).connect(nGain).connect(ctx.destination);
    noise.start(now);

    // 2. Shatter snap + sub-bass impact drop on lock-in (1.58s)
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, now + 1.56);
    osc.frequency.exponentialRampToValueAtTime(38, now + 1.98);
    const oGain = ctx.createGain();
    oGain.gain.setValueAtTime(0.001, now + 1.55);
    oGain.gain.linearRampToValueAtTime(0.38, now + 1.58);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 2.02);
    osc.connect(oGain).connect(ctx.destination);
    osc.start(now + 1.55);
    osc.stop(now + 2.05);

    window.setTimeout(() => void ctx.close(), 2300);
  } catch {
    // Browser autoplay gate may block SFX before first click; visual transition still runs cleanly
  }
}

/**
 * SceneShatterOverlay
 * -------------------
 * Real-time 60fps Anime Power Scene-Shatter Transition (shatter_craft + anime cheats):
 *   Beat 1 (0.00–0.38s): Anticipation pullback + Reverse Audio Suck-In
 *   Beat 2 (0.38–0.45s): 2–3 frame high-contrast B&W Impact Frame + radial speed lines
 *   Beat 3 (0.45–1.22s): 10×6 CSS 3D DOM Shatter exploding along curved Z-arcs + whip zoom
 *   Beat 4 (1.02–1.60s): Incoming new-venue 60 shards fly in & snap-lock (inOutQuint)
 *   Beat 5 (1.60–1.92s): 4-frame damped Impact Camera Shake + sub-bass drop
 */
export function SceneShatterOverlay({ transition, stageElRef }: Props) {
  const outRef = useRef<HTMLDivElement>(null);
  const inRef = useRef<HTMLDivElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const smearRef = useRef<HTMLDivElement>(null);
  const badgeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!transition) return;
    const stageEl = stageElRef.current;
    const outShards = outRef.current?.querySelectorAll('.shatter-shard');
    const inShards = inRef.current?.querySelectorAll('.shatter-shard');
    const flash = flashRef.current;
    const smear = smearRef.current;
    const badge = badgeRef.current;

    playShatterSfx();
    const timers: number[] = [];

    // Beat 1: Anticipation pullback (0 -> 380ms)
    if (stageEl) {
      animate(stageEl, {
        scale: [1, 0.955],
        duration: 360,
        ease: 'inQuad',
      });
    }

    // Beat 2: 2–3 frame high-contrast B&W Impact Frame (380ms -> 455ms)
    timers.push(
      window.setTimeout(() => {
        if (stageEl) stageEl.classList.add('is-impact-frame');
        if (flash) flash.style.opacity = '1';
      }, 380),
    );
    timers.push(
      window.setTimeout(() => {
        if (stageEl) stageEl.classList.remove('is-impact-frame');
        if (flash) flash.style.opacity = '0';
      }, 455),
    );

    // Beat 3: Outgoing 10×6 3D Shard Shatter + Whip Zoom Pull-Through (440ms -> 1220ms)
    timers.push(
      window.setTimeout(() => {
        if (smear) {
          animate(smear, { opacity: [0, 0.95, 0], scale: [0.85, 1.35], duration: 860, ease: 'outExpo' });
        }
        if (stageEl) {
          animate(stageEl, { scale: [0.955, 1.08, 1], duration: 780, ease: 'inOutQuint' });
        }
        if (outShards && outShards.length) {
          animate(outShards, {
            translateX: (_el: unknown, i: number) => {
              const col = i % COLS;
              return (col - (COLS - 1) / 2) * 85 + Math.sin(i * 19.7) * 45;
            },
            translateY: (_el: unknown, i: number) => {
              const row = Math.floor(i / COLS);
              return (row - (ROWS - 1) / 2) * 75 - 40 + Math.cos(i * 13.3) * 40;
            },
            translateZ: (_el: unknown, i: number) => 360 + ((i * 73) % 480),
            rotateX: (_el: unknown, i: number) => (i % 2 === 0 ? 1 : -1) * (35 + (i % 45)),
            rotateY: (_el: unknown, i: number) => (i % 3 === 0 ? 1 : -1) * (40 + (i % 55)),
            rotateZ: (_el: unknown, i: number) => ((i % 7) - 3) * 14,
            opacity: [1, 1, 0],
            duration: 760,
            delay: stagger(16, { grid: [COLS, ROWS], from: 'center' }),
            ease: 'inOutQuint',
          } as never);
        }
      }, 440),
    );

    // Beat 4: Incoming New Venue Shards fly in from deep Z-space & snap-lock (960ms -> 1580ms)
    timers.push(
      window.setTimeout(() => {
        if (inRef.current) inRef.current.style.opacity = '1';
        if (badge) {
          animate(badge, { opacity: [0, 1, 1, 0], translateY: [24, 0, 0, -16], duration: 1050, ease: 'outQuint' });
        }
        if (inShards && inShards.length) {
          animate(inShards, {
            translateX: {
              from: (_el: unknown, i: number) => ((i % COLS) - (COLS - 1) / 2) * 110,
              to: 0,
            },
            translateY: {
              from: (_el: unknown, i: number) => (Math.floor(i / COLS) - (ROWS - 1) / 2) * 90 + 30,
              to: 0,
            },
            translateZ: { from: (_el: unknown, i: number) => -680 - ((i * 53) % 360), to: 0 },
            rotateX: { from: (_el: unknown, i: number) => (i % 2 === 0 ? -40 : 40), to: 0 },
            rotateY: { from: (_el: unknown, i: number) => (i % 3 === 0 ? 45 : -45), to: 0 },
            opacity: [0, 1, 1],
            duration: 620,
            delay: stagger(12, { grid: [COLS, ROWS], from: 'last' }),
            ease: 'inOutQuint',
          } as never);
        }
      }, 960),
    );

    // Beat 5: Impact Camera Shake on lock-in (1580ms -> 1920ms)
    timers.push(
      window.setTimeout(() => {
        if (stageEl) {
          animate(stageEl, {
            translateX: [0, -12, 10, -7, 5, -2, 0],
            translateY: [0, 8, -7, 5, -3, 1, 0],
            duration: 320,
            ease: 'outQuad',
          });
        }
      }, 1580),
    );

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      if (stageEl) {
        stageEl.classList.remove('is-impact-frame');
        stageEl.style.transform = '';
      }
    };
  }, [transition, stageElRef]);

  if (!transition) return null;

  const fromImg = VENUE_IMAGE[transition.from];
  const toImg = VENUE_IMAGE[transition.to];

  return (
    <div className="shatter-root" aria-hidden>
      {/* Outgoing shattered scene shards */}
      <div className="shatter-grid" ref={outRef}>
        {SHARDS.map(({ idx, col, row }) => (
          <div
            key={`out-${idx}`}
            className="shatter-shard"
            style={{
              backgroundImage: `url(${fromImg})`,
              backgroundSize: `${COLS * 100}% ${ROWS * 100}%`,
              backgroundPosition: `${(col / (COLS - 1)) * 100}% ${(row / (ROWS - 1)) * 100}%`,
            }}
          />
        ))}
      </div>

      {/* Incoming reassembling scene shards */}
      <div className="shatter-grid shatter-grid-in" ref={inRef} style={{ opacity: 0 }}>
        {SHARDS.map(({ idx, col, row }) => (
          <div
            key={`in-${idx}`}
            className="shatter-shard"
            style={{
              backgroundImage: `url(${toImg})`,
              backgroundSize: `${COLS * 100}% ${ROWS * 100}%`,
              backgroundPosition: `${(col / (COLS - 1)) * 100}% ${(row / (ROWS - 1)) * 100}%`,
            }}
          />
        ))}
      </div>

      {/* Anime radial speed-line smear bridge */}
      <div className="shatter-smear" ref={smearRef} />

      {/* 2–3 frame high-contrast Impact Flash */}
      <div className="shatter-impact-flash" ref={flashRef} />

      {/* Venue arrival callout */}
      <div className="shatter-venue-badge" ref={badgeRef}>
        <small>NEXT STAGE UNLOCKED</small>
        <strong>{VENUE_LABEL[transition.to]}</strong>
      </div>
    </div>
  );
}
