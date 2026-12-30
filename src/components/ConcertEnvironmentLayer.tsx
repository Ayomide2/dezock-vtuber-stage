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
      const sy = isRooftop ? 112 : 122;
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
      ctx.restore();

      // 5. PHYSICAL TRUSS-MOUNTED 7-SEGMENT LED COUNTDOWN (modeled on IMG_2277.webp, bolted into overhead truss)
      const clock = formatBackdropClock(targetMs, Date.now());
      drawTrussLedScoreboard(ctx, cx, clock.main, clock.isZero, smoothBass, smoothBeat, t);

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

// 7-segment LED bitmask: [A(top), B(tr), C(br), D(bottom), E(bl), F(tl), G(mid)]
const SEG_MAP: Record<string, number[]> = {
  '0': [1, 1, 1, 1, 1, 1, 0],
  '1': [0, 1, 1, 0, 0, 0, 0],
  '2': [1, 1, 0, 1, 1, 0, 1],
  '3': [1, 1, 1, 1, 0, 0, 1],
  '4': [0, 1, 1, 0, 0, 1, 1],
  '5': [1, 0, 1, 1, 0, 1, 1],
  '6': [1, 0, 1, 1, 1, 1, 1],
  '7': [1, 1, 1, 0, 0, 0, 0],
  '8': [1, 1, 1, 1, 1, 1, 1],
  '9': [1, 1, 1, 1, 0, 1, 1],
};

function drawHexSegH(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, t: number) {
  const c = t * 0.52;
  ctx.beginPath();
  ctx.moveTo(x + c, y);
  ctx.lineTo(x + w - c, y);
  ctx.lineTo(x + w, y + t / 2);
  ctx.lineTo(x + w - c, y + t);
  ctx.lineTo(x + c, y + t);
  ctx.lineTo(x, y + t / 2);
  ctx.closePath();
  ctx.fill();
}

function drawHexSegV(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, h: number) {
  const c = t * 0.52;
  ctx.beginPath();
  ctx.moveTo(x + t / 2, y);
  ctx.lineTo(x + t, y + c);
  ctx.lineTo(x + t, y + h - c);
  ctx.lineTo(x + t / 2, y + h);
  ctx.lineTo(x, y + h - c);
  ctx.lineTo(x, y + c);
  ctx.closePath();
  ctx.fill();
}

function drawSevenSegmentDigit(
  ctx: CanvasRenderingContext2D,
  ch: string,
  x: number,
  y: number,
  w: number,
  h: number,
  litColor: string,
  coreColor: string,
  glowColor: string,
  ghostColor: string,
  blur: number,
) {
  const t = Math.max(5, Math.round(w * 0.21));
  const gap = 1.6;
  const hw = w - t;
  const vh = (h - t) / 2;
  const mask = SEG_MAP[ch] ?? SEG_MAP['0'];

  const drawSeg = (idx: number) => {
    if (idx === 0) drawHexSegH(ctx, x + t / 2 + gap, y, hw - gap * 2, t);
    else if (idx === 1) drawHexSegV(ctx, x + w - t, y + t / 2 + gap, t, vh - gap * 2);
    else if (idx === 2) drawHexSegV(ctx, x + w - t, y + h / 2 + gap, t, vh - gap * 2);
    else if (idx === 3) drawHexSegH(ctx, x + t / 2 + gap, y + h - t, hw - gap * 2, t);
    else if (idx === 4) drawHexSegV(ctx, x, y + h / 2 + gap, t, vh - gap * 2);
    else if (idx === 5) drawHexSegV(ctx, x, y + t / 2 + gap, t, vh - gap * 2);
    else if (idx === 6) drawHexSegH(ctx, x + t / 2 + gap, y + (h - t) / 2, hw - gap * 2, t);
  };

  // Unlit ghost segments behind glass (makes it read as real hardware LED)
  ctx.save();
  ctx.shadowBlur = 0;
  ctx.fillStyle = ghostColor;
  for (let i = 0; i < 7; i++) drawSeg(i);

  // Outer glowing LED pass
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = blur;
  ctx.fillStyle = litColor;
  for (let i = 0; i < 7; i++) if (mask[i]) drawSeg(i);

  // Hot filament inner pass (slightly tighter via globalAlpha)
  ctx.shadowBlur = blur * 0.35;
  ctx.globalAlpha = 0.65;
  ctx.fillStyle = coreColor;
  for (let i = 0; i < 7; i++) if (mask[i]) drawSeg(i);
  ctx.restore();
}

function drawSevenSegmentColon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  h: number,
  r: number,
  litColor: string,
  coreColor: string,
  glowColor: string,
  blur: number,
  pulse: number,
) {
  ctx.save();
  ctx.globalAlpha = 0.72 + pulse * 0.28;
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = blur;
  ctx.fillStyle = litColor;
  for (const cy of [y + h * 0.33, y + h * 0.67]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = coreColor;
  ctx.globalAlpha = 0.7;
  for (const cy of [y + h * 0.33, y + h * 0.67]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.56, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Physical truss-mounted 7-segment LED countdown scoreboard modeled directly on IMG_2277.webp,
 * bolted into the venue overhead steel truss with Spider-Verse ink contours, individual dark
 * bezel cells, ghosted unlit LED segments, fiery coral-red glow, and acrylic glass sheen.
 */
function drawTrussLedScoreboard(
  ctx: CanvasRenderingContext2D,
  cx: number,
  displayText: string,
  isZero: boolean,
  smoothBass: number,
  smoothBeat: number,
  t: number,
) {
  const panelW = isZero ? 360 : 548;
  const panelH = 122;
  const px = cx - panelW / 2;
  const py = 62;
  const headerH = 26;

  // 1. Overhead steel truss clamps & vertical hanger struts (physically bolted to truss)
  ctx.save();
  for (const sx of [px + 68, px + panelW - 68]) {
    // Strut bar
    ctx.fillStyle = '#252b38';
    ctx.strokeStyle = '#07090e';
    ctx.lineWidth = 3;
    ctx.fillRect(sx - 9, 14, 18, py - 8);
    ctx.strokeRect(sx - 9, 14, 18, py - 8);
    // Highlight rib
    ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.fillRect(sx - 5, 14, 4, py - 8);
    // Truss clamp bracket
    ctx.fillStyle = '#191e28';
    ctx.fillRect(sx - 16, 26, 32, 16);
    ctx.strokeRect(sx - 16, 26, 32, 16);
    // Mounting plate bolted into housing top
    ctx.fillStyle = '#1e2431';
    ctx.fillRect(sx - 20, py - 8, 40, 12);
    ctx.strokeRect(sx - 20, py - 8, 40, 12);
    // Bolts
    ctx.fillStyle = '#64748b';
    for (const bx of [sx - 11, sx + 11]) {
      ctx.beginPath();
      ctx.arc(bx, py - 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Subtle ambient LED spill onto surrounding truss
  const spillColor = isZero ? '255, 184, 77' : '255, 59, 36';
  const spill = ctx.createRadialGradient(cx, py + panelH * 0.55, 40, cx, py + panelH * 0.55, panelW * 0.72);
  spill.addColorStop(0, `rgba(${spillColor}, ${(0.22 + smoothBass * 0.14).toFixed(3)})`);
  spill.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = spill;
  ctx.fillRect(px - 120, py - 50, panelW + 240, panelH + 130);

  // 2. Outer matte-black beveled hardware housing with Spider-Verse ink border
  ctx.shadowColor = 'rgba(0,0,0,0.68)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 10;
  const housingGrad = ctx.createLinearGradient(px, py, px, py + panelH);
  housingGrad.addColorStop(0, '#1c212c');
  housingGrad.addColorStop(0.18, '#0c0f16');
  housingGrad.addColorStop(1, '#080a0f');
  ctx.fillStyle = housingGrad;
  ctx.beginPath();
  ctx.roundRect(px, py, panelW, panelH, 8);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#040508';
  ctx.stroke();

  // Metallic inner bevel rim
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.2)';
  ctx.beginPath();
  ctx.roundRect(px + 2.5, py + 2.5, panelW - 5, panelH - 5, 6);
  ctx.stroke();

  // Engraved hardware header strip
  ctx.fillStyle = '#0a0d14';
  ctx.fillRect(px + 10, py + 6, panelW - 20, headerH - 4);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 10, py + 6, panelW - 20, headerH - 4);

  // Corner mounting rivets
  ctx.fillStyle = '#475569';
  for (const [rx, ry] of [
    [px + 12, py + 12],
    [px + panelW - 12, py + 12],
    [px + 12, py + panelH - 12],
    [px + panelW - 12, py + panelH - 12],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Engraved label inside header
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 11.5px "Inter", "Helvetica Neue", Arial, sans-serif';
  ctx.fillStyle = isZero ? '#ffd285' : 'rgba(226, 232, 240, 0.85)';
  ctx.fillText(isZero ? 'HAPPY NEW YEAR  •  1M1 STORIES LIVE' : 'NYE 2027  •  EST MIDNIGHT  •  NYC / TOR', cx, py + 6 + (headerH - 4) / 2 + 0.5);

  // 3. Individual recessed bezel cells (IMG_2277.webp multi-cell plastic mullions)
  const chars = displayText.split('');
  const innerX = px + 12;
  const innerY = py + headerH + 6;
  const innerW = panelW - 24;
  const innerH = panelH - headerH - 16;
  const gap = 5;
  const unitWeights = chars.map((ch) => (ch === ':' ? 0.5 : 1));
  const totalWeight = unitWeights.reduce((a, b) => a + b, 0);
  const availW = innerW - gap * (chars.length - 1);

  const litColor = isZero ? '#FFB84D' : '#FF4229';
  const coreColor = isZero ? '#FFF7E0' : '#FFC499';
  const glowColor = isZero ? '#DE8435' : '#FF2E1A';
  const ghostColor = isZero ? 'rgba(255, 184, 77, 0.08)' : 'rgba(255, 58, 36, 0.085)';
  const blur = 14 + smoothBass * 10 + smoothBeat * 8;
  const colonPulse = 0.5 + 0.5 * Math.cos(t * Math.PI * 2);

  let curX = innerX;
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const cw = (unitWeights[i] / totalWeight) * availW;
    // Recessed plastic cell frame
    ctx.fillStyle = '#07090d';
    ctx.fillRect(curX, innerY, cw, innerH);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.strokeRect(curX + 0.8, innerY + 0.8, cw - 1.6, innerH - 1.6);

    const padX = Math.max(6, cw * 0.16);
    const padY = 10;
    if (ch === ':') {
      drawSevenSegmentColon(ctx, curX + cw / 2, innerY + padY, innerH - padY * 2, 5.2, litColor, coreColor, glowColor, blur, colonPulse);
    } else {
      drawSevenSegmentDigit(
        ctx,
        ch,
        curX + padX,
        innerY + padY,
        cw - padX * 2,
        innerH - padY * 2,
        litColor,
        coreColor,
        glowColor,
        ghostColor,
        blur,
      );
    }
    curX += cw + gap;
  }

  // 4. Subtle diagonal acrylic glass reflection across the LED face
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(px + 10, innerY, panelW - 20, innerH, 3);
  ctx.clip();
  const glare = ctx.createLinearGradient(px + 40, innerY, px + 210, innerY + innerH);
  glare.addColorStop(0, 'rgba(255,255,255,0)');
  glare.addColorStop(0.45, 'rgba(255,255,255,0.065)');
  glare.addColorStop(0.55, 'rgba(255,255,255,0.02)');
  glare.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glare;
  ctx.fillRect(px + 10, innerY, panelW - 20, innerH);
  ctx.restore();

  ctx.restore();
}
