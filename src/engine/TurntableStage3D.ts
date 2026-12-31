import * as THREE from 'three';
import { animate, stagger } from 'animejs';
import type { CameraPreset, Track, TrackSource } from './types';
import type { AudioLevels } from './AudioVoiceEngine';
import type { TurntableControlEvent } from './spiderversePack';
import { ConcertStageSet3D, STAGE_DECK_Y } from './ConcertStageSet3D';

/**
 * TurntableStage3D
 * ----------------
 * Real-time 16:9 WebGL DJ booth: matte-obsidian 1M1 booth, precision turntable, beat-reactive
 * LED EQ columns, camera presets and a midnight burst. The canvas is transparent so the 2.5D
 * VTuber layer (DOM) can sit "behind" the decks; `vtuberRect` exposes the perspective-correct
 * screen rectangle of the VTuber plane so the DOM layer follows every camera move.
 *
 * Vinyl swap choreography (no dissolves, quintic ease-in-out, physical motion only):
 *   1. tonearm lifts & swings clear; platter ring, dust-cover frame and counterweight deconstruct
 *      upward / outward (Anime.js stagger)
 *   2. old vinyl lifts off the spindle and glides out
 *   3. new vinyl arrives as a glowing #DE8435 blueprint wireframe, drops onto the spindle and a
 *      scan-line solidifies it into glossy PBR vinyl (clipping-plane sweep, not an opacity fade)
 *   4. parts lock back into place, tonearm drops into the groove, platter resumes 33 1/3 RPM
 */

const AMBER = 0xde8435;
const BLUE = 0x2563eb;
const OBSIDIAN_TOP = '#1e2026';
const OBSIDIAN_BOTTOM = '#111215';

// layout (world units, table top is y = 0; human-scaled to match IMG_2278 / IMG_2280 DJ video framing)
const DECK_SCALE = 0.56;
const DECK_X = 1.05;
const CONSOLE_Z = 0.25;
const BOOTH_W = 5.1;
const BOOTH_D = 1.45;
const PLINTH_W = 2.5;
const PLINTH_D = 1.95;
const PLINTH_H = 0.26;
const PLATTER_R = 0.84;
const PLATTER_TOP = 0.38;
const VINYL_R = 0.8;
const LABEL_R = 0.28;
const ARM_PIVOT = new THREE.Vector2(1.02, -0.68); // x, z in deck space
const ARM_LEN = 1.35;
const ARM_REST_YAW = -0.1;
const SPIN_RAD_PER_SEC = (33.333 / 60) * Math.PI * 2;

// the VTuber plane lives directly behind the mixer at human waist-up scale
const VT_Z = -0.85;
const VT_BOTTOM = -0.28;
const VT_HEIGHT = 2.75;

interface CamState {
  px: number;
  py: number;
  pz: number;
  tx: number;
  ty: number;
  tz: number;
  fov: number;
}

// 50mm portrait/cinema virtual camera presets (low chest/eye-level, minimal facial distortion)
const CAMERA_PRESETS: Record<CameraPreset, CamState> = {
  booth_wide: { px: 0, py: 1.54, pz: 10.0, tx: 0, ty: 0.96, tz: -0.45, fov: 30 },
  turntable_macro: { px: -0.95, py: 1.55, pz: 2.65, tx: -1.05, ty: 0.24, tz: 0.25, fov: 28 },
  host_closeup: { px: 0, py: 1.38, pz: 4.9, tx: 0, ty: 1.05, tz: -0.65, fov: 27 },
};

export interface SwapHooks {
  /** fired when the old vinyl has been lifted clear (a good moment to fade the old track). */
  onOldLifted?: () => void;
  /** fired when the stylus is about to land in the groove: start the new track now. */
  onNeedleDrop?: () => void;
}

export interface StageOptions {
  getLevels: () => AudioLevels;
  /** Called with the estimated track progress 0..1 for tonearm drift; optional. */
  getProgress?: () => number;
}

export interface VTuberRect {
  /** horizontal center, 0..1 from the left of the stage */
  cx: number;
  /** bottom edge, 0..1 from the bottom of the stage */
  bottom: number;
  /** height, 0..1 of the stage height */
  height: number;
}

// ───────────────────────────── helpers ─────────────────────────────

function tween(targets: object | object[], props: Record<string, unknown>, o: { duration?: number; ease?: string; delay?: unknown } = {}): Promise<void> {
  return new Promise<void>((resolve) => {
    animate(targets as never, {
      ...props,
      duration: o.duration ?? 800,
      ease: o.ease ?? 'inOutQuint',
      delay: (o.delay ?? 0) as never,
      onComplete: () => resolve(),
    } as never);
  });
}

function wait(ms: number) {
  return new Promise<void>((r) => window.setTimeout(r, ms));
}

function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, srgb = true): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function roundedBoxGeometry(w: number, h: number, d: number, r: number, bevel = 0.012): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -d / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + d - r);
  s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d);
  s.quadraticCurveTo(x, y + d, x, y + d - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: h - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 8,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, bevel, 0);
  return g;
}

function addEdges(mesh: THREE.Mesh, color: number, opacity: number, threshold = 35) {
  const e = new THREE.LineSegments(
    new THREE.EdgesGeometry(mesh.geometry, threshold),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }),
  );
  mesh.add(e);
  return e;
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function drawLabel(ctx: CanvasRenderingContext2D, size: number, track: Track | null, source: TrackSource | 'static') {
  const c = size / 2;
  const winner = source === '1m1_5x_winner';
  const bg = winner ? '#DE8435' : source === 'static' ? '#10131c' : '#18233f';
  const fg = winner ? '#17110a' : '#f2f5ff';
  const sub = winner ? 'rgba(23,17,10,0.72)' : 'rgba(242,245,255,0.7)';
  const accent = winner ? '#17110a' : '#2563EB';
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.beginPath();
  ctx.arc(c, c, c - 2, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);
  // subtle radial sheen + rings
  const g = ctx.createRadialGradient(c, c * 0.8, 20, c, c, c);
  g.addColorStop(0, 'rgba(255,255,255,0.16)');
  g.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = sub;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(c, c, c * 0.93, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(c, c, c * 0.62, 0, Math.PI * 2);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const font = (px: number, wt = 700) => `${wt} ${px}px "Inter","Helvetica Neue",Arial,sans-serif`;
  const setLS = (v: string) => {
    (ctx as unknown as { letterSpacing: string }).letterSpacing = v;
  };

  // source tag (upright, high near upper outer rim clear of spindle projection)
  ctx.fillStyle = fg;
  ctx.font = font(size * 0.044, 800);
  setLS(`${size * 0.005}px`);
  const tag = source === '1m1_5x_winner' ? '1M1 5X WINNER' : source === 'static' ? '1M1 × TEAM BLUE' : 'PLAYLIST AUTO';
  ctx.fillText(tag, c, size * 0.14);
  setLS('0px');
  // accent bar
  ctx.fillStyle = accent;
  ctx.fillRect(c - size * 0.07, size * 0.18, size * 0.14, size * 0.008);

  if (track) {
    // Keep track title, artist & BPM strictly in the unobstructed front half (y > 0.58)
    // because the vertical chrome spindle leans UP (into y < 0.5) from front-angled cameras.
    ctx.fillStyle = fg;
    let px = size * 0.092;
    let lines: string[] = [];
    for (; px > size * 0.044; px -= 3) {
      ctx.font = font(px, 800);
      lines = wrapText(ctx, track.title.toUpperCase(), size * 0.62);
      if (lines.length <= 2 && lines.every((l) => ctx.measureText(l).width <= size * 0.64)) break;
    }
    const lh = px * 1.06;
    const shown = lines.slice(0, 2);
    const total = shown.length * lh;
    let y = size * 0.66 - total / 2 + lh / 2;
    for (const l of shown) {
      ctx.fillText(l, c, y);
      y += lh;
    }
    ctx.fillStyle = sub;
    ctx.font = font(size * 0.046, 600);
    ctx.fillText(track.artist.length > 26 ? `${track.artist.slice(0, 25)}…` : track.artist, c, size * 0.79);
    ctx.font = font(size * 0.036, 700);
    setLS(`${size * 0.004}px`);
    const meta = [track.bpm ? `${Math.round(track.bpm)} BPM` : '', track.genre ?? ''].filter(Boolean).join('  •  ');
    ctx.fillText(meta.toUpperCase(), c, size * 0.86);
    setLS('0px');
  } else {
    ctx.fillStyle = fg;
    ctx.font = font(size * 0.145, 900);
    ctx.fillText('1M1', c, size * 0.68);
    ctx.fillStyle = sub;
    ctx.font = font(size * 0.046, 600);
    ctx.fillText('DEZOCK LIVE', c, size * 0.815);
  }
  // spindle hole
  ctx.fillStyle = '#08080a';
  ctx.beginPath();
  ctx.arc(c, c, size * 0.022, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

// ───────────────────────────── shared textures ─────────────────────────────

interface SharedTextures {
  grooveColor: THREE.CanvasTexture;
  grooveRough: THREE.CanvasTexture;
  brushed: THREE.CanvasTexture;
  sheen: THREE.CanvasTexture;
  gradient: THREE.CanvasTexture;
  softBlob: THREE.CanvasTexture;
  beam: THREE.CanvasTexture;
  scan: THREE.CanvasTexture;
  dot: THREE.CanvasTexture;
}

function makeTextures(): SharedTextures {
  const S = 1024;
  const grooveColor = canvasTexture(S, S, (ctx) => {
    ctx.fillStyle = '#0c0c10';
    ctx.fillRect(0, 0, S, S);
    const c = S / 2;
    const rIn = (LABEL_R / VINYL_R) * c;
    for (let r = rIn + 6; r < c - 6; r += 1.7) {
      const gap = [0.36, 0.55, 0.7, 0.82].some((f) => Math.abs(r / c - f) < 0.006);
      ctx.strokeStyle = gap ? 'rgba(0,0,0,0.9)' : `rgba(255,255,255,${0.025 + Math.random() * 0.05})`;
      ctx.lineWidth = gap ? 3 : 0.8;
      ctx.beginPath();
      ctx.arc(c, c, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(c, c, c - 3, 0, Math.PI * 2);
    ctx.stroke();
  });
  const grooveRough = canvasTexture(
    S,
    S,
    (ctx) => {
      ctx.fillStyle = 'rgb(70,70,70)';
      ctx.fillRect(0, 0, S, S);
      const c = S / 2;
      for (let r = 100; r < c - 6; r += 2.2) {
        const v = 40 + Math.random() * 90;
        ctx.strokeStyle = `rgb(${v},${v},${v})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(c, c, r, 0, Math.PI * 2);
        ctx.stroke();
      }
    },
    false,
  );
  const brushed = canvasTexture(512, 512, (ctx) => {
    ctx.fillStyle = '#a4a9b2';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 420; i++) {
      const r = Math.random() * 256;
      ctx.strokeStyle = Math.random() > 0.5 ? `rgba(255,255,255,${Math.random() * 0.14})` : `rgba(0,0,0,${Math.random() * 0.16})`;
      ctx.lineWidth = 0.4 + Math.random() * 1.2;
      ctx.beginPath();
      ctx.arc(256, 256, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    // inner ring accents
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(256, 256, 236, 0, Math.PI * 2);
    ctx.stroke();
  });
  const sheen = canvasTexture(512, 512, (ctx) => {
    ctx.clearRect(0, 0, 512, 512);
    const fans = [
      { a: 38, w: 11, k: 1 },
      { a: 218, w: 11, k: 1 },
      { a: 128, w: 7, k: 0.45 },
      { a: 308, w: 7, k: 0.45 },
    ];
    for (let deg = 0; deg < 360; deg += 0.75) {
      let a = 0;
      for (const f of fans) {
        let d = Math.abs(deg - f.a);
        d = Math.min(d, 360 - d);
        a += f.k * Math.exp(-(d * d) / (2 * f.w * f.w));
      }
      if (a < 0.01) continue;
      ctx.fillStyle = `rgba(255,255,255,${Math.min(0.55, a * 0.55)})`;
      ctx.beginPath();
      ctx.moveTo(256, 256);
      ctx.arc(256, 256, 254, (deg * Math.PI) / 180, ((deg + 0.8) * Math.PI) / 180);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(256, 256, (LABEL_R / VINYL_R) * 256, 0, Math.PI * 2);
    ctx.fill();
  });
  const gradient = canvasTexture(8, 256, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, OBSIDIAN_TOP);
    g.addColorStop(1, OBSIDIAN_BOTTOM);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 8, 256);
  });
  const softBlob = canvasTexture(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    g.addColorStop(0, 'rgba(0,0,0,0.65)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
  const beam = canvasTexture(8, 128, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, 'rgba(255,255,255,0.9)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 8, 128);
  });
  const scan = canvasTexture(64, 64, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 64, 0);
    g.addColorStop(0, 'rgba(222,132,53,0)');
    g.addColorStop(0.5, 'rgba(255,214,160,1)');
    g.addColorStop(1, 'rgba(222,132,53,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  });
  const dot = canvasTexture(64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.6)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  });
  return { grooveColor, grooveRough, brushed, sheen, gradient, softBlob, beam, scan, dot };
}

// ───────────────────────────── Vinyl ─────────────────────────────

interface Pose {
  x: number;
  y: number;
  z: number;
  rx: number;
  rz: number;
}

class Vinyl {
  readonly group = new THREE.Group();
  readonly spin = new THREE.Group();
  readonly pose: Pose = { x: 0, y: 0, z: 0, rx: 0, rz: 0 };
  /** 0..1 emissive flash used while solidifying */
  readonly fx = { glow: 0 };
  readonly planeSolid = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1e4);
  readonly planeWire = new THREE.Plane(new THREE.Vector3(1, 0, 0), -1e4);
  private readonly labelHolder = new THREE.Group();
  private readonly sheenHolder = new THREE.Group();
  private readonly labelCanvas = document.createElement('canvas');
  private readonly labelTex: THREE.CanvasTexture;
  private readonly bodyMat: THREE.MeshPhysicalMaterial;
  private readonly labelMat: THREE.MeshStandardMaterial;
  private readonly sheenMat: THREE.MeshBasicMaterial;
  private readonly wireMats: Array<THREE.Material> = [];

  constructor(tex: SharedTextures) {
    this.labelCanvas.width = this.labelCanvas.height = 1024;
    this.labelTex = new THREE.CanvasTexture(this.labelCanvas);
    this.labelTex.colorSpace = THREE.SRGBColorSpace;
    this.labelTex.anisotropy = 8;
    drawLabel(this.labelCanvas.getContext('2d')!, 1024, null, 'static');

    this.bodyMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: tex.grooveColor,
      roughnessMap: tex.grooveRough,
      roughness: 1,
      metalness: 0.2,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      emissive: new THREE.Color(AMBER),
      emissiveIntensity: 0,
      clippingPlanes: [this.planeSolid],
    });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(VINYL_R, VINYL_R, 0.012, 96, 1), this.bodyMat);
    body.position.y = 0.006;
    this.spin.add(body);

    this.labelMat = new THREE.MeshStandardMaterial({
      map: this.labelTex,
      emissiveMap: this.labelTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.32,
      roughness: 0.55,
      metalness: 0,
      clippingPlanes: [this.planeSolid],
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const label = new THREE.Mesh(new THREE.CircleGeometry(LABEL_R, 64), this.labelMat);
    label.rotation.x = -Math.PI / 2;
    this.labelHolder.position.y = 0.0126;
    this.labelHolder.add(label);
    this.spin.add(this.labelHolder);

    this.sheenMat = new THREE.MeshBasicMaterial({
      map: tex.sheen,
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      clippingPlanes: [this.planeSolid],
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const sheen = new THREE.Mesh(new THREE.CircleGeometry(VINYL_R * 0.995, 64), this.sheenMat);
    sheen.rotation.x = -Math.PI / 2;
    this.sheenHolder.position.y = 0.0124;
    this.sheenHolder.add(sheen);
    this.spin.add(this.sheenHolder);

    // blueprint wireframe (#DE8435) shown until the scan-line solidifies the disc
    const pts: number[] = [];
    const ring = (r: number, y: number, seg = 72) => {
      for (let i = 0; i < seg; i++) {
        const a0 = (i / seg) * Math.PI * 2;
        const a1 = ((i + 1) / seg) * Math.PI * 2;
        pts.push(Math.cos(a0) * r, y, Math.sin(a0) * r, Math.cos(a1) * r, y, Math.sin(a1) * r);
      }
    };
    [0, 0.012].forEach((y) => {
      ring(VINYL_R, y);
      ring(VINYL_R * 0.86, y, 64);
      ring(VINYL_R * 0.7, y, 64);
      ring(VINYL_R * 0.52, y, 48);
      ring(LABEL_R, y, 48);
      ring(0.02, y, 12);
    });
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const r0 = i % 2 ? LABEL_R : 0.02;
      pts.push(Math.cos(a) * r0, 0.012, Math.sin(a) * r0, Math.cos(a) * VINYL_R, 0.012, Math.sin(a) * VINYL_R);
      if (i % 3 === 0) pts.push(Math.cos(a) * VINYL_R, 0, Math.sin(a) * VINYL_R, Math.cos(a) * VINYL_R, 0.012, Math.sin(a) * VINYL_R);
    }
    const wireGeo = new THREE.BufferGeometry();
    wireGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const wireMat = new THREE.LineBasicMaterial({
      color: AMBER,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      clippingPlanes: [this.planeWire],
    });
    const fillMat = new THREE.MeshBasicMaterial({
      color: AMBER,
      transparent: true,
      opacity: 0.1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      clippingPlanes: [this.planeWire],
    });
    this.wireMats.push(wireMat, fillMat);
    const wire = new THREE.LineSegments(wireGeo, wireMat);
    wire.position.y = 0.0004;
    const fill = new THREE.Mesh(new THREE.CircleGeometry(VINYL_R, 64), fillMat);
    fill.rotation.x = -Math.PI / 2;
    fill.position.y = 0.0135;
    this.spin.add(wire, fill);

    this.group.add(this.spin);
    this.group.renderOrder = 2;
  }

  setLabel(track: Track | null, source: TrackSource | 'static') {
    drawLabel(this.labelCanvas.getContext('2d')!, 1024, track, source);
    this.labelTex.needsUpdate = true;
  }

  /** World-X of the solid/wire boundary: solid where x <= sx, blueprint where x > sx. */
  setReveal(sx: number) {
    this.planeSolid.constant = sx;
    this.planeWire.constant = -sx;
  }

  update(spinAngle: number, baseY: number, beat: number) {
    this.spin.rotation.y = spinAngle;
    this.labelHolder.rotation.y = -spinAngle; // label stays upright for the camera
    this.sheenHolder.rotation.y = -spinAngle + 0.4;
    this.group.position.set(this.pose.x, baseY + this.pose.y, this.pose.z);
    this.group.rotation.set(this.pose.rx, 0, this.pose.rz);
    this.bodyMat.emissiveIntensity = this.fx.glow * 0.9;
    this.sheenMat.opacity = 0.32 + beat * 0.2;
  }

  dispose() {
    this.bodyMat.dispose();
    this.labelMat.dispose();
    this.labelTex.dispose();
    this.sheenMat.dispose();
    this.wireMats.forEach((m) => m.dispose());
  }
}

// ───────────────────────────── Deck ─────────────────────────────

interface DeckState {
  spinSpeed: number;
  spinAngle: number;
  yaw: number;
  lift: number;
  ring: { t: number };
  cover: { t: number };
  weight: { t: number };
}

class Deck {
  readonly group = new THREE.Group();
  readonly tilt = new THREE.Group();
  readonly platter = new THREE.Group();
  readonly ring = new THREE.Group();
  readonly cover = new THREE.Group();
  readonly armYaw = new THREE.Group();
  readonly armLift = new THREE.Group();
  readonly weight = new THREE.Group();
  readonly vinyls: [Vinyl, Vinyl];
  active = 0;
  readonly s: DeckState = {
    spinSpeed: 1,
    spinAngle: Math.random() * 6,
    yaw: -0.39,
    lift: 0,
    ring: { t: 0 },
    cover: { t: 0 },
    weight: { t: 0 },
  };
  private readonly coverBaseY = PLINTH_H + 0.015;
  private readonly strobe: THREE.InstancedMesh;
  private readonly led: THREE.Mesh;

  constructor(tex: SharedTextures, readonly decorative: boolean) {
    this.vinyls = [new Vinyl(tex), new Vinyl(tex)];
    this.group.add(this.tilt);
    this.tilt.rotation.x = 0.04;
    this.tilt.position.y = 0.05;

    const obsidian = new THREE.MeshPhysicalMaterial({
      color: 0x151821,
      roughness: 0.45,
      metalness: 0.45,
      clearcoat: 0.45,
      clearcoatRoughness: 0.4,
    });
    const chrome = new THREE.MeshStandardMaterial({ color: 0xd7dbe3, metalness: 1, roughness: 0.16 });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x222630, metalness: 0.85, roughness: 0.42 });
    const amberMetal = new THREE.MeshStandardMaterial({ color: AMBER, metalness: 0.95, roughness: 0.28 });

    // shadow blob so the plinth sits on the table
    const blob = new THREE.Mesh(
      new THREE.PlaneGeometry(PLINTH_W * 1.5, PLINTH_D * 1.5),
      new THREE.MeshBasicMaterial({ map: tex.softBlob, transparent: true, depthWrite: false }),
    );
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = -0.045;
    this.tilt.add(blob);

    // plinth + crisp Spider-Verse comic ink outline
    const plinth = new THREE.Mesh(roundedBoxGeometry(PLINTH_W, PLINTH_H, PLINTH_D, 0.12), obsidian);
    this.tilt.add(plinth);
    addEdges(plinth, 0x06080d, 0.95, 28);
    addEdges(plinth, BLUE, 0.42, 42);
    // plinth top inset plate
    const inset = new THREE.Mesh(
      new THREE.BoxGeometry(PLINTH_W - 0.24, 0.006, PLINTH_D - 0.24),
      new THREE.MeshStandardMaterial({ color: 0x0d1016, metalness: 0.55, roughness: 0.6 }),
    );
    inset.position.y = PLINTH_H + 0.002;
    this.tilt.add(inset);

    // Front-facing club deck fascia inspired by IMG_2278 / IMG_2280 (brushed plate, Cue/Play LEDs, jacks, pitch)
    const fascia = new THREE.Mesh(
      new THREE.BoxGeometry(PLINTH_W - 0.22, PLINTH_H * 0.62, 0.018),
      new THREE.MeshStandardMaterial({ color: 0x10131a, metalness: 0.7, roughness: 0.35 }),
    );
    fascia.position.set(0, PLINTH_H * 0.5, PLINTH_D / 2 + 0.004);
    this.tilt.add(fascia);
    const cueLed = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.055, 0.014), new THREE.MeshBasicMaterial({ color: AMBER }));
    cueLed.position.set(-0.92, PLINTH_H * 0.5, PLINTH_D / 2 + 0.012);
    this.tilt.add(cueLed);
    const playLed = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.055, 0.014), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    playLed.position.set(-0.72, PLINTH_H * 0.5, PLINTH_D / 2 + 0.012);
    this.tilt.add(playLed);
    const brandBar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.042, 0.01), new THREE.MeshBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.72 }));
    brandBar.position.set(0, PLINTH_H * 0.52, PLINTH_D / 2 + 0.012);
    this.tilt.add(brandBar);
    // silver I/O jack rings on right side of front edge
    for (let j = 0; j < 4; j++) {
      const jack = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.018, 12), chrome);
      jack.rotation.x = Math.PI / 2;
      jack.position.set(0.56 + j * 0.13, PLINTH_H * 0.48, PLINTH_D / 2 + 0.012);
      this.tilt.add(jack);
    }

    // feet
    const footGeo = new THREE.CylinderGeometry(0.06, 0.07, 0.1, 16);
    for (const [fx, fz] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      const f = new THREE.Mesh(footGeo, darkMetal);
      f.position.set(fx * (PLINTH_W / 2 - 0.16), -0.05, fz * (PLINTH_D / 2 - 0.16));
      this.tilt.add(f);
    }

    // static platter base ring
    const base = new THREE.Mesh(new THREE.CylinderGeometry(PLATTER_R + 0.06, PLATTER_R + 0.06, 0.05, 64), darkMetal);
    base.position.y = PLINTH_H + 0.025;
    this.tilt.add(base);

    // spinning platter
    const platterMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.brushed,
      metalness: 1,
      roughness: 0.38,
    });
    const platterDisc = new THREE.Mesh(new THREE.CylinderGeometry(PLATTER_R, PLATTER_R, 0.1, 96), platterMat);
    platterDisc.position.y = PLINTH_H + 0.08;
    this.platter.add(platterDisc);
    this.tilt.add(this.platter);

    // platter ring (rim + strobe dots) — deconstructs
    const rim = new THREE.Mesh(new THREE.TorusGeometry(PLATTER_R - 0.01, 0.018, 12, 96), amberMetal);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = PLATTER_TOP - 0.002;
    this.ring.add(rim);
    const dotGeo = new THREE.BoxGeometry(0.012, 0.03, 0.006);
    this.strobe = new THREE.InstancedMesh(dotGeo, chrome, 144);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    for (let i = 0; i < 144; i++) {
      const a = (i / 144) * Math.PI * 2;
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a + Math.PI / 2);
      m.compose(new THREE.Vector3(Math.cos(a) * (PLATTER_R + 0.003), PLINTH_H + 0.075, Math.sin(a) * (PLATTER_R + 0.003)), q, new THREE.Vector3(1, i % 3 === 0 ? 1.4 : 1, 1));
      this.strobe.setMatrixAt(i, m);
    }
    this.ring.add(this.strobe);
    this.platter.add(this.ring);

    // spindle
    const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 16), chrome);
    spindle.position.y = PLATTER_TOP + 0.06;
    this.tilt.add(spindle);

    // vinyl slots
    this.vinyls.forEach((v) => {
      v.group.position.y = PLATTER_TOP;
      this.tilt.add(v.group);
    });

    // dust-cover frame hinged at the back edge
    this.cover.position.set(0, this.coverBaseY, -PLINTH_D / 2 + 0.07);
    const fw = PLINTH_W - 0.1;
    const fd = PLINTH_D - 0.14;
    const bar = 0.045;
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xc9ced8, metalness: 1, roughness: 0.22 });
    const mk = (w: number, d: number, x: number, z: number) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), frameMat);
      b.position.set(x, 0.025, z);
      this.cover.add(b);
    };
    mk(fw, bar, 0, 0);
    mk(fw, bar, 0, fd);
    mk(bar, fd, -fw / 2 + bar / 2, fd / 2);
    mk(bar, fd, fw / 2 - bar / 2, fd / 2);
    const hingeGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.22, 16);
    hingeGeo.rotateZ(Math.PI / 2);
    for (const hx of [-0.7, 0.7]) {
      const h = new THREE.Mesh(hingeGeo, darkMetal);
      h.position.set(hx, 0.03, 0);
      this.cover.add(h);
    }
    const coverEdge = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(fw, 0.05, fd)),
      new THREE.LineBasicMaterial({ color: AMBER, transparent: true, opacity: 0.35 }),
    );
    coverEdge.position.set(0, 0.025, fd / 2);
    this.cover.add(coverEdge);
    this.tilt.add(this.cover);

    // tonearm
    const pivotY = PLINTH_H + 0.01;
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.19, 32), darkMetal);
    tower.position.set(ARM_PIVOT.x, pivotY + 0.095, ARM_PIVOT.y);
    this.tilt.add(tower);
    const towerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 32), amberMetal);
    towerCap.position.set(ARM_PIVOT.x, pivotY + 0.2, ARM_PIVOT.y);
    this.tilt.add(towerCap);

    this.armYaw.position.set(ARM_PIVOT.x, PLINTH_H + 0.45 - 0.26 + 0.19, ARM_PIVOT.y);
    this.armYaw.add(this.armLift);
    this.tilt.add(this.armYaw);
    const curve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0, 0.0, 0),
        new THREE.Vector3(-0.015, -0.005, ARM_LEN * 0.22),
        new THREE.Vector3(-0.045, -0.012, ARM_LEN * 0.5),
        new THREE.Vector3(0.03, -0.02, ARM_LEN * 0.78),
        new THREE.Vector3(0.05, -0.026, ARM_LEN * 0.95),
      ],
      false,
      'catmullrom',
      0.5,
    );
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.016, 12, false), chrome);
    this.armLift.add(tube);
    const gimbal = new THREE.Mesh(new THREE.SphereGeometry(0.045, 24, 16), chrome);
    this.armLift.add(gimbal);
    const rear = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.3, 12), chrome);
    rear.rotation.x = Math.PI / 2;
    rear.position.z = -0.15;
    this.armLift.add(rear);
    // counterweight — deconstructs
    const cw = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.14, 32), darkMetal);
    cw.rotation.x = Math.PI / 2;
    const cwBand = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.008, 8, 32), amberMetal);
    cwBand.position.y = 0.04;
    cwBand.rotation.x = Math.PI / 2;
    cw.add(cwBand);
    this.weight.add(cw);
    this.weight.position.z = -0.27;
    this.armLift.add(this.weight);
    // headshell
    const head = new THREE.Group();
    head.position.set(0.05, -0.026, ARM_LEN * 0.95);
    head.rotation.y = -0.18;
    const shell = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.016, 0.17), chrome);
    shell.position.z = 0.07;
    const cart = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.08), new THREE.MeshStandardMaterial({ color: 0x15171c, metalness: 0.4, roughness: 0.5 }));
    cart.position.set(0, -0.022, 0.07);
    const needle = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.035, 8), amberMetal);
    needle.rotation.x = Math.PI;
    needle.position.set(0, -0.052, 0.1);
    const finger = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.006, 0.09), chrome);
    finger.position.set(-0.05, 0.004, 0.0);
    head.add(shell, cart, needle, finger);
    this.armLift.add(head);

    // arm rest
    const rest = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.028, 0.12, 12), darkMetal);
    const restPos = new THREE.Vector2(ARM_PIVOT.x + Math.sin(ARM_REST_YAW) * ARM_LEN * 0.98, ARM_PIVOT.y + Math.cos(ARM_REST_YAW) * ARM_LEN * 0.98);
    rest.position.set(restPos.x, PLINTH_H + 0.06, restPos.y);
    this.tilt.add(rest);

    // start / pitch / power details
    const pitch = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.012, 0.8), new THREE.MeshStandardMaterial({ color: 0x0a0b0d, metalness: 0.5, roughness: 0.5 }));
    pitch.position.set(PLINTH_W / 2 - 0.17, PLINTH_H + 0.009, 0.0);
    this.tilt.add(pitch);
    const slider = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 0.08), chrome);
    slider.position.set(PLINTH_W / 2 - 0.17, PLINTH_H + 0.025, 0.15);
    this.tilt.add(slider);
    this.led = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 8), new THREE.MeshBasicMaterial({ color: AMBER }));
    this.led.position.set(-PLINTH_W / 2 + 0.2, PLINTH_H + 0.012, PLINTH_D / 2 - 0.2);
    this.tilt.add(this.led);
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 24), new THREE.MeshStandardMaterial({ color: 0x1c1f26, metalness: 0.8, roughness: 0.3 }));
    btn.position.set(-PLINTH_W / 2 + 0.22, PLINTH_H + 0.015, PLINTH_D / 2 - 0.5);
    this.tilt.add(btn);
  }

  get vinyl() {
    return this.vinyls[this.active];
  }

  get spare() {
    return this.vinyls[1 - this.active];
  }

  /** Yaw so the headshell lands at groove radius `r` (deck space). */
  yawForRadius(r: number): number {
    const d = ARM_PIVOT.length();
    const ux = ARM_PIVOT.x / d;
    const uz = ARM_PIVOT.y / d;
    const x = (d * d + r * r - ARM_LEN * ARM_LEN) / (2 * d);
    const h = Math.sqrt(Math.max(0, r * r - x * x));
    // perpendicular with larger z (towards the front of the deck)
    let px = -uz;
    let pz = ux;
    if (pz < 0) {
      px = -px;
      pz = -pz;
    }
    const hx = ux * x + px * h;
    const hz = uz * x + pz * h;
    const dx = hx - ARM_PIVOT.x;
    const dz = hz - ARM_PIVOT.y;
    return Math.atan2(dx, dz);
  }

  update(dt: number, beat: number, playing: boolean, progress: number, swapping: boolean) {
    const s = this.s;
    s.spinAngle += dt * SPIN_RAD_PER_SEC * s.spinSpeed;
    this.platter.rotation.y = s.spinAngle;

    if (!swapping) {
      const target = this.yawForRadius(0.77 - Math.min(1, Math.max(0, progress)) * 0.42);
      s.yaw += (target - s.yaw) * Math.min(1, dt * 2.5);
      s.lift += ((playing ? 0 : 0.12) - s.lift) * Math.min(1, dt * 4);
    }
    this.armYaw.rotation.y = s.yaw;
    this.armLift.rotation.x = -s.lift;

    // deconstruction poses
    const r = s.ring.t;
    this.ring.position.y = r * 1.15;
    this.ring.scale.setScalar(1 + r * 0.14);
    const c = s.cover.t;
    this.cover.rotation.x = -c * 1.3;
    this.cover.position.y = this.coverBaseY + c * 0.4;
    this.cover.position.z = -PLINTH_D / 2 + 0.07 - c * 0.35;
    const w = s.weight.t;
    this.weight.position.set(w * 0.35, w * 0.9, -0.27 - w * 0.35);
    this.weight.rotation.z = w * 1.4;

    this.vinyls.forEach((v) => v.update(s.spinAngle, PLATTER_TOP, beat));
    (this.led.material as THREE.MeshBasicMaterial).color.setHex(playing ? 0xffa24a : 0x553015);
  }

  dispose() {
    this.vinyls.forEach((v) => v.dispose());
  }
}

// ───────────────────────────── Stage ─────────────────────────────

const EQ_COLS = 8;
const EQ_SEGS = 14;

export class TurntableStage3D {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 80);
  /** Perspective-correct screen rect of the VTuber plane (updated every frame). */
  readonly vtuberRect: VTuberRect = { cx: 0.5, bottom: 0.22, height: 0.8 };

  private readonly host: HTMLElement;
  private readonly opts: StageOptions;
  private readonly tex: SharedTextures;
  private readonly cam: CamState = { ...CAMERA_PRESETS.booth_wide };
  private preset: CameraPreset = 'booth_wide';
  private readonly main: Deck;
  private readonly side: Deck;
  private readonly concertSet: ConcertStageSet3D;
  private ro: ResizeObserver | null = null;
  private clock = new THREE.Clock();
  private swapping = false;
  private swapQueue: Promise<void> = Promise.resolve();
  private playing = true;
  private disposed = false;
  private contextLost = false;
  private pmrem: THREE.PMREMGenerator;
  private envTarget: THREE.WebGLRenderTarget | null = null;

  private amberLight: THREE.PointLight;
  private blueLight: THREE.PointLight;
  private keyLight: THREE.DirectionalLight;
  private beamL!: THREE.Mesh;
  private beamR!: THREE.Mesh;

  private eq: THREE.InstancedMesh;
  private eqPhase: number[] = [];
  private eqLevels: number[] = new Array(EQ_COLS * 2).fill(0);
  private frontBars: THREE.InstancedMesh;
  private frontLevels: number[] = new Array(32).fill(0);
  private mixerVu: THREE.InstancedMesh;
  private crossfader: THREE.Mesh | null = null;
  private actionControl: TurntableControlEvent = 'platter_groove';
  private crossfaderX = 0;
  private scanBar: THREE.Mesh;
  private shockRing: THREE.Mesh;
  private particles: THREE.Points;
  private pPos: Float32Array;
  private pVel: Float32Array;
  private pLife: Float32Array;
  private burst = { energy: 0, shock: 0, shockActive: false };
  private frameCount = 0;
  private logoReady = false;
  private tmpMat = new THREE.Matrix4();
  private tmpColor = new THREE.Color();
  private tmpV = new THREE.Vector3();

  constructor(host: HTMLElement, opts: StageOptions) {
    this.host = host;
    this.opts = opts;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', premultipliedAlpha: true });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.localClippingEnabled = true;
    const el = this.renderer.domElement;
    el.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;z-index:2;';
    el.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.contextLost = true;
    });
    el.addEventListener('webglcontextrestored', () => {
      this.contextLost = false;
      this.resize();
      this.renderer.compile(this.scene, this.camera);
    });
    host.appendChild(el);

    this.tex = makeTextures();
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.buildEnvironment();

    // lights
    const hemi = new THREE.HemisphereLight(0x8aa0ff, 0x1a120a, 0.25);
    this.scene.add(hemi);
    this.keyLight = new THREE.DirectionalLight(0xfff0dc, 1.6);
    this.keyLight.position.set(-2.5, 7, 6);
    this.keyLight.target.position.set(0, 0, 0);
    this.scene.add(this.keyLight, this.keyLight.target);
    this.amberLight = new THREE.PointLight(AMBER, 60, 16, 1.6);
    this.amberLight.position.set(4.6, 2.8, -1.6);
    this.blueLight = new THREE.PointLight(BLUE, 70, 16, 1.6);
    this.blueLight.position.set(-4.6, 2.8, -1.6);
    this.scene.add(this.amberLight, this.blueLight);

    // booth
    const booth = this.buildBooth();
    this.scene.add(booth);

    // modular 3D concert stage set (truss rig, sweeping spotlights, marquee bulbs, wings, risers, speakers, floor tiles, rear LED screen)
    this.concertSet = new ConcertStageSet3D(host);
    this.scene.add(this.concertSet.group);

    // decks + club mixer + angled laptop on riser stand (human-scaled to IMG_2278 / IMG_2280)
    this.main = new Deck(this.tex, false);
    this.main.group.scale.setScalar(DECK_SCALE);
    this.main.group.position.set(-DECK_X, 0, CONSOLE_Z);
    this.side = new Deck(this.tex, true);
    this.side.group.scale.setScalar(DECK_SCALE);
    this.side.group.position.set(DECK_X, 0, CONSOLE_Z);
    this.side.s.yaw = this.side.yawForRadius(0.5);
    this.scene.add(this.main.group, this.side.group);
    this.main.vinyls[0].setLabel(null, 'static');
    this.main.vinyls[1].group.visible = false;
    this.side.vinyls[0].setLabel(null, 'static');
    this.side.vinyls[1].group.visible = false;
    this.main.vinyls[0].setReveal(1e4);
    this.side.vinyls[0].setReveal(1e4);
    const mixerVu = this.buildMixer();
    this.mixerVu = mixerVu;
    this.scene.add(this.buildLaptop());

    // EQ light columns kept instantiated but hidden so Spider-Verse speaker stacks breathe cleanly
    const segGeo = new THREE.BoxGeometry(0.15, 0.1, 0.15);
    this.eq = new THREE.InstancedMesh(segGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), EQ_COLS * 2 * EQ_SEGS);
    this.eq.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(EQ_COLS * 2 * EQ_SEGS * 3), 3);
    this.eq.frustumCulled = false;
    this.eq.visible = false;
    this.scene.add(this.eq);
    for (let i = 0; i < EQ_COLS * 2; i++) this.eqPhase.push(Math.random() * 6.28);

    // sleek recessed front LED strip along DJ table fascia
    this.frontBars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.065, 1, 0.022), new THREE.MeshBasicMaterial({ color: 0xffffff }), 32);
    this.frontBars.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(32 * 3), 3);
    this.frontBars.frustumCulled = false;
    this.scene.add(this.frontBars);

    // legacy volumetric-ish light beams hidden (replaced by 6 truss-mounted spotlights in ConcertStageSet3D)
    const beamMat = (c: number) =>
      new THREE.MeshBasicMaterial({ color: c, alphaMap: this.tex.beam, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const coneGeo = new THREE.ConeGeometry(1.4, 7, 32, 1, true);
    coneGeo.translate(0, -3.5, 0);
    this.beamL = new THREE.Mesh(coneGeo, beamMat(BLUE));
    this.beamL.position.set(-4.0, 5.2, -2.0);
    this.beamL.rotation.set(0.1, 0, -0.5);
    this.beamL.visible = false;
    this.beamR = new THREE.Mesh(coneGeo, beamMat(AMBER));
    this.beamR.position.set(4.0, 5.2, -2.0);
    this.beamR.rotation.set(0.1, 0, 0.5);
    this.beamR.visible = false;
    this.scene.add(this.beamL, this.beamR);

    // blueprint scan bar (scaled to match DECK_SCALE)
    const scanGeo = new THREE.PlaneGeometry(1.9, 0.7);
    scanGeo.rotateY(Math.PI / 2);
    scanGeo.translate(0, 0.28, 0);
    this.scanBar = new THREE.Mesh(
      scanGeo,
      new THREE.MeshBasicMaterial({ map: this.tex.scan, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, opacity: 0.9 }),
    );
    this.scanBar.scale.setScalar(DECK_SCALE);
    this.scanBar.visible = false;
    this.scene.add(this.scanBar);

    // midnight shockwave
    this.shockRing = new THREE.Mesh(
      new THREE.RingGeometry(0.92, 1, 96),
      new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    );
    this.shockRing.rotation.x = -Math.PI / 2;
    this.shockRing.position.set(0, 0.02, 0.1);
    this.shockRing.visible = false;
    this.scene.add(this.shockRing);

    // midnight particles
    const N = 900;
    this.pPos = new Float32Array(N * 3);
    this.pVel = new Float32Array(N * 3);
    this.pLife = new Float32Array(N);
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(this.pPos, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    this.particles = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ size: 0.11, map: this.tex.dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }),
    );
    this.particles.frustumCulled = false;
    this.particles.visible = false;
    this.scene.add(this.particles);

    this.resize();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(host);
    this.applyCamera();
    this.renderer.compile(this.scene, this.camera);
    this.renderer.setAnimationLoop(() => this.frame());
  }

  // ───────────── public API ─────────────

  get isSwapping() {
    return this.swapping;
  }

  get cameraPreset() {
    return this.preset;
  }

  get activeActionControl(): TurntableControlEvent {
    return this.actionControl;
  }

  /** Drive 3D mixer crossfader, platter speed/scratch nudge, EQ LEDs & deck lighting from the active DJ action event. */
  setActionControl(event: TurntableControlEvent) {
    this.actionControl = event;
  }

  setPlaying(p: boolean) {
    this.playing = p;
  }

  /** Instantly show a track on the main deck (no choreography). */
  setTrack(track: Track | null, source: TrackSource) {
    const v = this.main.vinyl;
    v.setLabel(track, source);
    v.setReveal(1e4);
  }

  setCameraPreset(preset: CameraPreset, instant = false) {
    this.preset = preset;
    const t = CAMERA_PRESETS[preset];
    if (instant) {
      Object.assign(this.cam, t);
      return Promise.resolve();
    }
    return tween(this.cam, { px: t.px, py: t.py, pz: t.pz, tx: t.tx, ty: t.ty, tz: t.tz, fov: t.fov }, { duration: 1500, ease: 'inOutQuint' });
  }

  triggerMidnightBurst() {
    this.burst.energy = 1;
    this.burst.shock = 0;
    this.burst.shockActive = true;
    this.shockRing.visible = true;
    tween(this.burst, { energy: 0 }, { duration: 7000, ease: 'outQuad' });
    tween(this.burst, { shock: 1 }, { duration: 2200, ease: 'outQuint' }).then(() => {
      this.burst.shockActive = false;
      this.shockRing.visible = false;
    });
    // fountain from both booth ends + central sparkle
    const N = this.pLife.length;
    const col = (this.particles.geometry.getAttribute('color') as THREE.BufferAttribute).array as Float32Array;
    const palette = [new THREE.Color(AMBER), new THREE.Color(BLUE), new THREE.Color(0xffffff), new THREE.Color(0xffd27a), new THREE.Color(0x6ea0ff)];
    for (let i = 0; i < N; i++) {
      const side = i % 3 === 0 ? -1 : i % 3 === 1 ? 1 : 0;
      const sx = side * 3.9;
      this.pPos[i * 3] = sx + (Math.random() - 0.5) * 0.4;
      this.pPos[i * 3 + 1] = 0.2 + Math.random() * 0.3;
      this.pPos[i * 3 + 2] = -0.6 + Math.random() * 0.8;
      const spread = side === 0 ? 5 : 2.6;
      const up = side === 0 ? 4 + Math.random() * 5 : 6 + Math.random() * 5;
      this.pVel[i * 3] = (Math.random() - 0.5) * spread - side * (1.2 + Math.random() * 1.5);
      this.pVel[i * 3 + 1] = up;
      this.pVel[i * 3 + 2] = (Math.random() - 0.5) * 2.2;
      this.pLife[i] = 3 + Math.random() * 3.2;
      const c = palette[(Math.random() * palette.length) | 0];
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    (this.particles.geometry.getAttribute('color') as THREE.BufferAttribute).needsUpdate = true;
    this.particles.visible = true;
  }

  /** Choreographed vinyl swap on the main deck. Calls are serialised. */
  triggerVinylSwap(track: Track, source: TrackSource, hooks: SwapHooks = {}): Promise<void> {
    const run = () => this.runSwap(track, source, hooks);
    this.swapQueue = this.swapQueue.then(run, run);
    return this.swapQueue;
  }

  // ───────────── swap choreography ─────────────

  private async runSwap(track: Track, source: TrackSource, hooks: SwapHooks) {
    if (this.disposed) return;
    this.swapping = true;
    const deck = this.main;
    const old = deck.vinyl;
    const inc = deck.spare;
    const s = deck.s;
    const worldCenter = () => deck.group.position.x;

    // prep the incoming vinyl as a blueprint, parked off-stage to the right
    inc.setLabel(track, source);
    inc.group.visible = true;
    Object.assign(inc.pose, { x: 4.4, y: 1.05, z: -0.4, rx: 0.1, rz: -0.35 });
    inc.setReveal(-1e4);
    inc.fx.glow = 0;

    // 1) tonearm lifts + swings clear, platter ring / cover / counterweight deconstruct
    await tween(s, { lift: 0.2 }, { duration: 520, ease: 'inOutQuint' });
    const spinDown = tween(s, { spinSpeed: 0 }, { duration: 1100, ease: 'inOutQuint' });
    const armClear = tween(s, { yaw: ARM_REST_YAW }, { duration: 950, ease: 'inOutQuint' });
    await wait(180);
    const parts = tween([s.ring, s.cover, s.weight], { t: 1 }, { duration: 1050, ease: 'inOutQuint', delay: stagger(130) });
    await Promise.all([spinDown, armClear, parts]);

    // 2) old vinyl lifts off the spindle and glides out
    await tween(old.pose, { y: 0.55, rz: 0.1 }, { duration: 720, ease: 'inOutQuint' });
    hooks.onOldLifted?.();
    const glideOut = tween(old.pose, { x: -4.4, y: 0.95, z: -0.3, rz: 0.45 }, { duration: 1050, ease: 'inOutQuint' });

    // 3) new vinyl arrives as a #DE8435 blueprint, drops on the spindle, scan-line solidifies it
    await wait(380);
    const glideIn = tween(inc.pose, { x: 0, y: 0.55, z: 0, rx: 0, rz: 0 }, { duration: 1150, ease: 'inOutQuint' });
    await Promise.all([glideOut, glideIn]);
    old.group.visible = false;
    await tween(inc.pose, { y: 0 }, { duration: 650, ease: 'inOutQuint' });
    await wait(120);

    const cx = worldCenter();
    const halfR = VINYL_R * DECK_SCALE + 0.06;
    this.sweep.x = cx - halfR;
    inc.setReveal(this.sweep.x);
    this.scanBar.visible = true;
    inc.fx.glow = 1;
    const glowDown = tween(inc.fx, { glow: 0 }, { duration: 1500, ease: 'inOutQuint' });
    await tween(this.sweep, { x: cx + halfR }, { duration: 1000, ease: 'inOutQuint' });
    inc.setReveal(1e4);
    this.scanBar.visible = false;
    await glowDown;

    // swap roles
    deck.active = 1 - deck.active;
    Object.assign(old.pose, { x: 0, y: 0, z: 0, rx: 0, rz: 0 });

    // 4) lock parts back, tonearm drops on the groove, platter resumes 33 1/3 RPM
    const spinUp = wait(350).then(() => tween(s, { spinSpeed: 1 }, { duration: 1300, ease: 'inOutQuint' }));
    await tween([s.weight, s.cover, s.ring], { t: 0 }, { duration: 1000, ease: 'inOutQuint', delay: stagger(130) });
    await tween(s, { yaw: deck.yawForRadius(0.77) }, { duration: 950, ease: 'inOutQuint' });
    hooks.onNeedleDrop?.();
    await tween(s, { lift: 0 }, { duration: 560, ease: 'inOutQuint' });
    await spinUp;
    this.swapping = false;
  }

  private readonly sweep = { x: 0 };

  // ───────────── scene construction ─────────────

  private buildEnvironment() {
    const env = new THREE.Scene();
    const room = new THREE.Mesh(new THREE.BoxGeometry(30, 14, 30), new THREE.MeshBasicMaterial({ color: 0x0b0c10, side: THREE.BackSide }));
    env.add(room);
    const box = (w: number, h: number, color: number, intensity: number, pos: THREE.Vector3) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide }),
      );
      m.position.copy(pos);
      m.lookAt(0, 0, 0);
      env.add(m);
    };
    box(9, 4.5, 0xfff1de, 7, new THREE.Vector3(-3, 9, 7)); // key softbox
    box(2, 9, AMBER, 9, new THREE.Vector3(11, 3, -3)); // amber strip
    box(2, 9, BLUE, 11, new THREE.Vector3(-11, 3, -4)); // Team Blue strip
    this.envTarget = this.pmrem.fromScene(env, 0.04);
    this.scene.environment = this.envTarget.texture;
    this.scene.environmentIntensity = 0.95;
    env.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      }
    });
  }

  private buildBooth(): THREE.Group {
    const g = new THREE.Group();
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0x111520,
      map: this.tex.gradient,
      roughness: 0.56,
      metalness: 0.32,
      clearcoat: 0.35,
      clearcoatRoughness: 0.5,
    });
    const W = BOOTH_W;
    const D = BOOTH_D;
    const top = new THREE.Mesh(roundedBoxGeometry(W, 0.14, D, 0.08, 0.016), mat);
    top.position.y = -0.14;
    g.add(top);
    addEdges(top, 0x06080d, 0.95, 28);
    addEdges(top, AMBER, 0.36, 45);

    // Subtle front top-rim accent (cobalt left -> warm amber right aesthetic)
    const rimL = new THREE.Mesh(new THREE.BoxGeometry(W * 0.48, 0.014, 0.016), new THREE.MeshBasicMaterial({ color: BLUE }));
    rimL.position.set(-W * 0.25, -0.008, D / 2 + 0.004);
    g.add(rimL);
    const rimR = new THREE.Mesh(new THREE.BoxGeometry(W * 0.48, 0.014, 0.016), new THREE.MeshBasicMaterial({ color: AMBER }));
    rimR.position.set(W * 0.25, -0.008, D / 2 + 0.004);
    g.add(rimR);

    const frontH = Math.abs(STAGE_DECK_Y) + 0.02;
    const front = new THREE.Mesh(new THREE.BoxGeometry(W - 0.16, frontH, 0.12), mat.clone());
    front.position.set(0, STAGE_DECK_Y + frontH / 2 - 0.01, D / 2 - 0.06);
    g.add(front);
    addEdges(front, 0x06080d, 0.95, 28);

    // Prominent 1M1 sponsor neon logo plate centered on front fascia (100% clear of fascia, LED strip & stage deck)
    const backing = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 0.62, 0.024),
      new THREE.MeshStandardMaterial({ color: 0x090b12, metalness: 0.5, roughness: 0.4 }),
    );
    backing.position.set(0, -0.39, D / 2 + 0.016);
    g.add(backing);
    const logoTex = new THREE.TextureLoader().load('/assets/logo-1m1.png', () => {
      this.logoReady = true;
    });
    logoTex.colorSpace = THREE.SRGBColorSpace;
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.98, 0.54),
      new THREE.MeshBasicMaterial({ map: logoTex, transparent: true }),
    );
    plate.position.set(0, -0.39, D / 2 + 0.036);
    g.add(plate);
    const plateFrame = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1.18, 0.62, 0.026)),
      new THREE.LineBasicMaterial({ color: AMBER, transparent: true, opacity: 0.95 }),
    );
    plateFrame.position.copy(backing.position);
    g.add(plateFrame);

    // Slim rear lip rail separating console from DJ waist
    const rail = new THREE.Mesh(new THREE.BoxGeometry(W - 0.24, 0.035, 0.05), new THREE.MeshStandardMaterial({ color: 0x1b202b, metalness: 0.85, roughness: 0.35 }));
    rail.position.set(0, 0.018, -D / 2 + 0.08);
    g.add(rail);
    addEdges(rail, 0x06080d, 0.9, 30);

    return g;
  }

  private buildMixer(): THREE.InstancedMesh {
    const g = new THREE.Group();
    g.position.set(0, 0, CONSOLE_Z);
    const MW = 0.72;
    const MH = 0.16;
    const MD = 1.06;
    const body = new THREE.Mesh(
      roundedBoxGeometry(MW, MH, MD, 0.05, 0.01),
      new THREE.MeshPhysicalMaterial({ color: 0x12151e, roughness: 0.42, metalness: 0.55, clearcoat: 0.5, clearcoatRoughness: 0.4 }),
    );
    g.add(body);
    addEdges(body, 0x06080d, 0.95, 28);
    addEdges(body, AMBER, 0.42, 44);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(MW - 0.04, 0.006, MD - 0.06), new THREE.MeshStandardMaterial({ color: 0x090b10, metalness: 0.5, roughness: 0.6 }));
    plate.position.y = MH + 0.002;
    g.add(plate);
    const chrome = new THREE.MeshStandardMaterial({ color: 0xcfd3db, metalness: 1, roughness: 0.2 });
    const knobMat = new THREE.MeshStandardMaterial({ color: 0x1d2027, metalness: 0.8, roughness: 0.3 });

    // 4-channel EQ knob grid (compact, authentic club mixer density)
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const kx = -0.225 + c * 0.15;
        const kz = -0.4 + r * 0.105;
        const k = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.034, 14), knobMat);
        k.position.set(kx, MH + 0.02, kz);
        g.add(k);
        const tick = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.008, 0.024), new THREE.MeshBasicMaterial({ color: r % 2 ? AMBER : 0x38bdf8 }));
        tick.position.set(kx, MH + 0.039, kz - 0.01);
        g.add(tick);
      }
    }
    // 4 vertical channel faders
    for (let c = 0; c < 4; c++) {
      const fx = -0.225 + c * 0.15;
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.005, 0.22), new THREE.MeshBasicMaterial({ color: 0x050506 }));
      slot.position.set(fx, MH + 0.006, 0.14);
      g.add(slot);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.022, 0.036), chrome);
      cap.position.set(fx, MH + 0.016, 0.11 + (c % 2 === 0 ? -0.03 : 0.04));
      g.add(cap);
    }
    // Illuminated performance pads (IMG_2279 style colored pad grid)
    const padColors = [0x38bdf8, 0x22d3ee, AMBER, 0xf59e0b, 0x38bdf8, 0xa855f7, 0x34d399, AMBER];
    for (let i = 0; i < 8; i++) {
      const px = -0.26 + (i % 4) * 0.173;
      const pz = i < 4 ? 0.3 : 0.375;
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.012, 0.045), new THREE.MeshBasicMaterial({ color: padColors[i] }));
      pad.position.set(px, MH + 0.008, pz);
      g.add(pad);
    }
    // crossfader
    const xf = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.022, 0.042), chrome);
    xf.position.set(0, MH + 0.014, 0.455);
    this.crossfader = xf;
    g.add(xf);

    // Front-facing headphone / mic I/O jacks (IMG_2278 / IMG_2280 detail)
    for (let j = 0; j < 6; j++) {
      const jack = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.014, 12), j < 2 ? new THREE.MeshBasicMaterial({ color: AMBER }) : chrome);
      jack.rotation.x = Math.PI / 2;
      jack.position.set(-0.22 + j * 0.088, MH * 0.45, MD / 2 + 0.004);
      g.add(jack);
    }

    // Dual 12-segment live VU meters
    const vu = new THREE.InstancedMesh(new THREE.BoxGeometry(0.022, 0.01, 0.026), new THREE.MeshBasicMaterial({ color: 0xffffff }), 24);
    vu.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(24 * 3), 3);
    for (let i = 0; i < 24; i++) {
      const col = i < 12 ? 0 : 1;
      const row = i % 12;
      this.tmpMat.makeTranslation(-0.32 + col * 0.64, MH + 0.009, -0.42 + row * 0.062);
      vu.setMatrixAt(i, this.tmpMat);
      vu.setColorAt(i, this.tmpColor.setHex(0x222630));
    }
    g.add(vu);
    this.scene.add(g);
    return vu;
  }

  /** Angled DJ laptop on matte-obsidian riser stand on viewer's left (matching IMG_2278 & IMG_2280). */
  private buildLaptop(): THREE.Group {
    const g = new THREE.Group();
    g.position.set(-2.12, 0, CONSOLE_Z - 0.05);
    g.rotation.y = 0.36;

    const standMat = new THREE.MeshStandardMaterial({ color: 0x161a24, metalness: 0.85, roughness: 0.36 });
    const base = new THREE.Mesh(roundedBoxGeometry(0.56, 0.032, 0.44, 0.02, 0.006), standMat);
    g.add(base);
    addEdges(base, 0x06080d, 0.9, 30);

    // Cantilevered riser post + top tray
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.05), standMat);
    post.position.set(0, 0.17, -0.1);
    post.rotation.x = 0.18;
    g.add(post);
    addEdges(post, 0x06080d, 0.9, 30);

    const tray = new THREE.Group();
    tray.position.set(0, 0.33, -0.02);
    tray.rotation.x = 0.16;
    g.add(tray);

    const deckMat = new THREE.MeshPhysicalMaterial({ color: 0x1d222d, roughness: 0.35, metalness: 0.72, clearcoat: 0.4 });
    const body = new THREE.Mesh(roundedBoxGeometry(0.76, 0.028, 0.52, 0.02, 0.005), deckMat);
    tray.add(body);
    addEdges(body, 0x06080d, 0.95, 28);

    // Keyboard inset
    const kb = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.005, 0.28), new THREE.MeshStandardMaterial({ color: 0x0c0e13, roughness: 0.7, metalness: 0.3 }));
    kb.position.set(0, 0.017, -0.04);
    tray.add(kb);

    // Hinged lid angled at ~112°
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.016, -0.25);
    lidPivot.rotation.x = -0.34;
    tray.add(lidPivot);

    const lidBack = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.48, 0.022), deckMat);
    lidBack.position.set(0, 0.24, 0);
    lidPivot.add(lidBack);
    addEdges(lidBack, 0x06080d, 0.95, 28);

    // Illuminated DJ software screen CanvasTexture (dual waveforms + cue decks)
    const screenTex = canvasTexture(512, 320, (ctx) => {
      ctx.fillStyle = '#0b101b';
      ctx.fillRect(0, 0, 512, 320);
      // top bar
      ctx.fillStyle = '#141b2d';
      ctx.fillRect(0, 0, 512, 26);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(14, 9, 64, 8);
      ctx.fillStyle = '#de8435';
      ctx.fillRect(92, 9, 44, 8);
      // waveform A (cobalt/cyan)
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(16, 40, 480, 56);
      for (let x = 22; x < 490; x += 6) {
        const amp = 8 + Math.abs(Math.sin(x * 0.06)) * 28 + Math.abs(Math.cos(x * 0.14)) * 12;
        ctx.fillStyle = x < 240 ? '#38bdf8' : '#2563eb';
        ctx.fillRect(x, 68 - amp / 2, 3, amp);
      }
      // waveform B (warm amber)
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(16, 108, 480, 56);
      for (let x = 22; x < 490; x += 6) {
        const amp = 6 + Math.abs(Math.cos(x * 0.055)) * 26 + Math.abs(Math.sin(x * 0.12)) * 14;
        ctx.fillStyle = x < 280 ? '#f5b869' : '#de8435';
        ctx.fillRect(x, 136 - amp / 2, 3, amp);
      }
      // dual mini deck circles
      for (const [cx, col] of [[126, '#38bdf8'], [386, '#de8435']] as const) {
        ctx.strokeStyle = col;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(cx, 238, 44, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(cx, 238, 18, 0, Math.PI * 2);
        ctx.fill();
      }
      // crate rows
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      for (let r = 0; r < 4; r++) {
        ctx.fillRect(198, 200 + r * 22, 116, 12);
      }
    });
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.42),
      new THREE.MeshBasicMaterial({ map: screenTex }),
    );
    screen.position.set(0, 0.24, 0.013);
    lidPivot.add(screen);

    return g;
  }

  // ───────────── frame loop ─────────────

  private resize() {
    const w = Math.max(2, this.host.clientWidth);
    const h = Math.max(2, this.host.clientHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.concertSet?.resize();
  }

  private applyCamera(t = 0, beat = 0) {
    const c = this.cam;
    const sway = this.preset === 'booth_wide' ? 1 : 0.35;
    this.camera.fov = c.fov - beat * 0.25;
    this.camera.position.set(
      c.px + Math.sin(t * 0.31) * 0.08 * sway,
      c.py + Math.sin(t * 0.23 + 1) * 0.03 * sway,
      c.pz + Math.cos(t * 0.27) * 0.05 * sway,
    );
    this.camera.lookAt(c.tx, c.ty, c.tz);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld(true);
  }

  private frame() {
    if (this.disposed || this.contextLost) return;
    const dt = Math.min(0.05, this.clock.getDelta());
    const t = this.clock.elapsedTime;
    this.frameCount++;
    const L = this.opts.getLevels();
    const progress = this.opts.getProgress?.() ?? (t % 180) / 180;

    this.main.update(dt, L.beat, this.playing, progress, this.swapping);
    this.side.update(dt, L.beat, true, (progress * 0.9 + 0.3) % 1, false);

    // scan bar + clipping plane follow the animated sweep
    if (this.scanBar.visible) {
      this.main.spare.setReveal(this.sweep.x);
      this.main.spare.group.getWorldPosition(this.tmpV);
      this.scanBar.position.set(this.sweep.x, this.tmpV.y + 0.02, this.main.group.position.z);
    }

    this.applyActionControl(dt, t);
    this.updateEq(t, L);
    this.updateLights(t, L);
    this.updateParticles(dt);
    this.updateMixerVu(t, L);

    this.applyCamera(t, L.beat * 0.6);
    this.concertSet.update(t, L, this.burst.energy, this.camera);

    // VTuber plane projection
    const p = this.tmpV;
    p.set(0, VT_BOTTOM, VT_Z).project(this.camera);
    const bottom = (p.y + 1) / 2;
    const cx = (p.x + 1) / 2;
    p.set(0, VT_BOTTOM + VT_HEIGHT, VT_Z).project(this.camera);
    this.vtuberRect.cx = cx;
    this.vtuberRect.bottom = bottom;
    this.vtuberRect.height = (p.y + 1) / 2 - bottom;

    this.renderer.toneMappingExposure = 1.15 + this.burst.energy * 0.55 + L.beat * 0.08;
    this.renderer.render(this.scene, this.camera);
  }

  private updateEq(t: number, L: AudioLevels) {
    const be = this.burst.energy;
    for (let side = 0; side < 2; side++) {
      for (let i = 0; i < EQ_COLS; i++) {
        const idx = side * EQ_COLS + i;
        // inner columns follow bass, outer follow mids, with per-column life
        const k = i / (EQ_COLS - 1);
        const energy = L.bass * (1 - k) * 1.15 + L.mid * (0.35 + k * 0.9) + L.high * k * 0.5;
        const wob = 0.82 + 0.18 * Math.sin(t * (3 + i * 0.45) + this.eqPhase[idx]);
        const target = Math.min(1, Math.max(0.04, energy * wob + L.beat * 0.12) + be);
        this.eqLevels[idx] += (target - this.eqLevels[idx]) * (target > this.eqLevels[idx] ? 0.55 : 0.12);
        const lvl = this.eqLevels[idx];
        const x = (side ? 1 : -1) * (2.75 + i * 0.2);
        for (let s = 0; s < EQ_SEGS; s++) {
          const n = s / (EQ_SEGS - 1);
          const lit = lvl * EQ_SEGS > s;
          const instance = idx * EQ_SEGS + s;
          this.tmpMat.makeTranslation(x, 0.25 + s * 0.135, -1.1);
          this.eq.setMatrixAt(instance, this.tmpMat);
          if (lit) {
            this.tmpColor.setHex(BLUE).lerp(this.tmpColorB(AMBER), Math.min(1, n * 1.25));
            this.tmpColor.multiplyScalar(1.6 + (s === Math.floor(lvl * EQ_SEGS) ? 0.8 : 0));
          } else {
            this.tmpColor.setHex(0x14171d);
          }
          this.eq.setColorAt(instance, this.tmpColor);
        }
      }
    }
    this.eq.instanceMatrix.needsUpdate = true;
    if (this.eq.instanceColor) this.eq.instanceColor.needsUpdate = true;

    // sleek recessed front LED strip along DJ table fascia (32 bars)
    for (let i = 0; i < 32; i++) {
      const k = i / 31;
      const mirror = Math.abs(k - 0.5) * 2; // 0 center .. 1 edges
      const energy = L.bass * (1 - mirror) * 1.2 + L.mid * (0.3 + mirror * 0.6) + L.high * mirror * 0.4;
      const target = Math.min(1, 0.08 + energy * (0.75 + 0.25 * Math.sin(t * 4 + i * 0.7)) + be);
      this.frontLevels[i] += (target - this.frontLevels[i]) * 0.35;
      const h = 0.015 + this.frontLevels[i] * 0.095;
      const x = -1.75 + k * 3.5;
      const skip = Math.abs(x) < 0.64;
      this.tmpMat.makeScale(1, skip ? 0.0001 : h, 1).setPosition(x, -0.22 + h / 2, BOOTH_D / 2 + 0.024);
      this.frontBars.setMatrixAt(i, this.tmpMat);
      this.tmpColor.setHex(x < 0 ? BLUE : AMBER).lerp(this.tmpColorB(0xffffff), Math.min(0.45, this.frontLevels[i] * 0.45)).multiplyScalar(1.35);
      this.frontBars.setColorAt(i, this.tmpColor);
    }
    this.frontBars.instanceMatrix.needsUpdate = true;
    if (this.frontBars.instanceColor) this.frontBars.instanceColor.needsUpdate = true;
  }

  private tmpColorBObj = new THREE.Color();
  private tmpColorB(hex: number) {
    return this.tmpColorBObj.setHex(hex);
  }

  private applyActionControl(dt: number, t: number) {
    const ev = this.actionControl;
    let targetXf = 0;
    let mainSpin = 1;
    let sideSpin = 1;

    switch (ev) {
      case 'scratch_left':
        targetXf = -0.095 + Math.sin(t * 16) * 0.025;
        mainSpin = 0.2 + Math.sin(t * 20) * 1.45;
        break;
      case 'scratch_right':
        targetXf = 0.095 + Math.sin(t * 16) * 0.025;
        sideSpin = 0.2 + Math.sin(t * 20) * 1.45;
        break;
      case 'crossfader_cut':
        targetXf = Math.sin(t * 11) > 0 ? 0.11 : -0.11;
        break;
      case 'eq_sweep':
        targetXf = Math.sin(t * 2.4) * 0.045;
        break;
      case 'cue_headphones':
        targetXf = -0.045;
        sideSpin = 0.85;
        break;
      case 'drop_build':
        targetXf = 0;
        mainSpin = 1.08 + Math.sin(t * 8) * 0.08;
        sideSpin = 1.08;
        break;
      case 'hype_cut':
        targetXf = Math.sin(t * 14) > 0 ? 0.085 : -0.085;
        mainSpin = 1.15;
        sideSpin = 1.15;
        break;
      case 'nye_burst':
        targetXf = Math.sin(t * 6) * 0.08;
        mainSpin = 1.22;
        sideSpin = 1.22;
        break;
      case 'talk_hand_cue':
        targetXf = 0;
        mainSpin = 0.92;
        sideSpin = 0.92;
        break;
      case 'vinyl_swap':
        targetXf = 0.06;
        break;
      case 'platter_groove':
      default:
        targetXf = Math.sin(t * 1.2) * 0.02;
        break;
    }

    this.crossfaderX += (targetXf - this.crossfaderX) * Math.min(1, dt * 14);
    if (this.crossfader) {
      this.crossfader.position.x = this.crossfaderX;
    }
    if (!this.swapping) {
      this.main.s.spinSpeed += (mainSpin - this.main.s.spinSpeed) * Math.min(1, dt * 10);
    }
    this.side.s.spinSpeed += (sideSpin - this.side.s.spinSpeed) * Math.min(1, dt * 10);
  }

  private updateMixerVu(t: number, L: AudioLevels) {
    const ev = this.actionControl;
    const eqBoost = ev === 'eq_sweep' ? 0.35 + 0.25 * Math.sin(t * 7) : 0;
    const hypeBoost = ev === 'hype_cut' || ev === 'nye_burst' ? 0.42 : ev === 'drop_build' ? 0.28 : 0;
    for (let i = 0; i < 24; i++) {
      const col = i < 12 ? 0 : 1;
      const row = i % 12;
      const scratchBoost = (ev === 'scratch_left' && col === 0) || (ev === 'scratch_right' && col === 1) ? 0.45 : 0;
      const lvl = (col ? L.mid * 1.2 + L.beat * 0.2 : L.bass * 1.1 + L.beat * 0.25) + eqBoost + hypeBoost + scratchBoost;
      const lit = lvl * 12 > row;
      const accent = ev === 'cue_headphones' && col === 1 ? 0x38bdf8 : row > 9 ? 0xff4a3a : row > 6 ? AMBER : BLUE;
      this.tmpColor.setHex(lit ? accent : 0x20242c);
      if (lit) this.tmpColor.multiplyScalar(1.5 + (hypeBoost > 0 ? 0.35 : 0));
      this.mixerVu.setColorAt(i, this.tmpColor);
    }
    if (this.mixerVu.instanceColor) this.mixerVu.instanceColor.needsUpdate = true;
  }

  private updateLights(t: number, L: AudioLevels) {
    const be = this.burst.energy;
    const ev = this.actionControl;
    const hypeLit = ev === 'hype_cut' || ev === 'nye_burst' ? 85 : ev === 'drop_build' ? 45 : 0;
    const blueBias = ev === 'cue_headphones' || ev === 'scratch_left' ? 55 : ev === 'talk_hand_cue' ? 20 : 0;
    const amberBias = ev === 'scratch_right' || ev === 'crossfader_cut' ? 55 : 0;
    this.amberLight.intensity = 38 + L.bass * 60 + L.beat * 25 + be * 220 + hypeLit + amberBias;
    this.blueLight.intensity = 46 + L.mid * 60 + L.beat * 20 + be * 220 + hypeLit + blueBias;
    this.amberLight.position.x = 4.6 + Math.sin(t * 0.5) * 0.5;
    this.blueLight.position.x = -4.6 + Math.cos(t * 0.45) * 0.5;
    this.keyLight.intensity = 1.5 + be * 1.2 + (ev === 'drop_build' ? 0.25 : 0);
    (this.beamL.material as THREE.MeshBasicMaterial).opacity = 0.05 + L.mid * 0.1 + be * 0.25;
    (this.beamR.material as THREE.MeshBasicMaterial).opacity = 0.05 + L.bass * 0.1 + be * 0.25;
    this.beamL.rotation.z = -0.5 + Math.sin(t * 0.6) * 0.12;
    this.beamR.rotation.z = 0.5 + Math.sin(t * 0.55 + 1.5) * 0.12;

    if (this.burst.shockActive) {
      const k = this.burst.shock;
      this.shockRing.scale.setScalar(0.3 + k * 9);
      (this.shockRing.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.85;
    }
  }

  private updateParticles(dt: number) {
    if (!this.particles.visible) return;
    const N = this.pLife.length;
    let alive = 0;
    for (let i = 0; i < N; i++) {
      if (this.pLife[i] <= 0) continue;
      this.pLife[i] -= dt;
      this.pVel[i * 3 + 1] -= 7.5 * dt;
      this.pVel[i * 3] *= 1 - dt * 0.35;
      this.pVel[i * 3 + 2] *= 1 - dt * 0.35;
      this.pPos[i * 3] += this.pVel[i * 3] * dt;
      this.pPos[i * 3 + 1] += this.pVel[i * 3 + 1] * dt;
      this.pPos[i * 3 + 2] += this.pVel[i * 3 + 2] * dt;
      if (this.pLife[i] <= 0 || this.pPos[i * 3 + 1] < -1) {
        this.pLife[i] = 0;
        this.pPos[i * 3 + 1] = -50;
      } else alive++;
    }
    (this.particles.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
    if (!alive) this.particles.visible = false;
  }

  dispose() {
    this.disposed = true;
    this.renderer.setAnimationLoop(null);
    this.ro?.disconnect();
    this.main.dispose();
    this.side.dispose();
    this.concertSet.dispose();
    this.envTarget?.dispose();
    this.pmrem.dispose();
    Object.values(this.tex).forEach((t) => t.dispose());
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
      else mat?.dispose();
    });
    this.renderer.dispose();
    this.renderer.domElement.remove();
    void this.logoReady;
  }
}
