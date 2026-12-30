import { useEffect, useRef } from 'react';
import type { AudioLevels } from '../engine/AudioVoiceEngine';
import { optionScore, VENUE_IMAGE, type StageState, type VenueId } from '../engine/types';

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

interface Snowflake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  phase: number;
  alpha: number;
  windowOnly: boolean;
}

interface FireworkSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface FireworkBurst {
  x: number;
  y: number;
  age: number;
  maxAge: number;
  color: string;
  sparks: FireworkSpark[];
}

const CONFETTI_COLORS = ['#F5C469', '#DE8435', '#38BDF8', '#2563EB', '#FFFFFF', '#FF4D6D'];
const FIREWORK_COLORS = ['#F5C469', '#FFE7A8', '#DE8435', '#FFF7E0', '#38BDF8'];

const CITY_CHECKPOINTS: Array<{ label: string; offsetHours: number; isHome?: boolean }> = [
  { label: 'LAGOS +1', offsetHours: 1 },
  { label: 'PARIS +1', offsetHours: 1 },
  { label: 'LONDON 0', offsetHours: 0 },
  { label: 'RIO -3', offsetHours: -3 },
  { label: 'NYC/TOR -5', offsetHours: -5, isHome: true },
];

const NYE_2027_UTC_MS = Date.UTC(2027, 0, 1, 0, 0, 0);

const pad = (n: number) => String(Math.floor(n)).padStart(2, '0');

function formatBackdropClock(targetMs: number, nowMs: number): { main: string; isZero: boolean } {
  const sec = Math.max(0, Math.ceil((targetMs - nowMs) / 1000));
  if (sec <= 0) return { main: '2027', isZero: true };
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return { main: `${pad(h)}:${pad(m)}:${pad(s)}`, isZero: false };
}

function formatCityCheckpoint(
  offsetHours: number,
  nowMs: number,
  forceMidnight: boolean,
): { text: string; arrived: boolean } {
  const cityMidnightUtc = NYE_2027_UTC_MS - offsetHours * 3600_000;
  const remMs = cityMidnightUtc - nowMs;
  if (forceMidnight || remMs <= 0) {
    return { text: '2027 ✓', arrived: true };
  }
  const totalSec = Math.ceil(remMs / 1000);
  const totalMin = Math.floor(totalSec / 60);
  const hours = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  if (hours >= 100) {
    return { text: `T-${Math.min(99, Math.floor(hours / 24))}D ${pad(hours % 24)}`, arrived: false };
  }
  return { text: `T-${pad(hours)}:${pad(mins)}`, arrived: false };
}

function formatPhaseBadge(phase?: string, energy?: number | string): string {
  const raw = (phase || (typeof energy === 'string' ? energy : '') || 'WARM-UP').toLowerCase();
  if (raw.includes('warm')) return 'WARM-UP';
  if (raw.includes('lock') || raw.includes('build')) return 'LOCK-IN';
  if (raw.includes('peak') || raw.includes('midnight')) return 'PEAK NYE';
  if (raw.includes('after')) return 'AFTERHRS';
  return raw.toUpperCase().slice(0, 9);
}

function cleanFlapText(text: string, maxLen: number): string {
  const clean = text
    .toUpperCase()
    .replace(/[^A-Z0-9 .:/+\-✓]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return clean.length > maxLen ? clean.slice(0, maxLen) : clean;
}

/**
 * ConcertBackdropLayer
 * --------------------
 * Unified 2D Spider-Verse / Cartoon Stage Backdrop (NO human crowd):
 *   - `split_flap_terminal`: Art-Deco NYE 2027 transit atrium with live animated architectural
 *     Split-Flap Departure Boards (`DEPARTING 2026` + UTC city midnight checkpoints on left,
 *     `ARRIVING 2027` + live set phase & battle telemetry on right), comic-inked winter snowfall,
 *     overhead truss 7-segment LED countdown, and celebratory golden 2027 fireworks ONLY at 00:00
 *     (`midnightAt !== null`).
 *   - `concert_stage` / `midnight_rooftop`: Live 60fps glowing neon swirls, energy ribbons,
 *     radial speed-lines, overhead truss 7-segment LED countdown, and sweeping spotlight beams.
 */
export function ConcertBackdropLayer({ state, getLevels }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const live = useRef<{
    venue: VenueId;
    hype: boolean;
    swapping: boolean;
    targetMs: number;
    midnightAt: number | null;
    midnight: boolean;
    nowPlaying: StageState['nowPlaying'];
    battle: StageState['battle'];
    loopRunning: boolean;
    pausedAt: number | null;
    shoutoutAt: number;
  }>({
    venue: state.venue,
    hype: false,
    swapping: false,
    targetMs: state.countdown.targetMs,
    midnightAt: state.midnightAt,
    midnight: false,
    nowPlaying: state.nowPlaying,
    battle: state.battle,
    loopRunning: state.loopRunning,
    pausedAt: state.pausedAt,
    shoutoutAt: state.shoutout?.ts ?? 0,
  });

  live.current.venue = state.venue;
  live.current.hype = state.expression === 'hype' || !!state.shoutout;
  live.current.swapping = state.swapping;
  live.current.targetMs = state.countdown.targetMs;
  live.current.midnightAt = state.midnightAt;
  live.current.midnight = state.midnightAt !== null && Date.now() - state.midnightAt < 25000;
  live.current.nowPlaying = state.nowPlaying;
  live.current.battle = state.battle;
  live.current.loopRunning = state.loopRunning;
  live.current.pausedAt = state.pausedAt;
  live.current.shoutoutAt = state.shoutout?.ts ?? 0;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1920;
    const H = 1080;
    canvas.width = W;
    canvas.height = H;

    // Precompute radial speed lines for concert_stage / midnight_rooftop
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

    // Precompute gentle comic-inked winter snowflakes for split_flap_terminal
    const snowflakes: Snowflake[] = Array.from({ length: 84 }, (_, i) => {
      const windowOnly = i < 56;
      const leftWing = i % 2 === 0;
      const x = windowOnly
        ? leftWing
          ? 24 + Math.random() * 445
          : 1451 + Math.random() * 445
        : Math.random() * W;
      return {
        x,
        y: Math.random() * H,
        r: windowOnly ? 2.1 + Math.random() * 3.4 : 1.4 + Math.random() * 2.2,
        vy: windowOnly ? 24 + Math.random() * 34 : 16 + Math.random() * 24,
        vx: (Math.random() - 0.5) * 14,
        phase: Math.random() * Math.PI * 2,
        alpha: windowOnly ? 0.52 + Math.random() * 0.36 : 0.24 + Math.random() * 0.24,
        windowOnly,
      };
    });

    // Split-flap tile flip state (character change timestamps for realistic mechanical flap-clack)
    const flapPrev = new Map<string, string>();
    const flapChangedAt = new Map<string, number>();

    // Midnight-only golden 2027 fireworks (STRICTLY empty while midnightAt === null)
    const fireworks: FireworkBurst[] = [];
    let lastFireworkSpawn = 0;

    let raf = 0;
    let lastPerf = performance.now();
    let smoothBass = 0;
    let smoothMid = 0;
    let smoothBeat = 0;

    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      const dt = Math.min(0.05, (now - lastPerf) / 1000);
      lastPerf = now;
      const t = now / 1000;
      const wallNow = Date.now();
      const L = getLevels();
      smoothBass += (L.bass - smoothBass) * 0.22;
      smoothMid += (L.mid - smoothMid) * 0.2;
      smoothBeat += (L.beat - smoothBeat) * 0.3;

      const { venue, hype, swapping, targetMs, midnightAt, midnight, nowPlaying, battle, loopRunning, pausedAt, shoutoutAt } = live.current;
      const energy = hype || swapping || midnight ? 1 : 0;
      const cx = W / 2;

      ctx.clearRect(0, 0, W, H);

      if (venue === 'split_flap_terminal') {
        // 1. Subtle architectural spotlight warmth & cyan truss haze (beat-synced)
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const terminalBeams = [
          { ox: 468, oy: 162, color: '#F5B869', base: 0.26, amp: 0.055, speed: 0.48, phase: 0.0 },
          { ox: 642, oy: 168, color: '#38BDF8', base: 0.14, amp: 0.06, speed: 0.56, phase: 1.4 },
          { ox: 1278, oy: 168, color: '#38BDF8', base: -0.14, amp: 0.06, speed: 0.56, phase: 2.7 },
          { ox: 1452, oy: 162, color: '#F5B869', base: -0.26, amp: 0.055, speed: 0.48, phase: 4.1 },
        ];
        for (const b of terminalBeams) {
          const a = b.base + Math.sin(t * b.speed + b.phase) * (b.amp + energy * 0.04);
          const ex = b.ox + Math.sin(a) * 680;
          const ey = b.oy + Math.cos(a) * 680;
          const g = ctx.createLinearGradient(b.ox, b.oy, ex, ey);
          const alpha = 0.07 + smoothBass * 0.065 + energy * 0.045;
          g.addColorStop(0, hexRgba(b.color, alpha));
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(b.ox - 10, b.oy);
          ctx.lineTo(b.ox + 10, b.oy);
          ctx.lineTo(ex + 92, ey);
          ctx.lineTo(ex - 92, ey);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // 2. Celebratory golden 2027 fireworks bursts — STRICTLY ONLY when midnightAt !== null (00:00)
        if (midnightAt !== null) {
          if (now - lastFireworkSpawn > 680 && fireworks.length < 7) {
            lastFireworkSpawn = now;
            const zones = [
              { x: 185 + Math.random() * 210, y: 120 + Math.random() * 250 },
              { x: 1525 + Math.random() * 210, y: 120 + Math.random() * 250 },
              { x: 560 + Math.random() * 220, y: 105 + Math.random() * 140 },
              { x: 1140 + Math.random() * 220, y: 105 + Math.random() * 140 },
            ];
            const z = zones[Math.floor(Math.random() * zones.length)];
            const color = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
            const sparkCount = 30;
            const sparks: FireworkSpark[] = [];
            for (let i = 0; i < sparkCount; i++) {
              const ang = (i / sparkCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.16;
              const spd = 75 + Math.random() * 185;
              sparks.push({
                x: z.x,
                y: z.y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                life: 0,
                maxLife: 1.05 + Math.random() * 0.65,
                color: i % 3 === 0 ? '#FFF7E0' : color,
                size: 2.4 + Math.random() * 2.6,
              });
            }
            fireworks.push({ x: z.x, y: z.y, age: 0, maxAge: 1.85, color, sparks });
          }

          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (let i = fireworks.length - 1; i >= 0; i--) {
            const fw = fireworks[i];
            fw.age += dt;
            if (fw.age >= fw.maxAge) {
              fireworks.splice(i, 1);
              continue;
            }
            // Comic starburst flash ring right after detonation
            if (fw.age < 0.42) {
              const p = fw.age / 0.42;
              ctx.beginPath();
              ctx.arc(fw.x, fw.y, 16 + p * 82, 0, Math.PI * 2);
              ctx.strokeStyle = hexRgba(fw.color, (1 - p) * 0.65);
              ctx.lineWidth = 4 * (1 - p);
              ctx.stroke();
            }
            for (const sp of fw.sparks) {
              sp.life += dt;
              if (sp.life >= sp.maxLife) continue;
              const prevX = sp.x;
              const prevY = sp.y;
              sp.vx *= 0.965;
              sp.vy = sp.vy * 0.965 + 78 * dt;
              sp.x += sp.vx * dt;
              sp.y += sp.vy * dt;
              const fade = 1 - sp.life / sp.maxLife;
              ctx.strokeStyle = hexRgba(sp.color, fade * 0.92);
              ctx.lineWidth = sp.size * fade;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(prevX, prevY);
              ctx.lineTo(sp.x, sp.y);
              ctx.stroke();
            }
          }
          ctx.restore();
        } else if (fireworks.length > 0) {
          fireworks.length = 0;
        }

        // 3. Gentle comic-inked winter snowfall drifting softly in the background
        ctx.save();
        for (const sf of snowflakes) {
          sf.y += sf.vy * dt;
          sf.x += (sf.vx + Math.sin(t * 0.85 + sf.phase) * 16) * dt;
          if (sf.y > H + 12) {
            sf.y = -12;
            if (sf.windowOnly) {
              sf.x = sf.x < W / 2 ? 24 + Math.random() * 445 : 1451 + Math.random() * 445;
            } else {
              sf.x = Math.random() * W;
            }
          }
          // Comic ink outline + soft frosty fill
          ctx.globalAlpha = sf.alpha;
          ctx.beginPath();
          ctx.arc(sf.x, sf.y, sf.r, 0, Math.PI * 2);
          ctx.fillStyle = '#EAF6FF';
          ctx.fill();
          ctx.lineWidth = 1.1;
          ctx.strokeStyle = 'rgba(10, 18, 34, 0.55)';
          ctx.stroke();
        }
        ctx.restore();

        // 4. Symmetrical Architectural Split-Flap Departure Boards flanking Kitsune DJ cleanly
        //    Left board: x=502..806 (right of hud-tl x<=492, left of Kitsune head x>=812)
        //    Right board: x=1114..1418 (right of Kitsune head x<=1120)
        //    Vertical: y=214..496 (below truss LED bottom y=184, above Kitsune shoulders)
        const leftRows: SplitFlapRowSpec[] = CITY_CHECKPOINTS.map((city) => {
          const cp = formatCityCheckpoint(city.offsetHours, wallNow, Boolean(city.isHome && midnightAt !== null));
          return {
            left: city.label,
            right: cp.text,
            rightTone: cp.arrived ? 'arrived' : 'amber',
          };
        });

        const phaseLabel = formatPhaseBadge(nowPlaying?.track.phase, nowPlaying?.track.energy);
        const bpmStr = nowPlaying?.track.bpm ? `${Math.round(nowPlaying.track.bpm)} BPM` : 'LIVE BPM';
        const keyStr = nowPlaying?.track.camelotKey ? nowPlaying.track.camelotKey.toUpperCase() : 'NYE 27';
        const trackTitle = cleanFlapText(nowPlaying?.track.title ?? 'WARMING DECKS', 13);

        let battleRight = 'STANDBY';
        let battleTone: FlapTone = 'ivory';
        if (midnightAt !== null) {
          battleRight = '2027 LIVE';
          battleTone = 'arrived';
        } else if (swapping) {
          battleRight = 'VINYL SWAP';
          battleTone = 'cyan';
        } else if (shoutoutAt > 0 && wallNow - shoutoutAt < 4800) {
          battleRight = '5X POWER!';
          battleTone = 'arrived';
        } else if (battle) {
          const refNow = loopRunning ? wallNow : (pausedAt ?? wallNow);
          const leftSec = Math.max(0, Math.ceil((battle.endsAt - refNow) / 1000));
          const [A, B] = battle.options;
          const sa = optionScore(A);
          const sb = optionScore(B);
          const lead = sa === sb ? 'TIE' : sa > sb ? 'A+' : 'B+';
          battleRight = loopRunning ? `${lead} ${pad(Math.floor(leftSec / 60))}:${pad(leftSec % 60)}` : 'PAUSED';
          battleTone = sa !== sb ? 'amber' : 'cyan';
        }

        const rightRows: SplitFlapRowSpec[] = [
          { left: 'PHASE', right: phaseLabel, rightTone: 'amber' },
          { left: 'TEMPO', right: `${bpmStr} ${keyStr}`.slice(0, 12), rightTone: 'cyan' },
          { left: 'ON DECK', right: trackTitle, rightTone: 'ivory' },
          { left: 'BATTLE', right: battleRight, rightTone: battleTone },
          {
            left: 'STATUS',
            right: midnightAt !== null ? 'ARRIVED ✓' : 'ON TIME',
            rightTone: midnightAt !== null ? 'arrived' : 'amber',
          },
        ];

        drawSplitFlapBoard(ctx, {
          boardId: 'left',
          x: 498,
          y: 192,
          w: 276,
          h: 210,
          headerLeft: 'DEPARTING 2026',
          headerRight: 'DEC 31',
          rows: leftRows,
          nowMs: now,
          smoothBass,
          flapPrev,
          flapChangedAt,
        });

        drawSplitFlapBoard(ctx, {
          boardId: 'right',
          x: 1196,
          y: 192,
          w: 276,
          h: 210,
          headerLeft: 'ARRIVING 2027',
          headerRight: '1M1 LIVE',
          rows: rightRows,
          nowMs: now,
          smoothBass,
          flapPrev,
          flapChangedAt,
        });

        // 5. Physical truss-mounted 7-segment LED countdown (top center, above both boards)
        const clock = formatBackdropClock(targetMs, wallNow);
        drawTrussLedScoreboard(ctx, cx, clock.main, clock.isZero, smoothBass, smoothBeat, t);
        return;
      }

      // ───────── Legacy venues: concert_stage & midnight_rooftop ─────────
      const isRooftop = venue === 'midnight_rooftop';
      const sx = isRooftop ? 300 : 356;
      const sy = isRooftop ? 112 : 122;
      const sw = isRooftop ? 1320 : 1208;
      const sh = isRooftop ? 560 : 690;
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

      // 2. Animated glowing orbital swirls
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

      // 5. Physical truss-mounted 7-segment LED countdown
      const clock = formatBackdropClock(targetMs, wallNow);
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

type FlapTone = 'ivory' | 'amber' | 'arrived' | 'cyan';

interface SplitFlapRowSpec {
  left: string;
  right: string;
  rightTone: FlapTone;
}

interface SplitFlapBoardOptions {
  boardId: string;
  x: number;
  y: number;
  w: number;
  h: number;
  headerLeft: string;
  headerRight: string;
  rows: SplitFlapRowSpec[];
  nowMs: number;
  smoothBass: number;
  flapPrev: Map<string, string>;
  flapChangedAt: Map<string, number>;
}

const FLAP_TONE_COLOR: Record<FlapTone, { text: string; bgTop: string; bgBot: string; border: string }> = {
  ivory: { text: '#F8F4EC', bgTop: '#161B26', bgBot: '#0E121B', border: 'rgba(203, 213, 225, 0.16)' },
  amber: { text: '#F7C971', bgTop: '#1E1A14', bgBot: '#14110D', border: 'rgba(245, 196, 105, 0.28)' },
  arrived: { text: '#5EEAD4', bgTop: '#10221F', bgBot: '#0A1715', border: 'rgba(94, 234, 212, 0.36)' },
  cyan: { text: '#7DD3FC', bgTop: '#111E2D', bgBot: '#0B1420', border: 'rgba(56, 189, 248, 0.3)' },
};

/**
 * Architectural Spider-Verse Split-Flap Departure Board mounted into the terminal atrium:
 * - Twin matte-black truss hanger rods with bolted brass brackets
 * - Hand-inked brushed-brass housing bezel with corner rivets
 * - Mechanical split-flap rows with recessed tile slots, center hinge seam, and smooth flip clack
 */
function drawSplitFlapBoard(ctx: CanvasRenderingContext2D, opts: SplitFlapBoardOptions) {
  const { boardId, x, y, w, h, headerLeft, headerRight, rows, nowMs, smoothBass, flapPrev, flapChangedAt } = opts;
  const headerH = 28;

  ctx.save();

  // 1. Matte-black steel suspension rods anchored up to the overhead truss
  for (const sx of [x + 34, x + w - 34]) {
    ctx.fillStyle = '#1D222E';
    ctx.strokeStyle = '#05070B';
    ctx.lineWidth = 2.6;
    ctx.fillRect(sx - 5, 118, 10, y - 114);
    ctx.strokeRect(sx - 5, 118, 10, y - 114);
    ctx.fillStyle = 'rgba(226, 232, 240, 0.22)';
    ctx.fillRect(sx - 2, 118, 2.5, y - 114);
    // Brass mounting shoe bolted onto top bezel
    ctx.fillStyle = '#9E7432';
    ctx.fillRect(sx - 12, y - 6, 24, 9);
    ctx.strokeRect(sx - 12, y - 6, 24, 9);
  }

  // Subtle warm brass backlight glow behind board
  const glow = ctx.createRadialGradient(x + w / 2, y + h / 2, 24, x + w / 2, y + h / 2, w * 0.72);
  glow.addColorStop(0, `rgba(245, 184, 105, ${(0.11 + smoothBass * 0.08).toFixed(3)})`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 36, y - 24, w + 72, h + 48);

  // 2. Outer brushed-brass & obsidian architectural frame (hand-inked Spider-Verse contours)
  ctx.shadowColor = 'rgba(0, 0, 0, 0.68)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;
  const frameGrad = ctx.createLinearGradient(x, y, x, y + h);
  frameGrad.addColorStop(0, '#B98C44');
  frameGrad.addColorStop(0.14, '#7E5A24');
  frameGrad.addColorStop(0.86, '#5A3E17');
  frameGrad.addColorStop(1, '#3B280F');
  ctx.fillStyle = frameGrad;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  ctx.lineWidth = 3.2;
  ctx.strokeStyle = '#05070B';
  ctx.stroke();

  // Recessed matte-obsidian interior bay
  const inset = 5;
  ctx.fillStyle = '#0B0E15';
  ctx.beginPath();
  ctx.roundRect(x + inset, y + inset, w - inset * 2, h - inset * 2, 5);
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#05070B';
  ctx.stroke();

  // 3. Engraved header strip (DEPARTING 2026 · DEC 31 / ARRIVING 2027 · 1M1 LIVE)
  const hx = x + inset + 4;
  const hy = y + inset + 4;
  const hw = w - (inset + 4) * 2;
  const headGrad = ctx.createLinearGradient(hx, hy, hx, hy + headerH - 3);
  headGrad.addColorStop(0, '#1B202C');
  headGrad.addColorStop(1, '#10141E');
  ctx.fillStyle = headGrad;
  ctx.fillRect(hx, hy, hw, headerH - 3);
  ctx.strokeStyle = 'rgba(245, 196, 105, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(hx, hy, hw, headerH - 3);

  ctx.textBaseline = 'middle';
  ctx.font = '800 12.5px "Barlow Condensed", "Inter", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#F7C971';
  ctx.fillText(headerLeft, hx + 8, hy + (headerH - 3) / 2 + 0.5);

  // Right-side pill tag in header
  ctx.font = '800 11px "Barlow Condensed", "Inter", Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#E2E8F0';
  ctx.fillText(headerRight, hx + hw - 8, hy + (headerH - 3) / 2 + 0.5);

  // Brass corner rivets
  ctx.fillStyle = '#E6C27A';
  for (const [rx, ry] of [
    [x + 10, y + 10],
    [x + w - 10, y + 10],
    [x + 10, y + h - 10],
    [x + w - 10, y + h - 10],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Mechanical Split-Flap Rows
  const bodyY = hy + headerH + 2;
  const bodyH = y + h - inset - 5 - bodyY;
  const rowGap = 4;
  const rowH = (bodyH - rowGap * (rows.length - 1)) / rows.length;

  rows.forEach((row, rIdx) => {
    const ry = bodyY + rIdx * (rowH + rowGap);
    const rowKey = `${boardId}:${rIdx}`;
    const sig = `${row.left}|${row.right}`;
    const prev = flapPrev.get(rowKey);
    if (prev !== undefined && prev !== sig) {
      flapChangedAt.set(rowKey, nowMs);
    }
    flapPrev.set(rowKey, sig);

    const changedAt = flapChangedAt.get(rowKey) ?? -9999;
    const flipElapsed = nowMs - changedAt;
    const flipT = flipElapsed >= 0 && flipElapsed < 220 ? flipElapsed / 220 : 1;

    // Row backing groove
    ctx.fillStyle = '#07090F';
    ctx.fillRect(hx, ry, hw, rowH);

    const leftBoxW = Math.round(hw * 0.47);
    const gapX = 5;
    const rightBoxX = hx + leftBoxW + gapX;
    const rightBoxW = hw - leftBoxW - gapX;

    // Left flap cartridge (city name or telemetry label)
    drawFlapCartridge(ctx, hx, ry, leftBoxW, rowH, row.left, 'ivory', 1, 'left');

    // Right flap cartridge (status value — animates mechanical flap flip on update)
    drawFlapCartridge(ctx, rightBoxX, ry, rightBoxW, rowH, row.right, row.rightTone, flipT, 'right');
  });

  // Subtle diagonal glass highlight over the entire board
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + inset, y + inset, w - inset * 2, h - inset * 2, 5);
  ctx.clip();
  const sheen = ctx.createLinearGradient(x, y, x + w * 0.68, y + h * 0.55);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.06)');
  sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.015)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(x + inset, y + inset, w - inset * 2, h - inset * 2);
  ctx.restore();

  ctx.restore();
}

function drawFlapCartridge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  text: string,
  tone: FlapTone,
  flipT: number,
  align: 'left' | 'right',
) {
  const palette = FLAP_TONE_COLOR[tone];
  const midY = y + h / 2;

  ctx.save();
  // Top half of split-flap tile
  ctx.fillStyle = palette.bgTop;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h / 2 - 0.5, [3, 3, 0, 0]);
  ctx.fill();

  // Bottom half of split-flap tile
  ctx.fillStyle = palette.bgBot;
  ctx.beginPath();
  ctx.roundRect(x, midY + 0.5, w, h / 2 - 0.5, [0, 0, 3, 3]);
  ctx.fill();

  // Crisp tile border
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

  // Subtle vertical flap cell dividers so it reads as mechanical Solari tiles
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.lineWidth = 1;
  const cells = align === 'left' ? 7 : 8;
  const cellW = w / cells;
  for (let i = 1; i < cells; i++) {
    const cx = Math.round(x + i * cellW) + 0.5;
    ctx.beginPath();
    ctx.moveTo(cx, y + 2);
    ctx.lineTo(cx, y + h - 2);
    ctx.stroke();
  }

  // Glyph with mechanical vertical squash during active flap flip
  const scaleY = flipT < 1 ? Math.max(0.18, Math.abs(Math.cos(flipT * Math.PI))) : 1;
  ctx.save();
  ctx.translate(x + w / 2, midY);
  ctx.scale(1, scaleY);
  ctx.font = '800 14px "Barlow Condensed", "Inter", monospace';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = palette.text;
  if (tone === 'arrived' || tone === 'amber') {
    ctx.shadowColor = hexRgba(palette.text, 0.38);
    ctx.shadowBlur = 5;
  }
  if (align === 'left') {
    ctx.textAlign = 'left';
    ctx.fillText(text, -w / 2 + 7, 0.5, w - 14);
  } else {
    ctx.textAlign = 'right';
    ctx.fillText(text, w / 2 - 7, 0.5, w - 14);
  }
  ctx.restore();

  // Signature center mechanical split-flap hinge line + tiny side pins
  ctx.fillStyle = 'rgba(4, 6, 10, 0.85)';
  ctx.fillRect(x, midY - 0.7, w, 1.5);
  ctx.fillStyle = 'rgba(203, 213, 225, 0.32)';
  ctx.fillRect(x + 1, midY - 1.8, 2.2, 3.6);
  ctx.fillRect(x + w - 3.2, midY - 1.8, 2.2, 3.6);

  // Brief glint flash on the hinge when flipping
  if (flipT < 1) {
    ctx.fillStyle = `rgba(255, 244, 214, ${(Math.sin(flipT * Math.PI) * 0.35).toFixed(3)})`;
    ctx.fillRect(x, y, w, h);
  }

  ctx.restore();
}

/**
 * ConcertForegroundLayer
 * ----------------------
 * Zero human crowd! Renders clean festive metallic confetti that intensifies on
 * 5x Power Votes, Vinyl Swaps, Venue Shatters, and Midnight (kept subtle & winter-clean
 * pre-midnight on `split_flap_terminal`).
 */
export function ConcertForegroundLayer({ state, getLevels }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const burstRef = useRef(0);
  const live = useRef<{ hot: boolean; midnight: boolean; venue: VenueId }>({
    hot: false,
    midnight: false,
    venue: state.venue,
  });

  useEffect(() => {
    const midnight = state.midnightAt !== null && Date.now() - state.midnightAt < 25000;
    const hot = state.expression === 'hype' || state.swapping || !!state.shoutout || !!state.sceneTransition || midnight;
    live.current = { hot, midnight, venue: state.venue };
    if (hot) {
      burstRef.current = Math.max(burstRef.current, midnight ? 1.4 : 0.9);
    }
  }, [state.expression, state.swapping, state.shoutout, state.sceneTransition, state.midnightAt, state.venue]);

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
    for (let i = 0; i < 16; i++) {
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

      const isTerminal = live.current.venue === 'split_flap_terminal';
      const baseCount = isTerminal ? 8 : 26;
      const target = live.current.midnight ? 118 : burstRef.current > 0.15 ? 84 : baseCount;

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
          alpha: 0.58 + Math.random() * 0.32,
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
        ctx.globalAlpha = isTerminal && !live.current.midnight && burstRef.current <= 0.15 ? c.alpha * 0.55 : c.alpha;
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
