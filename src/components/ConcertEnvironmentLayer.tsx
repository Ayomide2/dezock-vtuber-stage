import { useEffect, useRef } from 'react';
import type { AudioLevels } from '../engine/AudioVoiceEngine';
import { VENUE_IMAGE, type StageState, type VenueId } from '../engine/types';

interface Props {
  state: StageState;
  getLevels: () => AudioLevels;
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vrot: number;
  color: string;
  alpha: number;
}

const CONFETTI_COLORS = ['#F5C469', '#DE8435', '#38BDF8', '#2563EB', '#FFFFFF', '#FF4D6D'];

const pad = (n: number) => String(Math.floor(n)).padStart(2, '0');

function formatBackdropClock(targetMs: number, nowMs: number): { main: string; isZero: boolean } {
  const sec = Math.max(0, Math.ceil((targetMs - nowMs) / 1000));
  if (sec <= 0) return { main: '2027', isZero: true };
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return { main: `${pad(h)}:${pad(m)}:${pad(s)}`, isZero: false };
}

/**
 * ConcertBackdropLayer
 * --------------------
 * Unified 2D Anime/Cartoon Stage Backdrop (NO human crowd):
 *   - Clean cel-shaded 2D venue plate (`concert_stage.jpg` or `midnight_rooftop.jpg`)
 *   - Live 60fps animated glowing neon swirls, energy waveform ribbons, and radial speed-lines
 *     composited directly inside the giant backdrop screen / night sky behind Team Blue Girl
 *   - Giant bold glowing EST Midnight NYE 2027 Countdown Timer directly behind/above her head
 *   - Subtle beat-synced anime spotlights & crossing lasers
 */
export function ConcertBackdropLayer({ state, getLevels }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const live = useRef<{
    venue: VenueId;
    hype: boolean;
    swapping: boolean;
    targetMs: number;
    midnight: boolean;
  }>({
    venue: state.venue,
    hype: false,
    swapping: false,
    targetMs: state.countdown.targetMs,
    midnight: false,
  });

  live.current.venue = state.venue;
  live.current.hype = state.expression === 'hype' || !!state.shoutout;
  live.current.swapping = state.swapping;
  live.current.targetMs = state.countdown.targetMs;
  live.current.midnight = state.midnightAt !== null && Date.now() - state.midnightAt < 25000;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1920;
    const H = 1080;
    canvas.width = W;
    canvas.height = H;

    // Precompute radial speed lines for the backdrop animation
    const speedLines = Array.from({ length: 44 }, (_, i) => {
      const a = (i / 44) * Math.PI * 2;
      const s = Math.sin(i * 78.233) * 43758.5453;
      const f = s - Math.floor(s);
      return {
        angle: a,
        speed: 0.4 + f * 0.85,
        offset: f,
        width: 1.5 + f * 2.8,
        color: i % 4 === 0 ? '#DE8435' : i % 6 === 0 ? '#FF3B5C' : '#38BDF8',
      };
    });

    let raf = 0;
    let smoothBass = 0;
    let smoothMid = 0;
    let smoothBeat = 0;

    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      const t = now / 1000;
      const L = getLevels();
      smoothBass += (L.bass - smoothBass) * 0.22;
      smoothMid += (L.mid - smoothMid) * 0.2;
      smoothBeat += (L.beat - smoothBeat) * 0.3;

      const { venue, hype, swapping, targetMs, midnight } = live.current;
      const energy = hype || swapping || midnight ? 1 : 0;

      ctx.clearRect(0, 0, W, H);

      // Screen / Sky window bounds matched to the cel-shaded venue plates
      const isRooftop = venue === 'midnight_rooftop';
      const sx = isRooftop ? 300 : 356;
      const sy = isRooftop ? 96 : 112;
      const sw = isRooftop ? 1320 : 1208;
      const sh = isRooftop ? 560 : 690;
      const cx = W / 2;
      const cy = isRooftop ? 430 : 535;

      ctx.save();
      ctx.beginPath();
      ctx.rect(sx, sy, sw, sh);
      ctx.clip();

      // 1. Subtle radial energy glow behind the swirls
      ctx.globalCompositeOperation = 'screen';
      const coreGlow = ctx.createRadialGradient(cx, cy, 18, cx, cy, sw * 0.48);
      coreGlow.addColorStop(0, isRooftop ? `rgba(56, 189, 248, ${0.28 + smoothBass * 0.22})` : `rgba(56, 189, 248, ${0.42 + smoothBass * 0.25})`);
      coreGlow.addColorStop(0.45, `rgba(37, 99, 235, ${0.22 + smoothMid * 0.14})`);
      coreGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = coreGlow;
      ctx.fillRect(sx, sy, sw, sh);

      // 2. Animated glowing orbital swirls (matching cartoon_stage_concept_ref!)
      ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 4; k++) {
        const spin = t * (0.45 + k * 0.18) * (k % 2 === 0 ? 1 : -1) * (1 + energy * 0.45);
        const rx = (230 + k * 78) * (1 + smoothBass * 0.08);
        const ry = (84 + k * 28) * (1 + smoothBass * 0.08);
        ctx.save();
        ctx.translate(cx, cy + 20);
        ctx.rotate(-0.18 + Math.sin(t * 0.5 + k) * 0.06);

        ctx.beginPath();
        for (let step = 0; step <= 64; step++) {
          const ang = spin + (step / 64) * Math.PI * 1.45;
          const x = Math.cos(ang) * rx;
          const y = Math.sin(ang) * ry;
          if (step === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        const swirlColor = k % 2 === 0 ? '#38BDF8' : '#F5B869';
        ctx.strokeStyle = hexRgba(swirlColor, 0.52 + smoothBass * 0.35);
        ctx.lineWidth = (5.5 - k * 0.8) + smoothBass * 3;
        ctx.lineCap = 'round';
        ctx.shadowColor = swirlColor;
        ctx.shadowBlur = 18 + smoothBass * 16;
        ctx.stroke();
        ctx.restore();
      }
      ctx.shadowBlur = 0;

      // 3. Flowing dual anime energy ribbons / sound-wave lines across the backdrop
      const ribbons = [
        { color: '#38BDF8', amp: 58, freq: 0.0085, speed: 2.3, yOff: 10, lw: 4.5 },
        { color: '#F5B869', amp: 46, freq: 0.0068, speed: -1.8, yOff: 28, lw: 5.5 },
        { color: '#FF3B5C', amp: 32, freq: 0.011, speed: 3.0, yOff: -12, lw: 2.8 },
      ];
      for (const rb of ribbons) {
        ctx.beginPath();
        const amp = rb.amp * (0.75 + smoothBass * 0.85 + energy * 0.3);
        for (let x = sx; x <= sx + sw; x += 18) {
          const nx = (x - cx) / (sw * 0.5);
          const env = Math.max(0.15, 1 - nx * nx * 0.72);
          const y =
            cy +
            rb.yOff +
            Math.sin(x * rb.freq + t * rb.speed) * amp * env +
            Math.cos(x * rb.freq * 1.9 - t * rb.speed * 0.7) * (amp * 0.35) * env;
          if (x === sx) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = hexRgba(rb.color, 0.62 + smoothMid * 0.25);
        ctx.lineWidth = rb.lw + smoothBass * 2.2;
        ctx.shadowColor = rb.color;
        ctx.shadowBlur = 14;
        ctx.stroke();
      }
      ctx.shadowBlur = 0;

      // 4. Radial anime speed lines streaming outward from behind the DJ
      for (const sl of speedLines) {
        const p = (t * sl.speed * (1 + energy * 0.5) + sl.offset) % 1;
        const r0 = 160 + Math.pow(p, 1.8) * 280;
        const r1 = r0 + 70 + p * 220 + smoothBass * 80;
        const x0 = cx + Math.cos(sl.angle) * r0;
        const y0 = cy + Math.sin(sl.angle) * r0 * 0.62;
        const x1 = cx + Math.cos(sl.angle) * r1;
        const y1 = cy + Math.sin(sl.angle) * r1 * 0.62;

        const lg = ctx.createLinearGradient(x0, y0, x1, y1);
        lg.addColorStop(0, 'rgba(255,255,255,0)');
        lg.addColorStop(0.5, sl.color);
        lg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = lg;
        ctx.globalAlpha = (0.34 + smoothBass * 0.34) * (1 - Math.abs(p - 0.5) * 1.45);
        ctx.lineWidth = sl.width;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // 5. GIANT GLOWING NYE 2027 COUNTDOWN TIMER directly above/behind Team Blue Girl's head!
      ctx.globalCompositeOperation = 'source-over';
      const clock = formatBackdropClock(targetMs, Date.now());
      const timerY = isRooftop ? 176 : 196;

      // Micro-label above countdown
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 17px "Inter", "Helvetica Neue", Arial, sans-serif';
      ctx.fillStyle = 'rgba(224, 244, 255, 0.9)';
      ctx.shadowColor = 'rgba(56, 189, 248, 0.7)';
      ctx.shadowBlur = 10;
      ctx.fillText(clock.isZero ? 'HAPPY NEW YEAR • 1M1 STORIES IS LIVE' : 'EST MIDNIGHT • NEW YORK • TORONTO', cx, timerY - 62);

      // Huge bold glowing countdown digits (amber-cream glow, 100% unobstructed above curls!)
      ctx.font = '900 108px "Inter", "Helvetica Neue", Arial, sans-serif';
      const digitGrad = ctx.createLinearGradient(cx, timerY - 52, cx, timerY + 52);
      digitGrad.addColorStop(0, '#FFFDF6');
      digitGrad.addColorStop(0.52, '#FFE0A3');
      digitGrad.addColorStop(1, '#DE8435');

      // Dark cel-shaded outline so digits stay 100% readable against bright swirls
      ctx.lineWidth = 10;
      ctx.strokeStyle = 'rgba(10, 14, 26, 0.86)';
      ctx.lineJoin = 'round';
      ctx.strokeText(clock.main, cx, timerY);

      ctx.shadowColor = clock.isZero ? '#FF3B5C' : '#DE8435';
      ctx.shadowBlur = 26 + smoothBass * 18 + smoothBeat * 14;
      ctx.fillStyle = digitGrad;
      ctx.fillText(clock.main, cx, timerY);
      ctx.shadowBlur = 0;

      ctx.restore();

      // 6. Subtle beat-reactive sweeping anime spotlight beams from overhead truss
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const beams = [
        { ox: 440, oy: 120, color: '#FF3B5C', base: 0.34, amp: 0.16, speed: 0.72, phase: 0.0 },
        { ox: 690, oy: 112, color: '#38BDF8', base: 0.14, amp: 0.18, speed: 0.86, phase: 1.5 },
        { ox: 1230, oy: 112, color: '#38BDF8', base: -0.14, amp: 0.18, speed: 0.86, phase: 2.9 },
        { ox: 1480, oy: 120, color: '#DE8435', base: -0.34, amp: 0.16, speed: 0.72, phase: 4.1 },
      ];
      for (const b of beams) {
        const a = b.base + Math.sin(t * b.speed + b.phase) * (b.amp + energy * 0.08);
        const ex = b.ox + Math.sin(a) * 760;
        const ey = b.oy + Math.cos(a) * 760;
        const g = ctx.createLinearGradient(b.ox, b.oy, ex, ey);
        const alpha = 0.1 + smoothBass * 0.09 + energy * 0.06;
        g.addColorStop(0, hexRgba(b.color, alpha));
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(b.ox - 8, b.oy);
        ctx.lineTo(b.ox + 8, b.oy);
        ctx.lineTo(ex + 95, ey);
        ctx.lineTo(ex - 95, ey);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [getLevels]);

  return (
    <div className="concert-backdrop-wrap" aria-hidden>
      <img className="venue-plate" src={VENUE_IMAGE[state.venue]} alt="" draggable={false} />
      <canvas className="concert-backdrop" ref={canvasRef} />
    </div>
  );
}

/**
 * ConcertForegroundLayer
 * ----------------------
 * Zero human crowd! Renders only clean festive metallic confetti that intensifies on
 * 5x Power Votes, Vinyl Swaps, Venue Shatters, and Midnight.
 */
export function ConcertForegroundLayer({ state, getLevels }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const burstRef = useRef(0);
  const live = useRef({ hot: false, midnight: false });

  useEffect(() => {
    const midnight = state.midnightAt !== null && Date.now() - state.midnightAt < 25000;
    const hot = state.expression === 'hype' || state.swapping || !!state.shoutout || !!state.sceneTransition || midnight;
    live.current = { hot, midnight };
    if (hot) {
      burstRef.current = Math.max(burstRef.current, midnight ? 1.4 : 0.9);
    }
  }, [state.expression, state.swapping, state.shoutout, state.sceneTransition, state.midnightAt]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1920;
    const H = 1080;
    canvas.width = W;
    canvas.height = H;

    const confetti: ConfettiPiece[] = [];
    for (let i = 0; i < 26; i++) {
      confetti.push({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 32,
        vy: 30 + Math.random() * 52,
        w: 6 + Math.random() * 7,
        h: 3 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 4.5,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        alpha: 0.42 + Math.random() * 0.35,
      });
    }

    let raf = 0;
    let last = performance.now();

    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      const L = getLevels();
      burstRef.current = Math.max(0, burstRef.current - dt * 0.32);

      ctx.clearRect(0, 0, W, H);

      const target = burstRef.current > 0.15 || live.current.midnight ? 96 : 26;
      while (confetti.length < target) {
        confetti.push({
          x: Math.random() * W,
          y: -20 - Math.random() * 120,
          vx: (Math.random() - 0.5) * 65,
          vy: 70 + Math.random() * 105,
          w: 7 + Math.random() * 8,
          h: 3 + Math.random() * 5,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 6.5,
          color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          alpha: 0.62 + Math.random() * 0.32,
        });
      }

      for (let i = confetti.length - 1; i >= 0; i--) {
        const c = confetti[i];
        c.x += (c.vx + Math.sin(t * 2.1 + i) * 20) * dt;
        c.y += c.vy * (1 + L.bass * 0.25) * dt;
        c.rot += c.vrot * dt;
        if (c.y > H + 20) {
          if (confetti.length > target) {
            confetti.splice(i, 1);
            continue;
          }
          c.y = -20;
          c.x = Math.random() * W;
        }
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.globalAlpha = c.alpha;
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h * (0.4 + 0.6 * Math.abs(Math.cos(c.rot * 2))));
        ctx.restore();
      }
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [getLevels]);

  return <canvas className="concert-foreground" ref={canvasRef} aria-hidden />;
}

function hexRgba(hex: string, alpha: number): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}
