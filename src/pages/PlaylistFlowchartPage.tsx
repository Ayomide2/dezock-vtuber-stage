import { useEffect, useMemo, useState } from 'react';
import type { Track } from '../engine/types';

interface RawTransition {
  from?: string;
  to?: string;
  fromTitle?: string;
  toTitle?: string;
  bpmDelta?: number;
  camelotMove?: string;
  note?: string;
  bridgeNote?: string;
  technique?: string;
  sfx?: string;
  transitionSfx?: string;
  phaseChange?: boolean;
}

interface RawNode extends Track {
  index?: number;
  stage?: string;
  durationSec?: number;
  role?: string;
  technique?: string;
  isMidnightDrop?: boolean;
}

interface RawPhase {
  id?: string;
  key?: string;
  phase?: string;
  order?: number;
  name?: string;
  shortName?: string;
  title?: string;
  label?: string;
  stage?: string;
  bpmRange?: string | [number, number];
  actualBpmRange?: string;
  timeWindowEst?: string;
  timeWindow?: string;
  window?: string;
  slot?: string;
  camelotArc?: string;
  energyRange?: string;
  vibe?: string;
  description?: string;
  goal?: string;
  trackIds?: string[];
  tracks?: Array<RawNode | string>;
  transitionToNext?: string | { note?: string; sfx?: string; technique?: string };
  bridgeOut?: string | { note?: string; sfx?: string; technique?: string };
}

interface RawFlowchart {
  version?: string;
  title?: string;
  subtitle?: string;
  description?: string;
  inspiration?: string;
  reference?: string;
  noShuffle?: boolean;
  compliance?: {
    twitchDjProgramRule?: string;
    harmonicRule?: string;
    maxTracksPerArtist?: number;
  };
  phases?: RawPhase[];
  nodes?: RawNode[];
  transitions?: RawTransition[];
  edges?: RawTransition[];
  bridges?: RawTransition[];
}

interface RawPlaylist {
  version?: string;
  description?: string;
  tracks?: RawNode[];
}

interface FlowTrack extends RawNode {
  order: number;
  resolvedBridge?: string;
  resolvedTechnique?: string;
  resolvedSfx?: string;
  resolvedCamelotMove?: string;
  resolvedBpmDelta?: number;
}

interface FlowPhase {
  id: string;
  index: number;
  title: string;
  bpmRange: string;
  timeWindow?: string;
  camelotArc?: string;
  vibe: string;
  accent: 'amber' | 'cyan' | 'rose' | 'violet';
  tracks: FlowTrack[];
  exitBridge?: string;
}

const DEFAULT_PHASES: Array<{
  id: string;
  aliases: string[];
  title: string;
  bpmRange: string;
  vibe: string;
  accent: FlowPhase['accent'];
}> = [
  {
    id: 'warmup',
    aliases: ['warmup', 'warm-up', 'warm_up', 'phase1', 'phase_1', '1'],
    title: 'Phase 1 · Warm-Up & 2026 Throwbacks',
    bpmRange: '94–106 BPM',
    vibe: 'R&B, Afrobeats & laid-back pocket grooves setting the winter terminal mood',
    accent: 'amber',
  },
  {
    id: 'buildup',
    aliases: ['buildup', 'build-up', 'build_up', 'lockin', 'lock-in', 'lock_in', 'phase2', 'phase_2', '2'],
    title: 'Phase 2 · Lock-In Groove',
    bpmRange: '108–116 BPM',
    vibe: 'Amapiano log drums, bouncy groove-house & crowd head-nod momentum',
    accent: 'cyan',
  },
  {
    id: 'peak',
    aliases: ['peak', 'midnight', 'countdown', 'peak_midnight', 'phase3', 'phase_3', '3'],
    title: 'Phase 3 · Peak & Midnight Countdown',
    bpmRange: '118–126 BPM',
    vibe: 'High-energy Afro-House, Groove House & 00:00 NYE 2027 drop anthems',
    accent: 'rose',
  },
  {
    id: 'afterhours',
    aliases: ['afterhours', 'after-hours', 'after_hours', 'landing', 'outro', 'phase4', 'phase_4', '4'],
    title: 'Phase 4 · After-Hours 2027 Landing',
    bpmRange: '102–115 BPM',
    vibe: 'Velvet deep house, golden-hour R&B & smooth 2027 post-midnight glide',
    accent: 'violet',
  },
];

function formatBpmRange(val: RawPhase['bpmRange'], actual: string | undefined, tracks: Track[]): string {
  if (typeof val === 'string' && val.trim()) return val.includes('BPM') ? val.trim() : `${val.trim()} BPM`;
  if (Array.isArray(val) && val.length >= 2) return `${val[0]}–${val[1]} BPM`;
  if (actual && actual.trim()) return actual.includes('BPM') ? actual.trim() : `${actual.trim()} BPM`;
  const bpms = tracks.map((t) => t.bpm).filter((b): b is number => typeof b === 'number' && b > 0);
  if (bpms.length === 0) return 'Live Tempo';
  const min = Math.min(...bpms);
  const max = Math.max(...bpms);
  return min === max ? `${Math.round(min)} BPM` : `${Math.round(min)}–${Math.round(max)} BPM`;
}

function normalizePhaseId(raw?: string): string {
  const s = (raw ?? '').toLowerCase().trim();
  for (const def of DEFAULT_PHASES) {
    if (def.aliases.some((a) => s === a || s.includes(a))) return def.id;
  }
  return s || 'warmup';
}

function formatExitBridge(raw?: RawPhase['transitionToNext']): string | undefined {
  if (!raw) return undefined;
  if (typeof raw === 'string') return raw;
  return [raw.technique, raw.note, raw.sfx ? `SFX: ${raw.sfx}` : null].filter(Boolean).join(' · ') || undefined;
}

function formatDuration(sec?: number): string | null {
  if (typeof sec !== 'number' || !Number.isFinite(sec) || sec <= 0) return null;
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function parseCamelot(key?: string): { num: number; mode: 'A' | 'B' } | null {
  if (!key) return null;
  const m = key.trim().toUpperCase().match(/^(\d{1,2})([AB])$/);
  if (!m) return null;
  const num = Number(m[1]);
  if (num < 1 || num > 12) return null;
  return { num, mode: m[2] as 'A' | 'B' };
}

function camelotCompatibility(k1?: string, k2?: string): { label: string; harmonic: boolean } | null {
  const a = parseCamelot(k1);
  const b = parseCamelot(k2);
  if (!a || !b) return null;
  if (a.num === b.num && a.mode === b.mode) return { label: 'Exact Key', harmonic: true };
  if (a.num === b.num && a.mode !== b.mode) return { label: 'Relative A↔B', harmonic: true };
  const diff = Math.min((b.num - a.num + 12) % 12, (a.num - b.num + 12) % 12);
  if (a.mode === b.mode && diff === 1) return { label: 'Harmonic ±1', harmonic: true };
  if (a.mode === b.mode && diff === 2) return { label: 'Boost ±2', harmonic: true };
  return { label: `${k1} → ${k2}`, harmonic: false };
}

function clearanceMeta(clearance?: string): {
  kind: 'twitch' | 'verify' | 'epidemic' | 'other';
  badge: string;
  detail: string;
} {
  const c = (clearance ?? '').toLowerCase();
  if (c === 'twitch_dj_catalog' || c.includes('twitch_dj')) {
    return { kind: 'twitch', badge: '✓ TWITCH DJ CLEARED', detail: 'Major/Indie Twitch DJ Program label (live-only, mute VOD)' };
  }
  if (c === 'verify_twitch_catalog' || c.includes('verify')) {
    return { kind: 'verify', badge: '⚠ VERIFY CATALOG', detail: 'Verify track in Twitch DJ Catalog before stream' };
  }
  if (c === 'epidemic') {
    return { kind: 'epidemic', badge: '✓ EPIDEMIC CLEARED', detail: 'Cleared under Epidemic Sound license' };
  }
  return { kind: 'other', badge: (clearance || 'CURATED').toUpperCase(), detail: 'Verify label clearance' };
}

function normalizeFlowchart(fc: RawFlowchart | null, pl: RawPlaylist | null): {
  title: string;
  subtitle: string;
  phases: FlowPhase[];
  allTracks: FlowTrack[];
  usingFlowchartJson: boolean;
  complianceRule?: string;
} {
  const playlistTracks = Array.isArray(pl?.tracks) ? pl!.tracks : [];
  const fcNodes = Array.isArray(fc?.nodes) ? fc!.nodes : [];
  const byId = new Map<string, RawNode>();
  for (const t of playlistTracks) {
    if (t?.id) byId.set(t.id, t);
  }
  for (const n of fcNodes) {
    if (n?.id) {
      const base = byId.get(n.id);
      byId.set(n.id, base ? { ...base, ...n } : n);
    }
  }

  const transitionByFrom = new Map<string, RawTransition>();
  const rawEdges = fc?.transitions ?? fc?.edges ?? fc?.bridges ?? [];
  for (const e of rawEdges) {
    if (e?.from) transitionByFrom.set(e.from, e);
  }

  const accents: FlowPhase['accent'][] = ['amber', 'cyan', 'rose', 'violet'];
  let globalOrder = 1;
  const phases: FlowPhase[] = [];

  if (fc?.phases && fc.phases.length > 0) {
    fc.phases.forEach((rp, idx) => {
      const pid = rp.id || rp.key || rp.phase || `phase-${idx + 1}`;
      const normId = normalizePhaseId(pid);
      const def = DEFAULT_PHASES.find((d) => d.id === normId) ?? DEFAULT_PHASES[idx % DEFAULT_PHASES.length];

      let resolvedTracks: RawNode[] = [];
      if (Array.isArray(rp.trackIds) && rp.trackIds.length > 0) {
        resolvedTracks = rp.trackIds.map((id) => byId.get(id)).filter((x): x is RawNode => Boolean(x));
      } else if (Array.isArray(rp.tracks) && rp.tracks.length > 0) {
        resolvedTracks = rp.tracks
          .map((item) => {
            if (typeof item === 'string') return byId.get(item);
            if (item && typeof item === 'object') {
              const base = item.id ? byId.get(item.id) : undefined;
              return base ? { ...base, ...item } : item;
            }
            return undefined;
          })
          .filter((x): x is RawNode => Boolean(x));
      } else {
        const pool = fcNodes.length > 0 ? fcNodes : playlistTracks;
        resolvedTracks = pool.filter((t) => normalizePhaseId(t.phase ?? String(t.energy ?? '')) === normId);
      }

      const flowTracks: FlowTrack[] = resolvedTracks.map((t) => {
        const edge = transitionByFrom.get(t.id);
        const edgeNote = edge?.bridgeNote ?? edge?.note;
        const edgeSfx = edge?.transitionSfx ?? edge?.sfx;
        return {
          ...t,
          order: t.index ?? globalOrder++,
          resolvedBridge: edgeNote || t.bridgeNote,
          resolvedTechnique: edge?.technique || t.technique,
          resolvedSfx: edgeSfx || (t.transitionSfx as string | undefined),
          resolvedCamelotMove: edge?.camelotMove,
          resolvedBpmDelta: edge?.bpmDelta,
        };
      });

      // Extract phase-exit bridge from the last track's outgoing transition if phaseChange is true
      let exitBridge = formatExitBridge(rp.transitionToNext ?? rp.bridgeOut);
      if (!exitBridge && flowTracks.length > 0) {
        const lastTrack = flowTracks[flowTracks.length - 1];
        const outEdge = transitionByFrom.get(lastTrack.id);
        if (outEdge && (outEdge.phaseChange || outEdge.to)) {
          const parts = [
            outEdge.toTitle ? `Into "${outEdge.toTitle}"` : null,
            outEdge.technique,
            outEdge.camelotMove,
            outEdge.sfx ? `SFX: ${outEdge.sfx}` : null,
            outEdge.bridgeNote ?? outEdge.note,
          ].filter(Boolean);
          if (parts.length > 0) exitBridge = parts.join(' · ');
        }
      }

      phases.push({
        id: pid,
        index: rp.order ?? idx + 1,
        title: rp.title || rp.name || rp.label || def.title,
        bpmRange: formatBpmRange(rp.bpmRange, rp.actualBpmRange, resolvedTracks),
        timeWindow: rp.timeWindowEst || rp.timeWindow || rp.window || rp.slot,
        camelotArc: rp.camelotArc,
        vibe: rp.vibe || rp.goal || rp.description || def.vibe,
        accent: accents[idx % accents.length],
        tracks: flowTracks,
        exitBridge,
      });
    });
  } else {
    // Graceful fallback directly from playlist.json
    const buckets = new Map<string, RawNode[]>();
    for (const def of DEFAULT_PHASES) buckets.set(def.id, []);
    for (const t of playlistTracks) {
      const pid = normalizePhaseId(t.phase ?? String(t.energy ?? ''));
      const list = buckets.get(pid) ?? buckets.get('warmup')!;
      list.push(t);
    }

    DEFAULT_PHASES.forEach((def, idx) => {
      const list = buckets.get(def.id) ?? [];
      if (list.length === 0) return;
      const flowTracks: FlowTrack[] = list.map((t) => ({
        ...t,
        order: globalOrder++,
        resolvedBridge: t.bridgeNote,
        resolvedSfx: t.transitionSfx as string | undefined,
      }));
      phases.push({
        id: def.id,
        index: idx + 1,
        title: def.title,
        bpmRange: formatBpmRange(undefined, undefined, list),
        vibe: def.vibe,
        accent: def.accent,
        tracks: flowTracks,
      });
    });
  }

  const allTracks = phases.flatMap((p) => p.tracks);
  return {
    title: fc?.title || 'NYE 2027 DJ Set Flowchart',
    subtitle:
      fc?.subtitle ||
      fc?.description ||
      fc?.inspiration ||
      pl?.description ||
      '4-Phase Harmonic Energy Progression · Departing 2026 → Arriving 2027',
    phases,
    allTracks,
    usingFlowchartJson: Boolean(fc?.phases && fc.phases.length > 0),
    complianceRule: fc?.compliance?.twitchDjProgramRule,
  };
}

function BpmArcChart({ tracks }: { tracks: FlowTrack[] }) {
  const points = tracks.filter((t) => typeof t.bpm === 'number' && t.bpm > 0);
  if (points.length < 2) return null;
  const W = 720;
  const H = 86;
  const padX = 16;
  const padY = 14;
  const minBpm = Math.min(...points.map((p) => p.bpm!)) - 4;
  const maxBpm = Math.max(...points.map((p) => p.bpm!)) + 4;
  const span = Math.max(1, maxBpm - minBpm);

  const coords = points.map((p, i) => {
    const x = padX + (i / (points.length - 1)) * (W - padX * 2);
    const y = H - padY - ((p.bpm! - minBpm) / span) * (H - padY * 2);
    return { x, y, track: p };
  });

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${H - 4} L${coords[0].x.toFixed(1)},${H - 4} Z`;

  return (
    <div className="pf-arc-card">
      <div className="pf-arc-head">
        <span>BPM &amp; ENERGY TRAJECTORY (NO SHUFFLE)</span>
        <small>
          {Math.round(minBpm + 4)} BPM → Peak {Math.round(maxBpm - 4)} BPM
        </small>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="pf-arc-svg" role="img" aria-label="BPM progression curve">
        <defs>
          <linearGradient id="pfArcStroke" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#F5C469" />
            <stop offset="35%" stopColor="#38BDF8" />
            <stop offset="70%" stopColor="#FF4D6D" />
            <stop offset="100%" stopColor="#A970FF" />
          </linearGradient>
          <linearGradient id="pfArcFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(245, 196, 105, 0.28)" />
            <stop offset="100%" stopColor="rgba(245, 196, 105, 0.0)" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill="url(#pfArcFill)" />
        <path d={linePath} fill="none" stroke="url(#pfArcStroke)" strokeWidth="2.8" strokeLinejoin="round" />
        {coords.map((c) => (
          <g key={c.track.id}>
            <circle
              cx={c.x}
              cy={c.y}
              r={c.track.isMidnightDrop ? 5.2 : 3.2}
              fill={c.track.isMidnightDrop ? '#F5C469' : '#0e1118'}
              stroke={c.track.isMidnightDrop ? '#FFF7E0' : '#F5C469'}
              strokeWidth={c.track.isMidnightDrop ? 2.2 : 1.7}
            />
            <title>{`#${c.track.order} ${c.track.title} — ${c.track.bpm} BPM${c.track.camelotKey ? ` (${c.track.camelotKey})` : ''}`}</title>
          </g>
        ))}
      </svg>
    </div>
  );
}

/** `/playlist` — Human-readable NYE 2027 DJ Set Flowchart with phases, BPM/Camelot flow, bridges & clearance badges. */
export function PlaylistFlowchartPage() {
  const [playlist, setPlaylist] = useState<RawPlaylist | null>(null);
  const [flowchart, setFlowchart] = useState<RawFlowchart | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activePhase, setActivePhase] = useState<string>('all');
  const [clearanceFilter, setClearanceFilter] = useState<'all' | 'twitch' | 'verify' | 'epidemic'>('all');

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const [plRes, fcRes] = await Promise.all([
          fetch('/tracks/playlist.json', { cache: 'no-store' }),
          fetch('/tracks/playlist_flowchart.json', { cache: 'no-store' }).catch(() => null),
        ]);
        const plData: RawPlaylist | null = plRes.ok ? await plRes.json() : null;
        const fcData: RawFlowchart | null = fcRes && fcRes.ok ? await fcRes.json() : null;
        if (!alive) return;
        if (!plData && !fcData) {
          setError('Could not load /tracks/playlist.json or /tracks/playlist_flowchart.json.');
        } else {
          setPlaylist(plData);
          setFlowchart(fcData);
        }
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : 'Failed to fetch playlist data.');
      } finally {
        if (alive) setLoading(false);
      }
    };
    void load();
    return () => {
      alive = false;
    };
  }, []);

  const data = useMemo(() => normalizeFlowchart(flowchart, playlist), [flowchart, playlist]);

  const stats = useMemo(() => {
    const bpms = data.allTracks.map((t) => t.bpm).filter((b): b is number => typeof b === 'number' && b > 0);
    let twitchCount = 0;
    let verifyCount = 0;
    let epidemicCount = 0;
    for (const t of data.allTracks) {
      const k = clearanceMeta(t.clearance).kind;
      if (k === 'twitch') twitchCount++;
      else if (k === 'verify') verifyCount++;
      else if (k === 'epidemic') epidemicCount++;
    }
    return {
      total: data.allTracks.length,
      minBpm: bpms.length ? Math.round(Math.min(...bpms)) : 0,
      maxBpm: bpms.length ? Math.round(Math.max(...bpms)) : 0,
      twitchCount,
      verifyCount,
      epidemicCount,
    };
  }, [data.allTracks]);

  const visiblePhases = useMemo(() => {
    return data.phases
      .filter((p) => activePhase === 'all' || p.id === activePhase)
      .map((p) => ({
        ...p,
        tracks: p.tracks.filter((t) => {
          if (clearanceFilter === 'all') return true;
          return clearanceMeta(t.clearance).kind === clearanceFilter;
        }),
      }));
  }, [data.phases, activePhase, clearanceFilter]);

  return (
    <div className="pf-page">
      <header className="pf-header">
        <div className="pf-brand">
          <div className="pf-eyebrow">
            <span className="pf-flap-tag">DEPARTING 2026</span>
            <span className="pf-arrow">→</span>
            <span className="pf-flap-tag is-gold">ARRIVING 2027</span>
            <span className="pf-sep">•</span>
            <span>DEZO.CK · 1M1 LIVE STAGE</span>
          </div>
          <h1>{data.title}</h1>
          <p>{data.subtitle}</p>
        </div>
        <nav className="pf-nav" aria-label="Stage navigation">
          <a className="pf-btn pf-btn-primary" href="/">
            ▶ Live Stage
          </a>
          <a className="pf-btn" href="/?obs=1">
            OBS Clean
          </a>
          <a className="pf-btn" href="/control">
            Control Deck
          </a>
        </nav>
      </header>

      {loading ? (
        <div className="pf-state-card">Loading NYE 2027 DJ Set Flowchart…</div>
      ) : error ? (
        <div className="pf-state-card is-error">{error}</div>
      ) : (
        <>
          <section className="pf-overview">
            <div className="pf-kpis">
              <div className="pf-kpi">
                <small>TOTAL TRACKS</small>
                <strong>{stats.total}</strong>
                <span>{data.phases.length} Energy Phases</span>
              </div>
              <div className="pf-kpi">
                <small>TEMPO ARC</small>
                <strong>
                  {stats.minBpm}–{stats.maxBpm}
                </strong>
                <span>BPM Progression</span>
              </div>
              <div className="pf-kpi is-emerald">
                <small>TWITCH DJ CATALOG</small>
                <strong>{stats.twitchCount}</strong>
                <span>Major / Indie Cleared</span>
              </div>
              <div className="pf-kpi is-amber">
                <small>{stats.verifyCount > 0 ? 'VERIFY CATALOG' : 'EPIDEMIC / ALT'}</small>
                <strong>{stats.verifyCount > 0 ? stats.verifyCount : stats.epidemicCount}</strong>
                <span>{stats.verifyCount > 0 ? 'Verify Pre-Stream' : 'Royalty-Free Cleared'}</span>
              </div>
            </div>
            <BpmArcChart tracks={data.allTracks} />
          </section>

          {/* Horizontal Phase Flow Ribbon */}
          <section className="pf-ribbon" aria-label="Set phase flow">
            <button
              type="button"
              className={`pf-ribbon-pill ${activePhase === 'all' ? 'is-active' : ''}`}
              onClick={() => setActivePhase('all')}
            >
              <small>ALL PHASES</small>
              <strong>Full Night Arc ({stats.total})</strong>
              <span>No-shuffle harmonic sequence</span>
            </button>
            {data.phases.map((phase, idx) => (
              <div key={phase.id} className="pf-ribbon-step">
                <span className="pf-ribbon-arrow" aria-hidden>
                  →
                </span>
                <button
                  type="button"
                  className={`pf-ribbon-pill accent-${phase.accent} ${activePhase === phase.id ? 'is-active' : ''}`}
                  onClick={() => setActivePhase(activePhase === phase.id ? 'all' : phase.id)}
                >
                  <small>
                    PHASE 0{phase.index} · {phase.bpmRange}
                  </small>
                  <strong>{phase.title.replace(/^Phase \d+\s*[·:\-–]\s*/i, '')}</strong>
                  <span>
                    {phase.tracks.length} tracks
                    {phase.timeWindow ? ` · ${phase.timeWindow}` : idx === 2 ? ' · ★ 00:00' : ''}
                  </span>
                </button>
              </div>
            ))}
          </section>

          {/* Clearance Filter Bar */}
          <div className="pf-toolbar">
            <div className="pf-filters" role="group" aria-label="Filter by clearance">
              <button
                type="button"
                className={clearanceFilter === 'all' ? 'is-active' : ''}
                onClick={() => setClearanceFilter('all')}
              >
                All Tracks ({stats.total})
              </button>
              <button
                type="button"
                className={clearanceFilter === 'twitch' ? 'is-active' : ''}
                onClick={() => setClearanceFilter('twitch')}
              >
                ✓ Twitch DJ Cleared ({stats.twitchCount})
              </button>
              {stats.verifyCount > 0 && (
                <button
                  type="button"
                  className={clearanceFilter === 'verify' ? 'is-active' : ''}
                  onClick={() => setClearanceFilter('verify')}
                >
                  ⚠ Verify Catalog ({stats.verifyCount})
                </button>
              )}
              {stats.epidemicCount > 0 && (
                <button
                  type="button"
                  className={clearanceFilter === 'epidemic' ? 'is-active' : ''}
                  onClick={() => setClearanceFilter('epidemic')}
                >
                  ✓ Epidemic ({stats.epidemicCount})
                </button>
              )}
            </div>
            <span className="pf-source-tag">
              Source: {data.usingFlowchartJson ? 'playlist_flowchart.json + playlist.json' : 'playlist.json'}
            </span>
          </div>

          {/* 4-Phase Visual Track Flowchart Columns */}
          <main className={`pf-lanes ${visiblePhases.length === 1 ? 'is-single' : ''}`}>
            {visiblePhases.map((phase) => (
              <section key={phase.id} className={`pf-lane accent-${phase.accent}`}>
                <header className="pf-lane-head">
                  <div className="pf-lane-top">
                    <span className="pf-phase-num">PHASE 0{phase.index}</span>
                    <span className="pf-phase-bpm">{phase.bpmRange}</span>
                  </div>
                  <h2>{phase.title.replace(/^Phase \d+\s*[·:\-–]\s*/i, '')}</h2>
                  {(phase.timeWindow || phase.camelotArc) && (
                    <div className="pf-phase-time">
                      {[phase.timeWindow, phase.camelotArc ? `Keys: ${phase.camelotArc}` : null].filter(Boolean).join(' · ')}
                    </div>
                  )}
                  <p className="pf-phase-vibe">{phase.vibe}</p>
                </header>

                <ol className="pf-track-flow">
                  {phase.tracks.map((track, idx) => {
                    const next = phase.tracks[idx + 1];
                    const bpmDelta =
                      typeof track.resolvedBpmDelta === 'number'
                        ? Math.round(track.resolvedBpmDelta)
                        : next && typeof track.bpm === 'number' && typeof next.bpm === 'number'
                          ? Math.round(next.bpm - track.bpm)
                          : null;
                    const keyFlow = next ? camelotCompatibility(track.camelotKey, next.camelotKey) : null;
                    const clr = clearanceMeta(track.clearance);
                    const dur = formatDuration(track.durationSec);

                    return (
                      <li key={track.id} className="pf-node-wrap">
                        <article className={`pf-node ${track.isMidnightDrop ? 'is-midnight' : ''}`}>
                          <div className="pf-node-top">
                            <span className="pf-seq">
                              #{String(track.order).padStart(2, '0')}
                              {dur ? ` · ${dur}` : ''}
                            </span>
                            <div className="pf-metrics">
                              {track.isMidnightDrop && <span className="pf-pill pf-midnight-pill">★ 00:00 DROP</span>}
                              {track.bpm ? <span className="pf-pill pf-bpm">{Math.round(track.bpm)} BPM</span> : null}
                              {track.camelotKey ? (
                                <span className="pf-pill pf-key">{track.camelotKey.toUpperCase()}</span>
                              ) : null}
                            </div>
                          </div>

                          <h3 className="pf-track-title">{track.title}</h3>
                          <div className="pf-track-artist">
                            {track.artist}
                            {track.label ? <span className="pf-track-label"> · {track.label}</span> : null}
                          </div>

                          <div className="pf-node-foot">
                            <span className="pf-genre">
                              {[track.genre, track.role].filter(Boolean).join(' · ')}
                            </span>
                            <span className={`pf-clearance is-${clr.kind}`} title={clr.detail}>
                              {clr.badge}
                            </span>
                          </div>
                        </article>

                        {next && (
                          <div className="pf-bridge" aria-label="Transition to next track">
                            <div className="pf-bridge-rail">
                              <span className="pf-bridge-arrow">↓</span>
                              {bpmDelta !== null && (
                                <span className="pf-bridge-chip">
                                  {bpmDelta === 0 ? '0 BPM' : `${bpmDelta > 0 ? '+' : ''}${bpmDelta} BPM`}
                                </span>
                              )}
                              {track.resolvedCamelotMove ? (
                                <span className="pf-bridge-chip is-harmonic">{track.resolvedCamelotMove}</span>
                              ) : keyFlow ? (
                                <span className={`pf-bridge-chip ${keyFlow.harmonic ? 'is-harmonic' : ''}`}>
                                  {track.camelotKey} → {next.camelotKey} ({keyFlow.label})
                                </span>
                              ) : null}
                              {track.resolvedTechnique && (
                                <span className="pf-bridge-chip">{track.resolvedTechnique}</span>
                              )}
                              {track.resolvedSfx && (
                                <span className="pf-bridge-chip is-sfx">SFX: {track.resolvedSfx}</span>
                              )}
                            </div>
                            {track.resolvedBridge && <p className="pf-bridge-note">{track.resolvedBridge}</p>}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ol>

                {phase.exitBridge && (
                  <footer className="pf-exit-bridge">
                    <small>PHASE BRIDGE → NEXT PHASE</small>
                    <p>{phase.exitBridge}</p>
                  </footer>
                )}
              </section>
            ))}
          </main>

          <footer className="pf-footer">
            <div>
              <strong>Twitch DJ Program Clearance Guide:</strong>{' '}
              <span className="pf-clearance is-twitch">✓ TWITCH DJ CLEARED</span> tracks are released via participating
              major/indie distributors (UMG, WMG, Sony, EMPIRE — live stream only, mute VOD track).{' '}
              <span className="pf-clearance is-verify">⚠ VERIFY CATALOG</span> flags tracks to confirm in the Twitch DJ
              Catalog before going live.
              {data.complianceRule ? ` ${data.complianceRule}` : ''}
            </div>
            <div className="pf-footer-links">
              <a href="/">← Back to Live Stage</a>
              <a href="/control">Open Control Deck →</a>
            </div>
          </footer>
        </>
      )}
    </div>
  );
}
