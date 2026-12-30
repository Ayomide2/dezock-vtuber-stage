import * as THREE from 'three';
import { animate, stagger } from 'animejs';
import type { CameraPreset, Track, TrackSource } from './types';
import type { AudioLevels } from './AudioVoiceEngine';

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

// layout (world units, table top is y = 0)
const DECK_X = 1.75;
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

// the VTuber plane lives in world space behind the decks
const VT_Z = -1.8;
const VT_BOTTOM = -1.3;
const VT_HEIGHT = 4.15;

interface CamState {
  px: number;
  py: number;
  pz: number;
  tx: number;
  ty: number;
  tz: number;
  fov: number;
}

const CAMERA_PRESETS: Record<CameraPreset, CamState> = {
  booth_wide: { px: 0, py: 2.3, pz: 8.2, tx: 0, ty: 1.0, tz: 0, fov: 34 },
  turntable_macro: { px: -1.5, py: 2.9, pz: 3.5, tx: -1.75, ty: 0.42, tz: 0.05, fov: 32 },
  host_closeup: { px: 0, py: 2.6, pz: 3.2, tx: 0, ty: 2.45, tz: -1.8, fov: 28 },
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

  // source tag (upright, top)
  ctx.fillStyle = fg;
  ctx.font = font(size * 0.054, 800);
  setLS(`${size * 0.006}px`);
  const tag = source === '1m1_5x_winner' ? '1M1 5X WINNER' : source === 'static' ? '1M1 × TEAM BLUE' : 'PLAYLIST AUTO';
  ctx.fillText(tag, c, size * 0.2);
  setLS('0px');
  // accent bar
  ctx.fillStyle = accent;
  ctx.fillRect(c - size * 0.07, size * 0.245, size * 0.14, size * 0.008);

  if (track) {
    ctx.fillStyle = fg;
    let px = size * 0.115;
    let lines: string[] = [];
    for (; px > size * 0.05; px -= 3) {
      ctx.font = font(px, 800);
      lines = wrapText(ctx, track.title.toUpperCase(), size * 0.66);
      if (lines.length <= 3 && lines.every((l) => ctx.measureText(l).width <= size * 0.68)) break;
    }
    const lh = px * 1.08;
    const total = lines.length * lh;
    let y = size * 0.46 - total / 2 + lh / 2;
    for (const l of lines.slice(0, 3)) {
      ctx.fillText(l, c, y);
      y += lh;
    }
    ctx.fillStyle = sub;
    ctx.font = font(size * 0.05, 600);
    ctx.fillText(track.artist.length > 26 ? `${track.artist.slice(0, 25)}…` : track.artist, c, size * 0.665);
    ctx.font = font(size * 0.04, 700);
    setLS(`${size * 0.004}px`);
    const meta = [track.bpm ? `${Math.round(track.bpm)} BPM` : '', track.genre ?? ''].filter(Boolean).join('  •  ');
    ctx.fillText(meta.toUpperCase(), c, size * 0.745);
    setLS('0px');
  } else {
    ctx.fillStyle = fg;
    ctx.font = font(size * 0.16, 900);
    ctx.fillText('1M1', c, size * 0.5);
    ctx.fillStyle = sub;
    ctx.font = font(size * 0.045, 600);
    ctx.fillText('DEZOCK LIVE', c, size * 0.64);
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
    this.tilt.rotation.x = 0.1;
    this.tilt.position.y = 0.1;

    const obsidian = new THREE.MeshPhysicalMaterial({
      color: 0x17191e,
      roughness: 0.42,
      metalness: 0.55,
      clearcoat: 0.6,
      clearcoatRoughness: 0.35,
    });
    const chrome = new THREE.MeshStandardMaterial({ color: 0xd7dbe3, metalness: 1, roughness: 0.16 });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x2a2d34, metalness: 0.9, roughness: 0.4 });
    const amberMetal = new THREE.MeshStandardMaterial({ color: AMBER, metalness: 0.95, roughness: 0.28 });

    // shadow blob so the plinth sits on the table
    const blob = new THREE.Mesh(
      new THREE.PlaneGeometry(PLINTH_W * 1.5, PLINTH_D * 1.5),
      new THREE.MeshBasicMaterial({ map: tex.softBlob, transparent: true, depthWrite: false }),
    );
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = -0.095;
    this.tilt.add(blob);

    // plinth
    const plinth = new THREE.Mesh(roundedBoxGeometry(PLINTH_W, PLINTH_H, PLINTH_D, 0.12), obsidian);
    this.tilt.add(plinth);
    addEdges(plinth, BLUE, 0.55);
    // plinth top inset plate
    const inset = new THREE.Mesh(
      new THREE.BoxGeometry(PLINTH_W - 0.24, 0.006, PLINTH_D - 0.24),
      new THREE.MeshStandardMaterial({ color: 0x0e1014, metalness: 0.6, roughness: 0.6 }),
    );
    inset.position.y = PLINTH_H + 0.002;
    this.tilt.add(inset);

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
  private ro: ResizeObserver | null = null;
  private clock = new THREE.Clock();
  private swapping = false;
  private swapQueue: Promise<void> = Promise.resolve();
  private playing = true;
  private disposed = false;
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
  private frontLevels: number[] = new Array(40).fill(0);
  private mixerVu: THREE.InstancedMesh;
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
    el.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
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

    // decks + mixer
    this.main = new Deck(this.tex, false);
    this.main.group.position.set(-DECK_X, 0, 0.1);
    this.side = new Deck(this.tex, true);
    this.side.group.position.set(DECK_X, 0, 0.1);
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

    // EQ light columns (instanced LED segments) behind the decks
    const segGeo = new THREE.BoxGeometry(0.15, 0.1, 0.15);
    this.eq = new THREE.InstancedMesh(segGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), EQ_COLS * 2 * EQ_SEGS);
    this.eq.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(EQ_COLS * 2 * EQ_SEGS * 3), 3);
    this.eq.frustumCulled = false;
    this.scene.add(this.eq);
    for (let i = 0; i < EQ_COLS * 2; i++) this.eqPhase.push(Math.random() * 6.28);

    // front LED strip
    this.frontBars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 1, 0.04), new THREE.MeshBasicMaterial({ color: 0xffffff }), 40);
    this.frontBars.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(40 * 3), 3);
    this.frontBars.frustumCulled = false;
    this.scene.add(this.frontBars);

    // volumetric-ish light beams
    const beamMat = (c: number) =>
      new THREE.MeshBasicMaterial({ color: c, alphaMap: this.tex.beam, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const coneGeo = new THREE.ConeGeometry(1.4, 7, 32, 1, true);
    coneGeo.translate(0, -3.5, 0);
    this.beamL = new THREE.Mesh(coneGeo, beamMat(BLUE));
    this.beamL.position.set(-4.4, 6, -2.6);
    this.beamL.rotation.set(0.1, 0, -0.5);
    this.beamR = new THREE.Mesh(coneGeo, beamMat(AMBER));
    this.beamR.position.set(4.4, 6, -2.6);
    this.beamR.rotation.set(0.1, 0, 0.5);
    this.scene.add(this.beamL, this.beamR);

    // blueprint scan bar
    const scanGeo = new THREE.PlaneGeometry(1.9, 0.7);
    scanGeo.rotateY(Math.PI / 2);
    scanGeo.translate(0, 0.28, 0);
    this.scanBar = new THREE.Mesh(
      scanGeo,
      new THREE.MeshBasicMaterial({ map: this.tex.scan, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, opacity: 0.9 }),
    );
    // PlaneGeometry (w along x, h along y) rotated around Y => spans z, with the bright gradient along x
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
    Object.assign(inc.pose, { x: 6.4, y: 1.7, z: -0.6, rx: 0.1, rz: -0.35 });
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
    await tween(old.pose, { y: 0.85, rz: 0.1 }, { duration: 720, ease: 'inOutQuint' });
    hooks.onOldLifted?.();
    const glideOut = tween(old.pose, { x: -6.6, y: 1.5, z: -0.4, rz: 0.45 }, { duration: 1050, ease: 'inOutQuint' });

    // 3) new vinyl arrives as a #DE8435 blueprint, drops on the spindle, scan-line solidifies it
    await wait(380);
    const glideIn = tween(inc.pose, { x: 0, y: 0.85, z: 0, rx: 0, rz: 0 }, { duration: 1150, ease: 'inOutQuint' });
    await Promise.all([glideOut, glideIn]);
    old.group.visible = false;
    await tween(inc.pose, { y: 0 }, { duration: 650, ease: 'inOutQuint' });
    await wait(120);

    const cx = worldCenter();
    this.sweep.x = cx - VINYL_R - 0.08;
    inc.setReveal(this.sweep.x);
    this.scanBar.visible = true;
    inc.fx.glow = 1;
    const glowDown = tween(inc.fx, { glow: 0 }, { duration: 1500, ease: 'inOutQuint' });
    await tween(this.sweep, { x: cx + VINYL_R + 0.08 }, { duration: 1000, ease: 'inOutQuint' });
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
      color: 0xffffff,
      map: this.tex.gradient,
      roughness: 0.6,
      metalness: 0.3,
      clearcoat: 0.3,
      clearcoatRoughness: 0.55,
    });
    const W = 8.8;
    const D = 3.0;
    const top = new THREE.Mesh(roundedBoxGeometry(W, 0.25, D, 0.1, 0.02), mat);
    top.position.y = -0.25;
    g.add(top);
    addEdges(top, AMBER, 0.5);

    const front = new THREE.Mesh(roundedBoxGeometry(W - 0.2, 2.0, 0.14, 0.04, 0.02), mat.clone());
    // rotate so the gradient runs top -> bottom of the panel
    front.geometry.rotateX(Math.PI / 2);
    front.geometry.translate(0, 1.0, 0);
    front.position.set(0, -2.25, D / 2 - 0.12);
    g.add(front);
    addEdges(front, AMBER, 0.4);

    // logo plate
    const logoTex = new THREE.TextureLoader().load('/assets/logo-1m1.png', () => {
      this.logoReady = true;
    });
    logoTex.colorSpace = THREE.SRGBColorSpace;
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.57), new THREE.MeshBasicMaterial({ map: logoTex, transparent: true }));
    plate.position.set(0, -0.60, D / 2 - 0.045);
    g.add(plate);
    const plateFrame = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1.1, 0.9, 0.01)),
      new THREE.LineBasicMaterial({ color: AMBER, transparent: true, opacity: 0.45 }),
    );
    plateFrame.position.copy(plate.position);
    g.add(plateFrame);

    // rear riser rail (gives depth between the decks and the VTuber plane)
    const rail = new THREE.Mesh(new THREE.BoxGeometry(W - 0.4, 0.05, 0.08), new THREE.MeshStandardMaterial({ color: 0x23262d, metalness: 0.9, roughness: 0.35 }));
    rail.position.set(0, 0.025, -D / 2 + 0.2);
    g.add(rail);
    const railGlow = new THREE.Mesh(new THREE.BoxGeometry(W - 0.6, 0.008, 0.012), new THREE.MeshBasicMaterial({ color: BLUE }));
    railGlow.position.set(0, 0.054, -D / 2 + 0.24);
    g.add(railGlow);

    // pillar bases for the EQ columns
    for (const sx of [-1, 1]) {
      const base = new THREE.Mesh(roundedBoxGeometry(1.9, 0.18, 0.55, 0.05, 0.015), new THREE.MeshStandardMaterial({ color: 0x15171b, metalness: 0.7, roughness: 0.45 }));
      base.position.set(sx * 3.3, 0, -1.1);
      g.add(base);
      addEdges(base, sx < 0 ? BLUE : AMBER, 0.6);
    }
    return g;
  }

  private buildMixer(): THREE.InstancedMesh {
    const g = new THREE.Group();
    g.position.set(0, 0, 0.1);
    const body = new THREE.Mesh(
      roundedBoxGeometry(1.0, 0.2, 1.7, 0.08),
      new THREE.MeshPhysicalMaterial({ color: 0x14161b, roughness: 0.4, metalness: 0.6, clearcoat: 0.5, clearcoatRoughness: 0.4 }),
    );
    g.add(body);
    addEdges(body, AMBER, 0.55);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.006, 1.6), new THREE.MeshStandardMaterial({ color: 0x0b0c0f, metalness: 0.5, roughness: 0.6 }));
    plate.position.y = 0.202;
    g.add(plate);
    const chrome = new THREE.MeshStandardMaterial({ color: 0xcfd3db, metalness: 1, roughness: 0.2 });
    const knobMat = new THREE.MeshStandardMaterial({ color: 0x1d2027, metalness: 0.8, roughness: 0.3 });
    // EQ knob grid
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 2; c++) {
        const k = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.05, 20), knobMat);
        k.position.set(-0.22 + c * 0.44, 0.23, -0.62 + r * 0.17);
        g.add(k);
        const tick = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.01, 0.04), new THREE.MeshBasicMaterial({ color: r % 2 ? AMBER : BLUE }));
        tick.position.set(k.position.x, 0.256, k.position.z - 0.02);
        g.add(tick);
      }
    }
    // channel faders
    for (const fx of [-0.22, 0.22]) {
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.006, 0.4), new THREE.MeshBasicMaterial({ color: 0x050506 }));
      slot.position.set(fx, 0.206, 0.28);
      g.add(slot);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.06), chrome);
      cap.position.set(fx, 0.222, 0.2 + (fx > 0 ? 0.08 : -0.02));
      g.add(cap);
    }
    // crossfader
    const xf = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.03, 0.06), chrome);
    xf.position.set(0, 0.22, 0.7);
    g.add(xf);
    // VU meter strip (instanced, driven by levels)
    const vu = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.012, 0.04), new THREE.MeshBasicMaterial({ color: 0xffffff }), 24);
    vu.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(24 * 3), 3);
    for (let i = 0; i < 24; i++) {
      const col = i < 12 ? 0 : 1;
      const row = i % 12;
      this.tmpMat.makeTranslation(-0.43 + col * 0.86, 0.211, -0.7 + row * 0.1);
      vu.setMatrixAt(i, this.tmpMat);
      vu.setColorAt(i, this.tmpColor.setHex(0x222630));
    }
    g.add(vu);
    this.scene.add(g);
    return vu;
  }

  // ───────────── frame loop ─────────────

  private resize() {
    const w = Math.max(2, this.host.clientWidth);
    const h = Math.max(2, this.host.clientHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private applyCamera(t = 0, beat = 0) {
    const c = this.cam;
    const sway = this.preset === 'booth_wide' ? 1 : 0.35;
    this.camera.fov = c.fov - beat * 0.35;
    this.camera.position.set(c.px + Math.sin(t * 0.31) * 0.16 * sway, c.py + Math.sin(t * 0.23 + 1) * 0.06 * sway, c.pz + Math.cos(t * 0.27) * 0.1 * sway);
    this.camera.lookAt(c.tx, c.ty, c.tz);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld(true);
  }

  private frame() {
    if (this.disposed) return;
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

    this.updateEq(t, L);
    this.updateLights(t, L);
    this.updateParticles(dt);
    this.updateMixerVu(L);

    this.applyCamera(t, L.beat * 0.6);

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

    // front LED strip
    for (let i = 0; i < 40; i++) {
      const k = i / 39;
      const mirror = Math.abs(k - 0.5) * 2; // 0 center .. 1 edges
      const energy = L.bass * (1 - mirror) * 1.2 + L.mid * (0.3 + mirror * 0.6) + L.high * mirror * 0.4;
      const target = Math.min(1, 0.05 + energy * (0.75 + 0.25 * Math.sin(t * 4 + i * 0.7)) + be);
      this.frontLevels[i] += (target - this.frontLevels[i]) * 0.35;
      const h = 0.04 + this.frontLevels[i] * 0.5;
      const x = -4.0 + k * 8.0;
      const skip = Math.abs(x) < 0.8;
      this.tmpMat.makeScale(1, skip ? 0.0001 : h, 1).setPosition(x, -0.42 - 0.2 + h / 2 - 0.05, 1.5 - 0.02);
      this.frontBars.setMatrixAt(i, this.tmpMat);
      this.tmpColor.setHex(BLUE).lerp(this.tmpColorB(AMBER), Math.min(1, this.frontLevels[i] * 1.3)).multiplyScalar(1.4);
      this.frontBars.setColorAt(i, this.tmpColor);
    }
    this.frontBars.instanceMatrix.needsUpdate = true;
    if (this.frontBars.instanceColor) this.frontBars.instanceColor.needsUpdate = true;
  }

  private tmpColorBObj = new THREE.Color();
  private tmpColorB(hex: number) {
    return this.tmpColorBObj.setHex(hex);
  }

  private updateMixerVu(L: AudioLevels) {
    for (let i = 0; i < 24; i++) {
      const col = i < 12 ? 0 : 1;
      const row = i % 12;
      const lvl = col ? L.mid * 1.2 + L.beat * 0.2 : L.bass * 1.1 + L.beat * 0.25;
      const lit = lvl * 12 > row;
      this.tmpColor.setHex(lit ? (row > 9 ? 0xff4a3a : row > 6 ? AMBER : BLUE) : 0x20242c);
      if (lit) this.tmpColor.multiplyScalar(1.5);
      this.mixerVu.setColorAt(i, this.tmpColor);
    }
    if (this.mixerVu.instanceColor) this.mixerVu.instanceColor.needsUpdate = true;
  }

  private updateLights(t: number, L: AudioLevels) {
    const be = this.burst.energy;
    this.amberLight.intensity = 38 + L.bass * 60 + L.beat * 25 + be * 220;
    this.blueLight.intensity = 46 + L.mid * 60 + L.beat * 20 + be * 220;
    this.amberLight.position.x = 4.6 + Math.sin(t * 0.5) * 0.5;
    this.blueLight.position.x = -4.6 + Math.cos(t * 0.45) * 0.5;
    this.keyLight.intensity = 1.5 + be * 1.2;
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
