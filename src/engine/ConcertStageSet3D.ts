import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { animate, stagger } from 'animejs';
import type { AudioLevels } from './AudioVoiceEngine';

/**
 * ConcertStageSet3D
 * -----------------
 * Modular 3D concert stage environment inspired by the stylized Sketchfab reference
 * (`IMG_2288`–`IMG_2291`) adapted to the 1M1 Spider-Verse dark palette:
 *   - Overhead triangulated steel truss rig + vertical corner towers
 *   - 6 moving-head spotlight fixtures with anime.js-sweeping volumetric beams
 *   - Marquee pentagon bulbs (upper arch + angled wing flanks) pulsing via anime.js stagger
 *   - Angled magenta/cyan wing panels with circuit-trace CanvasTextures & neon trim
 *   - Wide center-stage LED screen with live beat-reactive pulsing waveform visualizer
 *     rendered on a perspective-synced rear 2D canvas (z-index: 0, BEHIND .vt-layer z-index: 1)
 *     so the Kitsune DJ avatar is NEVER occluded while preserving true 3D camera parallax
 *   - Elevated stepped stage platform (obsidian + magenta/amber beveled accents)
 *   - Left/right PA speaker stacks on stands + mid-stage riser speakers + floor monitors
 *   - Low-poly stage props (compact keytar/synth on X-stand + outer crowd barricades)
 *   - Animated dancefloor tiles pulsing gently with the beat via anime.js (animate + stagger)
 *   - Optional GLTFLoader hook for Cloudflare R2 `.glb` stage assets with procedural fallbacks
 */

// 1M1 Spider-Verse concert palette
const COL_OBSIDIAN = 0x151124;
const COL_DARK_PLUM = 0x24173a;
const COL_TRUSS = 0x3b3556;
const COL_MAGENTA = 0xec4899;
const COL_HOT_PINK = 0xe83f96;
const COL_CYAN = 0x38bdf8;
const COL_AMBER = 0xde8435;
const COL_WARM_BULB = 0xffe8b5;
const COL_SPEAKER_CAB = 0x1d262b;
const COL_INK = 0x07060d;

// Stage vertical datum (DJ booth tabletop is y = 0)
export const STAGE_DECK_Y = -0.78;
export const FLOOR_Y = -1.16;
const NYE_TARGET_MS = Date.parse('2027-01-01T05:00:00Z');

// 7-segment bitmask map (a, b, c, d, e, f, g)
const SEG_MAP: Record<string, string> = {
  '0': 'abcdef',
  '1': 'bc',
  '2': 'abdeg',
  '3': 'abcdg',
  '4': 'bcfg',
  '5': 'acdfg',
  '6': 'acdefg',
  '7': 'abc',
  '8': 'abcdefg',
  '9': 'abcdfg',
};

function drawSevenSegDigit(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  ch: string,
  litColor: string,
  ghostColor: string,
  coreColor: string,
) {
  const on = SEG_MAP[ch] ?? '';
  const t = Math.max(4, w * 0.17);
  const gap = Math.max(2, t * 0.35);
  const half = h / 2;

  const rects: Record<string, [number, number, number, number]> = {
    a: [x + gap, y, w - gap * 2, t],
    b: [x + w - t, y + gap, t, half - gap * 1.4],
    c: [x + w - t, y + half + gap * 0.4, t, half - gap * 1.4],
    d: [x + gap, y + h - t, w - gap * 2, t],
    e: [x, y + half + gap * 0.4, t, half - gap * 1.4],
    f: [x, y + gap, t, half - gap * 1.4],
    g: [x + gap, y + half - t / 2, w - gap * 2, t],
  };

  for (const seg of ['a', 'b', 'c', 'd', 'e', 'f', 'g']) {
    const [rx, ry, rw, rh] = rects[seg];
    const lit = on.includes(seg);
    ctx.save();
    if (lit) {
      ctx.shadowColor = litColor;
      ctx.shadowBlur = 16;
      ctx.fillStyle = litColor;
      ctx.beginPath();
      ctx.roundRect(rx, ry, rw, rh, t * 0.45);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = coreColor;
      ctx.beginPath();
      ctx.roundRect(rx + 1.5, ry + 1.5, Math.max(2, rw - 3), Math.max(2, rh - 3), t * 0.35);
      ctx.fill();
    } else {
      ctx.fillStyle = ghostColor;
      ctx.beginPath();
      ctx.roundRect(rx, ry, rw, rh, t * 0.45);
      ctx.fill();
    }
    ctx.restore();
  }
}

function formatCountdown(nowMs: number): { text: string; isZero: boolean } {
  const diff = Math.max(0, NYE_TARGET_MS - nowMs);
  if (diff <= 0) return { text: '2027', isZero: true };
  const totalSec = Math.floor(diff / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return { text: `${pad(hrs)}:${pad(mins)}:${pad(secs)}`, isZero: false };
}

interface BulbHandle {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  state: { pulse: number };
}

interface SpotHandle {
  yoke: THREE.Group;
  beam: THREE.Mesh;
  beamMat: THREE.MeshBasicMaterial;
  lensMat: THREE.MeshBasicMaterial;
  baseYaw: number;
  basePitch: number;
  state: { yawOffset: number; pitchOffset: number };
  color: THREE.Color;
}

interface FloorTileHandle {
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  edgeMat: THREE.LineBasicMaterial;
  baseY: number;
  state: { lift: number; glow: number };
}

interface AnimHandle {
  cancel?: () => void;
  pause?: () => void;
}

function addInkEdges(mesh: THREE.Mesh, color: number, opacity: number, threshold = 32) {
  const e = new THREE.LineSegments(
    new THREE.EdgesGeometry(mesh.geometry, threshold),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }),
  );
  mesh.add(e);
  return e;
}

function makeRoundedSlab(w: number, h: number, d: number, r = 0.04, bevel = 0.012): THREE.BufferGeometry {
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
    depth: Math.max(0.01, h - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    curveSegments: 4,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, bevel, 0);
  return g;
}

/** High-contrast stylized magenta/pink/cyan wing panel texture matching IMG_2288–IMG_2291. */
function makeWingPanelTexture(flipX: boolean): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  if (flipX) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#c026d3');
  grad.addColorStop(0.5, '#ec4899');
  grad.addColorStop(1, '#7e22ce');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle dark diagonal facets
  ctx.fillStyle = 'rgba(20, 12, 36, 0.28)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w * 0.65, 0);
  ctx.lineTo(w * 0.22, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Inner hot-pink geometric frame
  ctx.strokeStyle = 'rgba(255, 220, 240, 0.85)';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 22, w - 36, h - 44);

  // Angled magenta & electric cyan circuit-trace lines
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(w * 0.14, h * 0.18);
  ctx.lineTo(w * 0.52, h * 0.18);
  ctx.lineTo(w * 0.52, h * 0.44);
  ctx.lineTo(w * 0.82, h * 0.44);
  ctx.lineTo(w * 0.82, h * 0.82);
  ctx.stroke();

  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(w * 0.2, h * 0.62);
  ctx.lineTo(w * 0.62, h * 0.62);
  ctx.lineTo(w * 0.62, h * 0.9);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeSoftConeAlphaTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, 'rgba(255,255,255,0.92)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.34)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 16, 128);
  return new THREE.CanvasTexture(c);
}

/** Build a triangulated cross-braced steel truss bar along the X axis (centered at origin). */
function buildTrussBeam(length: number, width: number, height: number, mat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const r = 0.022;
  const segs = Math.max(4, Math.round(length / 0.46));
  const step = length / segs;

  // 4 longitudinal chords
  const chordGeo = new THREE.BoxGeometry(length, r * 2, r * 2);
  for (const [cy, cz] of [
    [-height / 2, -width / 2],
    [-height / 2, width / 2],
    [height / 2, -width / 2],
    [height / 2, width / 2],
  ]) {
    const chord = new THREE.Mesh(chordGeo, mat);
    chord.position.set(0, cy, cz);
    g.add(chord);
  }

  // Front & rear zig-zag diagonal webbing + vertical struts
  const diagLen = Math.hypot(step, height);
  const diagGeo = new THREE.BoxGeometry(diagLen, r * 1.35, r * 1.35);
  const strutGeo = new THREE.BoxGeometry(r * 1.35, height, r * 1.35);
  const crossGeo = new THREE.BoxGeometry(r * 1.35, r * 1.35, width);
  const angle = Math.atan2(height, step);

  for (let i = 0; i < segs; i++) {
    const x0 = -length / 2 + i * step;
    const xm = x0 + step * 0.5;
    const dir = i % 2 === 0 ? 1 : -1;

    for (const cz of [-width / 2, width / 2]) {
      const diag = new THREE.Mesh(diagGeo, mat);
      diag.position.set(xm, 0, cz);
      diag.rotation.z = dir * angle;
      g.add(diag);

      if (i % 2 === 0 || i === 0) {
        const strut = new THREE.Mesh(strutGeo, mat);
        strut.position.set(x0, 0, cz);
        g.add(strut);
      }
    }

    if (i % 2 === 0) {
      const cTop = new THREE.Mesh(crossGeo, mat);
      cTop.position.set(x0, height / 2, 0);
      const cBot = new THREE.Mesh(crossGeo, mat);
      cBot.position.set(x0, -height / 2, 0);
      g.add(cTop, cBot);
    }
  }

  // End vertical caps
  for (const cz of [-width / 2, width / 2]) {
    const end = new THREE.Mesh(strutGeo, mat);
    end.position.set(length / 2, 0, cz);
    g.add(end);
  }

  return g;
}

/** Build a stylized PA speaker cabinet with dual octagonal/hex woofer cones (matching IMG_2288–IMG_2291). */
function buildSpeakerCabinet(w: number, h: number, d: number, cabMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cabMat);
  body.position.y = h / 2;
  g.add(body);
  addInkEdges(body, COL_INK, 0.9, 30);

  const rimMat = new THREE.MeshStandardMaterial({ color: 0xbac4cf, metalness: 0.65, roughness: 0.3 });
  const coneMat = new THREE.MeshStandardMaterial({ color: 0x0f1419, metalness: 0.2, roughness: 0.85 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x3b4852, metalness: 0.45, roughness: 0.4 });

  const woofers = [
    { y: h * 0.66, r: w * 0.32 },
    { y: h * 0.28, r: w * 0.24 },
  ];
  for (const wf of woofers) {
    const surround = new THREE.Mesh(new THREE.TorusGeometry(wf.r, wf.r * 0.14, 6, 8), rimMat);
    surround.position.set(0, wf.y, d / 2 + 0.01);
    g.add(surround);

    const cone = new THREE.Mesh(new THREE.CylinderGeometry(wf.r * 0.92, wf.r * 0.45, 0.05, 8), coneMat);
    cone.rotation.x = Math.PI / 2;
    cone.position.set(0, wf.y, d / 2 - 0.01);
    g.add(cone);

    const dust = new THREE.Mesh(new THREE.SphereGeometry(wf.r * 0.34, 8, 6), capMat);
    dust.scale.set(1, 1, 0.45);
    dust.position.set(0, wf.y, d / 2 + 0.02);
    g.add(dust);
  }

  // Cyan power indicator LED
  const led = new THREE.Mesh(new THREE.CircleGeometry(w * 0.055, 8), new THREE.MeshBasicMaterial({ color: COL_CYAN }));
  led.position.set(0, h * 0.08, d / 2 + 0.012);
  g.add(led);

  return g;
}

/** Build an angled wedge floor monitor cabinet resting on y = 0. */
function buildFloorMonitor(cabMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(-0.24, 0);
  shape.lineTo(0.24, 0);
  shape.lineTo(0.18, 0.28);
  shape.lineTo(-0.14, 0.31);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.54, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1 });
  geo.rotateY(Math.PI / 2);
  geo.translate(-0.27, 0.01, 0);
  const body = new THREE.Mesh(geo, cabMat);
  g.add(body);
  addInkEdges(body, COL_INK, 0.92, 28);

  // Subtle amber accent bar across the front lip
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.016, 0.016), new THREE.MeshBasicMaterial({ color: COL_AMBER }));
  strip.position.set(0, 0.045, 0.245);
  g.add(strip);
  return g;
}

/** Build a compact stylized synth/keyboard on an X-stand (left deck prop from IMG_2288). */
function buildKeytarStand(): THREE.Group {
  const g = new THREE.Group();
  const legMat = new THREE.MeshStandardMaterial({ color: 0x646e82, metalness: 0.72, roughness: 0.38 });
  const legGeo = new THREE.BoxGeometry(0.032, 0.82, 0.032);
  for (const sx of [-0.26, 0.26]) {
    const l1 = new THREE.Mesh(legGeo, legMat);
    l1.position.set(sx, 0.34, 0);
    l1.rotation.x = 0.48;
    const l2 = new THREE.Mesh(legGeo, legMat);
    l2.position.set(sx, 0.34, 0);
    l2.rotation.x = -0.48;
    g.add(l1, l2);
  }
  const body = new THREE.Mesh(
    makeRoundedSlab(0.86, 0.075, 0.32, 0.02, 0.008),
    new THREE.MeshStandardMaterial({ color: 0x161c22, metalness: 0.5, roughness: 0.45 }),
  );
  body.position.y = 0.66;
  g.add(body);
  addInkEdges(body, COL_INK, 0.9, 30);

  // Warm gold/amber trim matching IMG_2288 keybed
  const keys = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.028, 0.14),
    new THREE.MeshStandardMaterial({ color: 0xf4c65d, roughness: 0.4, metalness: 0.1, emissive: 0x5c3c0e, emissiveIntensity: 0.25 }),
  );
  keys.position.set(0, 0.715, 0.075);
  g.add(keys);

  return g;
}

/** Build a compact crowd barricade rail placed at far stage flanks. */
function buildBarricade(mat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.04, 0.04), mat);
  top.position.y = 0.68;
  const bot = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.04, 0.04), mat);
  bot.position.y = 0.16;
  g.add(top, bot);
  for (let i = 0; i < 6; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.54, 0.032), mat);
    bar.position.set(-0.42 + i * 0.168, 0.42, 0);
    g.add(bar);
  }
  for (const fx of [-0.42, 0.42]) {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.34), mat);
    foot.position.set(fx, 0.02, 0);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.04), mat);
    leg.position.set(fx, 0.09, 0);
    g.add(foot, leg);
  }
  return g;
}

export class ConcertStageSet3D {
  readonly group = new THREE.Group();

  private readonly host: HTMLElement;
  private readonly rearCanvas: HTMLCanvasElement | null = null;
  private readonly rearCtx: CanvasRenderingContext2D | null = null;
  private readonly bulbs: BulbHandle[] = [];
  private readonly spots: SpotHandle[] = [];
  private readonly tiles: FloorTileHandle[] = [];
  private readonly anims: AnimHandle[] = [];
  private readonly extraTextures: THREE.Texture[] = [];
  private readonly waveLevels = new Float32Array(21);
  private readonly tmpV = new THREE.Vector3();
  private readonly gltfLoader = new GLTFLoader();
  private readonly optionalPropRoot = new THREE.Group();
  private readonly countdownCanvas = document.createElement('canvas');
  private readonly countdownCtx: CanvasRenderingContext2D;
  private readonly countdownTex: THREE.CanvasTexture;
  private lastCountdownText = '';
  private disposed = false;

  // Rear LED screen world-space quad (sits BEHIND VT_Z = -0.85 so avatar stays cleanly in front)
  private static readonly SCREEN_Z = -1.95;
  private static readonly SCREEN_HALF_W = 2.68;
  private static readonly SCREEN_Y0 = -0.64;
  private static readonly SCREEN_Y1 = 2.74;

  constructor(host: HTMLElement) {
    this.host = host;

    this.countdownCanvas.width = 768;
    this.countdownCanvas.height = 176;
    this.countdownCtx = this.countdownCanvas.getContext('2d')!;
    this.countdownTex = new THREE.CanvasTexture(this.countdownCanvas);
    this.countdownTex.colorSpace = THREE.SRGBColorSpace;
    this.countdownTex.anisotropy = 8;
    this.extraTextures.push(this.countdownTex);

    // 1. Insert a perspective-synced rear 2D canvas BEHIND .vt-layer (z-index: 0)
    //    so the wide center-stage LED screen & stepped dark backdrop NEVER occlude the Kitsune avatar.
    const parent = host.parentElement;
    if (parent) {
      const c = document.createElement('canvas');
      c.className = 'concert-led-rear';
      c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;z-index:0;pointer-events:none;';
      const vtLayer = parent.querySelector('.vt-layer');
      if (vtLayer) {
        parent.insertBefore(c, vtLayer);
      } else {
        parent.insertBefore(c, parent.firstChild);
      }
      this.rearCanvas = c;
      this.rearCtx = c.getContext('2d');
      this.resizeRearCanvas();
    }

    // 2. Build modular 3D stage architecture in Three.js
    const trussMat = new THREE.MeshStandardMaterial({ color: COL_TRUSS, metalness: 0.72, roughness: 0.42 });
    const deckMat = new THREE.MeshPhysicalMaterial({ color: COL_OBSIDIAN, roughness: 0.48, metalness: 0.32, clearcoat: 0.28, clearcoatRoughness: 0.55 });
    const trimMagenta = new THREE.MeshStandardMaterial({ color: COL_MAGENTA, roughness: 0.34, metalness: 0.2, emissive: COL_MAGENTA, emissiveIntensity: 0.35 });
    const trimAmber = new THREE.MeshStandardMaterial({ color: 0xe69e7a, roughness: 0.45, metalness: 0.15, emissive: COL_AMBER, emissiveIntensity: 0.16 });
    const cabMat = new THREE.MeshStandardMaterial({ color: COL_SPEAKER_CAB, metalness: 0.42, roughness: 0.52 });

    this.buildSteppedPlatform(deckMat, trimMagenta, trimAmber);
    this.buildDancefloorTiles();
    this.buildTrussRig(trussMat);
    this.buildCountdownScoreboard(trussMat);
    this.buildWingPanels();
    this.buildMarqueeBulbs();
    this.buildSpotlights();
    this.buildSpeakersAndProps(cabMat, trussMat);

    this.group.add(this.optionalPropRoot);
    this.drawCountdownTexture(Date.now());

    // 3. Kick off anime.js choreography loops (sweeping beams, marquee bulbs, pulsing floor tiles)
    this.startAnimeLoops();
  }

  private buildSteppedPlatform(deckMat: THREE.Material, trimMagenta: THREE.Material, trimAmber: THREE.Material) {
    const plat = new THREE.Group();

    // Main center stage deck (top surface sits at STAGE_DECK_Y = -0.78)
    const deckH = 0.22;
    const deck = new THREE.Mesh(makeRoundedSlab(7.4, deckH, 3.9, 0.08, 0.014), deckMat);
    deck.position.set(0, STAGE_DECK_Y - deckH, -0.35);
    plat.add(deck);
    addInkEdges(deck, COL_INK, 0.9, 32);

    // Warm rose-amber beveled top lip across the front edge (matching IMG_2288 stage top)
    const topLip = new THREE.Mesh(new THREE.BoxGeometry(7.32, 0.042, 0.12), trimAmber);
    topLip.position.set(0, STAGE_DECK_Y - 0.018, 1.56);
    plat.add(topLip);

    // Glowing magenta front fascia strip
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(7.16, 0.16, 0.09), trimMagenta);
    fascia.position.set(0, STAGE_DECK_Y - 0.13, 1.55);
    plat.add(fascia);

    // Lower dark obsidian plinth base down to FLOOR_Y = -1.16
    const subH = STAGE_DECK_Y - deckH - FLOOR_Y;
    const subBase = new THREE.Mesh(new THREE.BoxGeometry(6.72, Math.max(0.14, subH), 3.4), new THREE.MeshStandardMaterial({ color: 0x181029, roughness: 0.72, metalness: 0.2 }));
    subBase.position.set(0, FLOOR_Y + Math.max(0.14, subH) / 2, -0.35);
    plat.add(subBase);
    addInkEdges(subBase, COL_INK, 0.85, 35);

    // Left & right 3-tier stepped side risers (matching IMG_2288–IMG_2291)
    for (const side of [-1, 1]) {
      const tiers = [
        { yTop: STAGE_DECK_Y + 0.14, w: 1.55, d: 2.0, z: -0.95 },
        { yTop: STAGE_DECK_Y + 0.0, w: 1.55, d: 2.15, z: 0.15 },
        { yTop: STAGE_DECK_Y - 0.14, w: 1.55, d: 1.55, z: 0.92 },
      ];
      for (const tier of tiers) {
        const h = tier.yTop - FLOOR_Y;
        const step = new THREE.Mesh(new THREE.BoxGeometry(tier.w, h, tier.d), new THREE.MeshStandardMaterial({ color: COL_DARK_PLUM, roughness: 0.58, metalness: 0.22 }));
        step.position.set(side * 4.2, FLOOR_Y + h / 2, tier.z);
        plat.add(step);
        addInkEdges(step, COL_INK, 0.88, 30);

        const cap = new THREE.Mesh(new THREE.BoxGeometry(tier.w + 0.05, 0.036, tier.d + 0.05), trimAmber);
        cap.position.set(side * 4.2, tier.yTop - 0.016, tier.z);
        plat.add(cap);

        const strip = new THREE.Mesh(new THREE.BoxGeometry(tier.w + 0.02, 0.04, 0.04), trimMagenta);
        strip.position.set(side * 4.2, tier.yTop - 0.06, tier.z + tier.d / 2 + 0.008);
        plat.add(strip);
      }
    }

    this.group.add(plat);
  }

  private buildDancefloorTiles() {
    const tileGroup = new THREE.Group();
    // Curated sparse checkerboard pattern matching IMG_2288–IMG_2291 in front of the stage deck
    const layout: Array<[number, number, number]> = [
      // [col (-4..4), row (0..2), accentIndex (0=plum, 1=obsidian, 2=magenta, 3=cyan)]
      [-4, 0, 0], [-3, 0, 1], [-1, 0, 2], [0, 0, 1], [1, 0, 0], [3, 0, 1], [4, 0, 2],
      [-4, 1, 1], [-2, 1, 2], [-1, 1, 0], [1, 1, 3], [2, 1, 0], [4, 1, 1],
      [-3, 2, 0], [-2, 2, 1], [0, 2, 2], [2, 2, 1], [3, 2, 0],
    ];
    const tileW = 0.92;
    const tileD = 0.86;
    const tileH = 0.038;
    const geo = new THREE.BoxGeometry(tileW, tileH, tileD);
    const edgeGeo = new THREE.EdgesGeometry(geo);

    const baseColors = [0x351e4c, 0x1b1730, 0x4c1d52, 0x1b2742];
    const edgeColors = [COL_MAGENTA, COL_CYAN, COL_AMBER, COL_CYAN];

    for (const [col, row, accent] of layout) {
      const mat = new THREE.MeshStandardMaterial({
        color: baseColors[accent],
        roughness: 0.42,
        metalness: 0.35,
        emissive: edgeColors[accent],
        emissiveIntensity: 0.14,
      });
      const mesh = new THREE.Mesh(geo, mat);
      const x = col * 1.08;
      const z = 2.02 + row * 0.98;
      mesh.position.set(x, FLOOR_Y + tileH / 2, z);

      const edgeMat = new THREE.LineBasicMaterial({ color: edgeColors[accent], transparent: true, opacity: 0.55 });
      mesh.add(new THREE.LineSegments(edgeGeo, edgeMat));

      tileGroup.add(mesh);
      this.tiles.push({ mesh, mat, edgeMat, baseY: FLOOR_Y + tileH / 2, state: { lift: 0, glow: 0.14 } });
    }

    this.group.add(tileGroup);
  }

  private buildTrussRig(trussMat: THREE.Material) {
    const rig = new THREE.Group();

    // Front horizontal truss beam (frames top of booth_wide with clear room for countdown scoreboard)
    const frontBeam = buildTrussBeam(11.8, 0.32, 0.34, trussMat);
    frontBeam.position.set(0, 3.26, 0.35);
    rig.add(frontBeam);

    // Rear horizontal truss beam
    const rearBeam = buildTrussBeam(11.8, 0.32, 0.34, trussMat);
    rearBeam.position.set(0, 3.34, -1.78);
    rig.add(rearBeam);

    // Side cross beams linking front & rear
    for (const sx of [-5.2, 5.2]) {
      const sideBeam = buildTrussBeam(2.2, 0.3, 0.32, trussMat);
      sideBeam.rotation.y = Math.PI / 2;
      sideBeam.position.set(sx, 3.3, -0.72);
      rig.add(sideBeam);
    }

    // Vertical rear corner truss towers descending to dancefloor
    const towerH = 3.34 - FLOOR_Y;
    for (const sx of [-5.2, 5.2]) {
      const tower = buildTrussBeam(towerH, 0.32, 0.32, trussMat);
      tower.rotation.z = Math.PI / 2;
      tower.position.set(sx, FLOOR_Y + towerH / 2, -1.78);
      rig.add(tower);
    }

    // Outer front vertical truss legs (framed nicely on far edges of booth_wide)
    const frontH = 3.26 - FLOOR_Y;
    for (const sx of [-5.72, 5.72]) {
      const leg = buildTrussBeam(frontH, 0.28, 0.28, trussMat);
      leg.rotation.z = Math.PI / 2;
      leg.position.set(sx, FLOOR_Y + frontH / 2, 0.35);
      rig.add(leg);
    }

    this.group.add(rig);
  }

  /**
   * Physical truss-mounted red 7-segment LED countdown scoreboard (`NYE 2027 • EST MIDNIGHT`)
   * bolted to the front overhead truss beam so it is ALWAYS prominently visible and unoccluded
   * above the Kitsune DJ avatar in `booth_wide`.
   */
  private buildCountdownScoreboard(trussMat: THREE.Material) {
    const sb = new THREE.Group();
    // Mount cleanly IN FRONT of front truss beam (beam center z=0.35, width=0.32 -> front face z=0.51)
    sb.position.set(0, 2.98, 0.58);

    const W = 2.52;
    const H = 0.58;
    const D = 0.12;

    // Clamps & hanger struts bolted back/up to front truss beam
    for (const sx of [-0.92, 0.92]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.24), trussMat);
      strut.position.set(sx, H / 2 + 0.08, -0.16);
      sb.add(strut);
    }

    // Matte-obsidian hardware casing (BoxGeometry avoids any rotateX height/depth swap)
    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(W + 0.08, H + 0.08, D),
      new THREE.MeshStandardMaterial({ color: 0x0b0e16, metalness: 0.7, roughness: 0.32 }),
    );
    housing.position.set(0, 0, 0);
    sb.add(housing);
    addInkEdges(housing, COL_INK, 0.95, 28);
    addInkEdges(housing, 0xff4229, 0.72, 42);

    // Front glowing 7-segment LED display plane (100% unoccluded)
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(W, H),
      new THREE.MeshBasicMaterial({ map: this.countdownTex }),
    );
    face.position.set(0, 0, D / 2 + 0.012);
    sb.add(face);

    this.group.add(sb);
  }

  private drawCountdownTexture(nowMs: number) {
    const { text, isZero } = formatCountdown(nowMs);
    const key = `${text}:${isZero ? 1 : 0}`;
    if (key === this.lastCountdownText) return;
    this.lastCountdownText = key;

    const ctx = this.countdownCtx;
    const w = this.countdownCanvas.width;
    const h = this.countdownCanvas.height;
    ctx.clearRect(0, 0, w, h);

    // Dark recessed bezel background
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#141926');
    bg.addColorStop(0.25, '#090c14');
    bg.addColorStop(1, '#06080d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Header engraved strip
    const headerH = 38;
    ctx.fillStyle = '#0d121d';
    ctx.fillRect(10, 8, w - 20, headerH - 6);
    ctx.strokeStyle = 'rgba(255, 92, 66, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 8, w - 20, headerH - 6);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 18px "Inter","Helvetica Neue",Arial,sans-serif';
    ctx.fillStyle = isZero ? '#ffd285' : '#f1f5f9';
    ctx.fillText(
      isZero ? 'HAPPY NEW YEAR  •  1M1 STORIES LIVE' : 'NYE 2027  •  EST MIDNIGHT  •  NYC / TOR',
      w / 2,
      8 + (headerH - 6) / 2 + 1,
    );

    // 7-segment cells
    const chars = text.split('');
    const innerX = 18;
    const innerY = headerH + 14;
    const innerW = w - 36;
    const innerH = h - headerH - 28;
    const gap = 8;
    const weights = chars.map((ch) => (ch === ':' ? 0.42 : 1));
    const totalW = weights.reduce((a, b) => a + b, 0);
    const availW = innerW - gap * (chars.length - 1);

    const litColor = isZero ? '#ffb84d' : '#ff4229';
    const coreColor = isZero ? '#fff7e0' : '#ffd2b3';
    const ghostColor = isZero ? 'rgba(255, 184, 77, 0.1)' : 'rgba(255, 66, 41, 0.1)';

    let cursorX = innerX;
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      const cellW = (weights[i] / totalW) * availW;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
      ctx.beginPath();
      ctx.roundRect(cursorX, innerY, cellW, innerH, 6);
      ctx.fill();

      if (ch === ':') {
        const dotR = Math.max(5, cellW * 0.22);
        ctx.save();
        ctx.shadowColor = litColor;
        ctx.shadowBlur = 14;
        ctx.fillStyle = litColor;
        for (const dy of [0.33, 0.67]) {
          ctx.beginPath();
          ctx.arc(cursorX + cellW / 2, innerY + innerH * dy, dotR, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else {
        drawSevenSegDigit(
          ctx,
          cursorX + 10,
          innerY + 10,
          cellW - 20,
          innerH - 20,
          ch,
          litColor,
          ghostColor,
          coreColor,
        );
      }
      cursorX += cellW + gap;
    }

    this.countdownTex.needsUpdate = true;
  }

  private buildWingPanels() {
    const wingGroup = new THREE.Group();
    const texL = makeWingPanelTexture(false);
    const texR = makeWingPanelTexture(true);
    this.extraTextures.push(texL, texR);

    for (const side of [-1, 1]) {
      const tex = side < 0 ? texL : texR;
      const panelMat = new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.42,
        roughness: 0.35,
        metalness: 0.2,
      });

      // Inner angled wing panel
      const inner = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.35, 0.08), panelMat);
      inner.position.set(side * 2.58, 1.04, -1.58);
      inner.rotation.y = -side * 0.22;
      inner.rotation.z = -side * 0.14;
      wingGroup.add(inner);
      addInkEdges(inner, COL_INK, 0.9, 30);

      // Outer wider angled wing panel
      const outer = new THREE.Mesh(new THREE.BoxGeometry(0.84, 2.02, 0.08), panelMat);
      outer.position.set(side * 3.55, 1.08, -1.42);
      outer.rotation.y = -side * 0.34;
      outer.rotation.z = -side * 0.2;
      wingGroup.add(outer);
      addInkEdges(outer, COL_INK, 0.9, 30);

      // Neon accent diagonal wing stripe bar extending outward toward speakers
      const wingRail = new THREE.Mesh(
        new THREE.BoxGeometry(1.55, 0.065, 0.06),
        new THREE.MeshBasicMaterial({ color: COL_HOT_PINK }),
      );
      wingRail.position.set(side * 4.35, 1.72, -1.32);
      wingRail.rotation.z = side * 0.22;
      wingRail.rotation.y = -side * 0.18;
      wingGroup.add(wingRail);
    }

    this.group.add(wingGroup);
  }

  private buildMarqueeBulbs() {
    const bulbGeo = new THREE.CircleGeometry(0.092, 5); // signature pentagon bulbs from IMG_2288!
    const bulbGroup = new THREE.Group();

    const addBulb = (x: number, y: number, z: number, ry = 0) => {
      const mat = new THREE.MeshBasicMaterial({ color: COL_WARM_BULB });
      const mesh = new THREE.Mesh(bulbGeo, mat);
      mesh.position.set(x, y, z);
      mesh.rotation.y = ry;
      mesh.rotation.z = Math.PI / 10;
      bulbGroup.add(mesh);
      this.bulbs.push({ mesh, mat, state: { pulse: 0.7 } });
    };

    // Upper horizontal marquee row above avatar head (clear of Kitsune ears!)
    const topCount = 9;
    for (let i = 0; i < topCount; i++) {
      const t = (i / (topCount - 1)) * 2 - 1; // -1..1
      addBulb(t * 2.28, 2.74, -1.62);
    }

    // Left & right angled flank bulb clusters descending along the wing panels
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const k = i / 4;
        addBulb(side * (4.12 - k * 0.34), 1.62 - k * 1.15, -1.32, -side * 0.25);
      }
    }

    this.group.add(bulbGroup);
  }

  private buildSpotlights() {
    const housingMat = new THREE.MeshStandardMaterial({ color: 0x1c182c, metalness: 0.75, roughness: 0.35 });
    const coneAlpha = makeSoftConeAlphaTexture();
    this.extraTextures.push(coneAlpha);
    const coneGeo = new THREE.ConeGeometry(1.12, 6.4, 24, 1, true);
    coneGeo.translate(0, -3.2, 0);

    const configs = [
      { x: -3.95, y: 2.86, z: 0.35, color: COL_CYAN, yaw: 0.12, pitch: -0.42 },
      { x: -1.95, y: 2.86, z: 0.35, color: COL_MAGENTA, yaw: 0.08, pitch: -0.25 },
      { x: 1.95, y: 2.86, z: 0.35, color: COL_AMBER, yaw: -0.08, pitch: 0.25 },
      { x: 3.95, y: 2.86, z: 0.35, color: COL_CYAN, yaw: -0.12, pitch: 0.42 },
      { x: -4.85, y: 2.98, z: -1.25, color: COL_MAGENTA, yaw: 0.22, pitch: -0.52 },
      { x: 4.85, y: 2.98, z: -1.25, color: COL_AMBER, yaw: -0.22, pitch: 0.52 },
    ];

    for (const cfg of configs) {
      const mount = new THREE.Group();
      mount.position.set(cfg.x, cfg.y, cfg.z);

      // Truss clamp arm
      const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.08), housingMat);
      clamp.position.y = 0.08;
      mount.add(clamp);

      const yoke = new THREE.Group();
      mount.add(yoke);

      // Stylized moving-head lamp body
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.36), housingMat);
      body.position.y = -0.1;
      yoke.add(body);
      addInkEdges(body, COL_INK, 0.9, 30);

      const lensMat = new THREE.MeshBasicMaterial({ color: cfg.color });
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.11, 12), lensMat);
      lens.rotation.x = Math.PI / 2;
      lens.position.y = -0.235;
      yoke.add(lens);

      const beamMat = new THREE.MeshBasicMaterial({
        color: cfg.color,
        alphaMap: coneAlpha,
        transparent: true,
        opacity: 0.11,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const beam = new THREE.Mesh(coneGeo, beamMat);
      beam.position.y = -0.22;
      yoke.add(beam);

      this.group.add(mount);
      this.spots.push({
        yoke,
        beam,
        beamMat,
        lensMat,
        baseYaw: cfg.yaw,
        basePitch: cfg.pitch,
        state: { yawOffset: 0, pitchOffset: 0 },
        color: new THREE.Color(cfg.color),
      });
    }
  }

  private buildSpeakersAndProps(cabMat: THREE.Material, trussMat: THREE.Material) {
    const props = new THREE.Group();

    // Tall left & right PA speaker stacks on tripod/pole stands (far outer stage edges)
    for (const side of [-1, 1]) {
      const stand = new THREE.Group();
      stand.position.set(side * 4.55, FLOOR_Y, 0.02);
      stand.rotation.y = -side * 0.24;

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.05, 6), cabMat);
      base.position.y = 0.025;
      stand.add(base);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 1.85, 10), trussMat);
      pole.position.y = 0.95;
      stand.add(pole);

      const cab = buildSpeakerCabinet(0.76, 1.22, 0.56, cabMat);
      cab.position.y = 1.65;
      stand.add(cab);
      props.add(stand);

      // Mid-stage smaller speaker box resting on the top side riser
      const midCab = buildSpeakerCabinet(0.48, 0.78, 0.36, cabMat);
      midCab.position.set(side * 3.85, STAGE_DECK_Y + 0.14, -1.05);
      midCab.rotation.y = -side * 0.18;
      props.add(midCab);

      // Angled wedge floor monitor on main stage deck flanking the central DJ booth
      const mon = buildFloorMonitor(cabMat);
      mon.position.set(side * 2.08, STAGE_DECK_Y, 1.05);
      mon.rotation.y = -side * 0.22;
      props.add(mon);

      // Outer crowd barricade rail
      const rail = buildBarricade(trussMat);
      rail.position.set(side * 5.25, FLOOR_Y, 1.32);
      rail.rotation.y = -side * 0.28;
      props.add(rail);
    }

    // Compact stylized keytar/synth on X-stand on left stage deck
    const keytar = buildKeytarStand();
    keytar.position.set(-3.08, STAGE_DECK_Y, -0.15);
    keytar.rotation.y = 0.32;
    props.add(keytar);

    this.group.add(props);
  }

  private startAnimeLoops() {
    // 1. Sweeping truss spotlights via anime.js stagger
    for (let i = 0; i < this.spots.length; i++) {
      const sp = this.spots[i];
      const dir = i % 2 === 0 ? 1 : -1;
      const a = animate(sp.state, {
        pitchOffset: [-0.26 * dir, 0.26 * dir],
        yawOffset: [-0.08 * dir, 0.08 * dir],
        duration: 3200 + (i % 3) * 700,
        ease: 'inOutSine',
        loop: true,
        alternate: true,
        delay: i * 240,
      });
      this.anims.push(a as AnimHandle);
    }

    // 2. Marquee pentagon bulbs chase pulse via anime.js animate + stagger
    const bulbTargets = this.bulbs.map((b) => b.state);
    if (bulbTargets.length) {
      const a = animate(bulbTargets, {
        pulse: [0.42, 1.0],
        duration: 950,
        ease: 'inOutSine',
        loop: true,
        alternate: true,
        delay: stagger(90, { from: 'center' }),
      });
      this.anims.push(a as AnimHandle);
    }

    // 3. Animated dancefloor tiles ripple via anime.js animate + stagger
    const tileTargets = this.tiles.map((t) => t.state);
    if (tileTargets.length) {
      const a = animate(tileTargets, {
        lift: [0, 0.045],
        glow: [0.1, 0.44],
        duration: 1350,
        ease: 'inOutSine',
        loop: true,
        alternate: true,
        delay: stagger(110, { from: 'center' }),
      });
      this.anims.push(a as AnimHandle);
    }
  }

  /**
   * Optional Cloudflare R2 `.glb` asset loader with clean procedural fallback.
   * Safe to call after R2 asset inventory completes; failures are logged cleanly
   * and never break the stage render loop.
   */
  async loadExternalStageGlb(url: string, opts: { position: [number, number, number]; scale?: number; rotationY?: number }): Promise<boolean> {
    if (this.disposed) return false;
    try {
      const gltf = await this.gltfLoader.loadAsync(url);
      if (this.disposed) return false;
      const root = gltf.scene;
      root.position.set(...opts.position);
      if (opts.scale != null) root.scale.setScalar(opts.scale);
      if (opts.rotationY != null) root.rotation.y = opts.rotationY;
      this.optionalPropRoot.add(root);
      return true;
    } catch {
      return false;
    }
  }

  resize() {
    this.resizeRearCanvas();
  }

  private resizeRearCanvas() {
    if (!this.rearCanvas || !this.host) return;
    const w = Math.max(2, this.host.clientWidth);
    const h = Math.max(2, this.host.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.rearCanvas.width = Math.round(w * dpr);
    this.rearCanvas.height = Math.round(h * dpr);
  }

  update(t: number, L: AudioLevels, burstEnergy: number, camera: THREE.PerspectiveCamera) {
    // Live-tick the truss-mounted NYE 2027 7-segment countdown scoreboard
    this.drawCountdownTexture(Date.now());

    // Update sweeping spotlights
    for (let i = 0; i < this.spots.length; i++) {
      const sp = this.spots[i];
      sp.yoke.rotation.y = sp.baseYaw + sp.state.yawOffset;
      sp.yoke.rotation.z = sp.basePitch + sp.state.pitchOffset;
      const energy = i % 2 === 0 ? L.mid : L.bass;
      sp.beamMat.opacity = Math.min(0.32, 0.085 + energy * 0.14 + L.beat * 0.05 + burstEnergy * 0.16);
      sp.lensMat.color.copy(sp.color).multiplyScalar(1 + L.beat * 0.4 + burstEnergy * 0.8);
    }

    // Update marquee pentagon bulbs
    for (let i = 0; i < this.bulbs.length; i++) {
      const b = this.bulbs[i];
      const glow = Math.min(1.6, b.state.pulse + L.beat * 0.28 + burstEnergy * 0.5);
      b.mat.color.setHex(COL_WARM_BULB).multiplyScalar(glow);
      b.mesh.scale.setScalar(0.92 + b.state.pulse * 0.16 + L.beat * 0.08);
    }

    // Update animated floor tiles
    for (let i = 0; i < this.tiles.length; i++) {
      const tile = this.tiles[i];
      const bassBoost = L.bass * 0.032 + L.beat * 0.02 + burstEnergy * 0.04;
      tile.mesh.position.y = tile.baseY + tile.state.lift + bassBoost;
      tile.mat.emissiveIntensity = tile.state.glow + L.bass * 0.28 + burstEnergy * 0.45;
      tile.edgeMat.opacity = Math.min(1, 0.42 + tile.state.glow + L.beat * 0.35);
    }

    // Update rear perspective-synced center LED screen + waveform visualizer
    this.renderRearLedScreen(t, L, burstEnergy, camera);
  }

  private projectToRear(wx: number, wy: number, wz: number, camera: THREE.PerspectiveCamera, w: number, h: number): [number, number] {
    this.tmpV.set(wx, wy, wz).project(camera);
    return [(this.tmpV.x * 0.5 + 0.5) * w, (-this.tmpV.y * 0.5 + 0.5) * h];
  }

  private renderRearLedScreen(t: number, L: AudioLevels, burstEnergy: number, camera: THREE.PerspectiveCamera) {
    const ctx = this.rearCtx;
    const c = this.rearCanvas;
    if (!ctx || !c) return;
    const w = c.width;
    const h = c.height;
    ctx.clearRect(0, 0, w, h);

    const z = ConcertStageSet3D.SCREEN_Z;
    const [lx, ty] = this.projectToRear(-ConcertStageSet3D.SCREEN_HALF_W, ConcertStageSet3D.SCREEN_Y1, z, camera, w, h);
    const [rx, by] = this.projectToRear(ConcertStageSet3D.SCREEN_HALF_W, ConcertStageSet3D.SCREEN_Y0, z, camera, w, h);
    const sw = rx - lx;
    const sh = by - ty;
    if (sw < 20 || sh < 20) return;

    ctx.save();

    // Stepped obsidian/purple acoustic backdrop wall slabs behind the wings & LED screen
    const slabs: Array<[number, number, number, number, string]> = [
      [-5.1, -1.16, 1.35, 3.35, 'rgba(30, 18, 52, 0.92)'],
      [-3.75, -1.16, 1.28, 3.82, 'rgba(36, 22, 60, 0.92)'],
      [-2.38, -1.16, 1.24, 4.18, 'rgba(42, 24, 68, 0.94)'],
      [-1.08, -1.16, 1.15, 4.35, 'rgba(34, 20, 56, 0.94)'],
      [0.08, -1.16, 1.24, 4.28, 'rgba(40, 22, 64, 0.94)'],
      [1.36, -1.16, 1.22, 4.16, 'rgba(34, 20, 56, 0.94)'],
      [2.6, -1.16, 1.25, 3.92, 'rgba(42, 24, 68, 0.92)'],
      [3.88, -1.16, 1.28, 3.55, 'rgba(36, 22, 60, 0.92)'],
    ];
    for (const [sx, sy, sWidth, sHeight, fill] of slabs) {
      const [px0, py0] = this.projectToRear(sx, sy + sHeight, z - 0.35, camera, w, h);
      const [px1, py1] = this.projectToRear(sx + sWidth, sy, z - 0.35, camera, w, h);
      ctx.fillStyle = fill;
      ctx.fillRect(px0, py0, px1 - px0 - 2, py1 - py0);
      ctx.strokeStyle = 'rgba(236, 72, 153, 0.14)';
      ctx.lineWidth = Math.max(1, w * 0.0012);
      ctx.strokeRect(px0, py0, px1 - px0 - 2, py1 - py0);
    }

    // Wide center-stage LED screen outer bezel
    const pad = Math.max(6, sw * 0.018);
    ctx.fillStyle = '#1b102d';
    ctx.fillRect(lx - pad, ty - pad, sw + pad * 2, sh + pad * 2);

    // Subtle Spider-Verse magenta/cyan LED screen frame gradient
    const frameGrad = ctx.createLinearGradient(lx, ty, rx, by);
    frameGrad.addColorStop(0, '#c026d3');
    frameGrad.addColorStop(0.5, '#38bdf8');
    frameGrad.addColorStop(1, '#de8435');
    ctx.strokeStyle = frameGrad;
    ctx.lineWidth = Math.max(2, w * 0.0032);
    ctx.strokeRect(lx - pad * 0.45, ty - pad * 0.45, sw + pad * 0.9, sh + pad * 0.9);

    // Inner luminous LED screen background (balanced dark plum-indigo edge + warm gold/amber halo
    // so the white porcelain Kitsune mask pops crisply in front of it!)
    const bgGrad = ctx.createRadialGradient(
      lx + sw * 0.5,
      ty + sh * 0.52,
      sw * 0.08,
      lx + sw * 0.5,
      ty + sh * 0.52,
      sw * 0.62,
    );
    const haloAlpha = 0.24 + L.beat * 0.08 + burstEnergy * 0.16;
    bgGrad.addColorStop(0, `rgba(255, 214, 152, ${haloAlpha.toFixed(3)})`);
    bgGrad.addColorStop(0.45, 'rgba(64, 28, 92, 0.88)');
    bgGrad.addColorStop(1, 'rgba(18, 12, 34, 0.96)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(lx, ty, sw, sh);

    // Decorative angled magenta/cyan corner graphics inside LED screen (matching IMG_2288)
    ctx.fillStyle = 'rgba(232, 63, 150, 0.85)';
    ctx.beginPath();
    ctx.moveTo(lx, ty);
    ctx.lineTo(lx + sw * 0.13, ty);
    ctx.lineTo(lx + sw * 0.075, by);
    ctx.lineTo(lx, by);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(rx, ty);
    ctx.lineTo(rx - sw * 0.13, ty);
    ctx.lineTo(rx - sw * 0.075, by);
    ctx.lineTo(rx, by);
    ctx.closePath();
    ctx.fill();

    // Cyan inner stepped accent lines
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = Math.max(2, sw * 0.006);
    ctx.beginPath();
    ctx.moveTo(lx + sw * 0.03, ty + sh * 0.88);
    ctx.lineTo(lx + sw * 0.08, ty + sh * 0.52);
    ctx.lineTo(lx + sw * 0.145, ty + sh * 0.52);
    ctx.moveTo(rx - sw * 0.03, ty + sh * 0.88);
    ctx.lineTo(rx - sw * 0.08, ty + sh * 0.52);
    ctx.lineTo(rx - sw * 0.145, ty + sh * 0.52);
    ctx.stroke();

    // Live beat-reactive pulsing waveform visualizer bars across the center screen
    const count = this.waveLevels.length;
    const center = (count - 1) / 2;
    const spanW = sw * 0.66;
    const barGap = spanW / count;
    const barW = Math.max(3, barGap * 0.48);
    const cy = ty + sh * 0.54;

    for (let i = 0; i < count; i++) {
      const dist = Math.abs(i - center) / center; // 0 center .. 1 edges
      const env = Math.max(0.14, 1 - dist * 0.82);
      const band = i % 3 === 0 ? L.bass : i % 3 === 1 ? L.mid : L.high;
      const osc = 0.68 + 0.32 * Math.sin(t * 4.8 + i * 0.62);
      const target = Math.min(1, (0.14 + band * 0.95 + L.beat * 0.35 + burstEnergy * 0.6) * env * osc);
      this.waveLevels[i] += (target - this.waveLevels[i]) * (target > this.waveLevels[i] ? 0.5 : 0.16);

      const barH = Math.max(sh * 0.04, this.waveLevels[i] * sh * 0.58);
      const bx = lx + sw * 0.17 + i * barGap + (barGap - barW) * 0.5;
      const barGrad = ctx.createLinearGradient(0, cy - barH / 2, 0, cy + barH / 2);
      barGrad.addColorStop(0, i % 2 === 0 ? '#38bdf8' : '#ffd27a');
      barGrad.addColorStop(0.5, '#ec4899');
      barGrad.addColorStop(1, '#a855f7');
      ctx.fillStyle = barGrad;
      ctx.beginPath();
      ctx.roundRect(bx, cy - barH / 2, barW, barH, barW / 2);
      ctx.fill();
    }

    ctx.restore();
  }

  dispose() {
    this.disposed = true;
    for (const a of this.anims) {
      if (typeof a?.cancel === 'function') a.cancel();
      else if (typeof a?.pause === 'function') a.pause();
    }
    this.anims.length = 0;
    this.extraTextures.forEach((t) => t.dispose());
    this.rearCanvas?.remove();
    this.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
      else mat?.dispose();
    });
  }
}
