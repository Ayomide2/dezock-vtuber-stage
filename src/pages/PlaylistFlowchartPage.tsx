import { useEffect, useMemo, useState } from 'react';
import type { Track } from '../engine/types';

interface SpineRef {
  source?: 'mina_playgrnd_spine' | 'extended_nye_arc';
  chapterId?: string;
  videoTimestamp?: string;
  verifiedMinaRef?: string;
  genreTag?: string;
}

interface VoteBranch {
  id: 'A' | 'B';
  title: string;
  artist: string;
  label?: string;
  bpm?: number;
  camelotKey?: string;
  genre?: string;
  genreTag?: string;
  clearance?: string;
  whyItFits?: string;
}

interface MinaChapter {
  id: string;
  title: string;
  videoTimestamp: string;
  genreTag: string;
  spineRole?: string;
}

interface RawTransition {
  from?: string;
  to?: string;
  bpmDelta?: number;
  camelotMove?: string;
  note?: string;
  bridgeNote?: string;
  technique?: string;
  phaseChange?: boolean;
}

interface RawNode extends Track {
  index?: number;
  stage?: string;
  genreTag?: string;
  durationSec?: number;
  role?: string;
  technique?: string;
  isMidnightDrop?: boolean;
  unlockAtIso?: string;
  slotTimeEst?: string;
  spineRef?: SpineRef;
  voteBranches?: VoteBranch[];
}

interface RawPhase {
  id?: string;
  order?: number;
  name?: string;
  shortName?: string;
  title?: string;
  stage?: string;
  timeWindowEst?: string;
  unlockStartIso?: string;
  unlockEndIso?: string;
  bpmRange?: string | [number, number];
  actualBpmRange?: string;
  energyRange?: string;
  camelotArc?: string;
  goal?: string;
  trackIds?: string[];
  minaChapters?: string[];
}

interface RawFlowchart {
  version?: string;
  title?: string;
  subtitle?: string;
  audioPolicy?: string;
  audioPolicyNote?: string;
  twitchChannel?: string;
  twitchUrl?: string;
  votingUrl?: string;
  launchStartIso?: string;
  launchStartEst?: string;
  nyeTargetIso?: string;
  nyeTargetEst?: string;
  minaSpineChapters?: MinaChapter[];
  phases?: RawPhase[];
  nodes?: RawNode[];
  transitions?: RawTransition[];
}

interface RawPlaylist {
  tracks?: RawNode[];
}

interface FlowTrack extends RawNode {
  order: number;
  resolvedBridge?: string;
  resolvedTechnique?: string;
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
  accent: 'amber' | 'cyan' | 'rose' | 'violet' | 'emerald';
  tracks: FlowTrack[];
}

const ACCENTS: FlowPhase['accent'][] = ['amber', 'cyan', 'rose', 'violet', 'emerald'];

function clearanceMeta(clearance?: string): { kind: 'twitch' | 'verify' | 'other'; badge: string; detail: string } {
  const c = (clearance ?? '').toLowerCase();
  if (c === 'twitch_dj_catalog' || c.includes('twitch_dj')) {
    return { kind: 'twitch', badge: '✓ TWITCH DJ CLEARED', detail: 'Twitch DJ Program label (live stream only, mute VOD)' };
  }
  if (c === 'verify_twitch_catalog' || c.includes('verify')) {
    return { kind: 'verify', badge: '⚠ VERIFY CATALOG', detail: 'Confirm track in Twitch DJ Catalog before stream' };
  }
  return { kind: 'other', badge: (clearance || 'CURATED').toUpperCase(), detail: 'Verify clearance' };
}

function formatGenreLabel(tag?: string): string {
  switch ((tag ?? '').toLowerCase()) {
    case 'amapiano':
      return 'Amapiano';
    case 'afrobeats':
      return 'Afrobeats';
    case 'afrohouse':
      return 'Afro-House';
    case 'rnb':
      return 'R&B';
    case 'hiphop':
      return 'Hip-Hop';
    default:
      return tag || 'Open-Format';
  }
}

function formatCountdownShort(ms: number): string {
  if (ms <= 0) return 'now';
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  if (h >= 24) {
    const d = Math.floor(h / 24);
    return `${d}d ${h % 24}h`;
  }
  if (h > 0) return `${h}h ${m}m`;
  return `${Math.max(1, m)}m`;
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
        <span>MINA SPINE · BPM &amp; ENERGY PROGRESSION</span>
        <small>
          {Math.round(minBpm + 4)} BPM → Peak {Math.round(maxBpm - 4)} BPM
        </small>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="pf-arc-svg" role="img" aria-label="BPM progression curve">
        <defs>
          <linearGradient id="pfArcStroke" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#F5C469" />
            <stop offset="30%" stopColor="#38BDF8" />
            <stop offset="65%" stopColor="#FF4D6D" />
            <stop offset="100%" stopColor="#34D399" />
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
            <title>{`#${c.track.order} ${c.track.title} — ${c.track.bpm} BPM (${c.track.slotTimeEst ?? ''})`}</title>
          </g>
        ))}
      </svg>
    </div>
  );
}

/** `/playlist` — Time-Unlocking NYE 2027 DJ Flowchart built on the MINA Playgrnd Spine with 2-Option 5× Vote Branches. */
export function PlaylistFlowchartPage() {
  const [playlist, setPlaylist] = useState<RawPlaylist | null>(null);
  const [flowchart, setFlowchart] = useState<RawFlowchart | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activePhase, setActivePhase] = useState<string>('all');
  const [clearanceFilter, setClearanceFilter] = useState<'all' | 'twitch' | 'verify'>('all');
  const isAuthenticatedHost = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    if (params.get('host') === '1') return true;
    const hash = window.location.hash || '';
    if (hash.includes('token=')) return true;
    try {
      return Boolean(window.localStorage.getItem('dezock_stage_token') || window.localStorage.getItem('m1_mcp_token'));
    } catch {
      return false;
    }
  }, []);
  const [hostPreview, setHostPreview] = useState<boolean>(isAuthenticatedHost);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Refresh unlock state every 15 seconds so slots open live as time hits each mark
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 15_000);
    return () => window.clearInterval(id);
  }, []);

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

  const data = useMemo(() => {
    const byId = new Map<string, RawNode>();
    for (const t of playlist?.tracks ?? []) if (t?.id) byId.set(t.id, t);
    for (const n of flowchart?.nodes ?? []) {
      if (n?.id) {
        const base = byId.get(n.id);
        byId.set(n.id, base ? { ...base, ...n } : n);
      }
    }

    const edgeByFrom = new Map<string, RawTransition>();
    for (const e of flowchart?.transitions ?? []) {
      if (e?.from) edgeByFrom.set(e.from, e);
    }

    const phases: FlowPhase[] = (flowchart?.phases ?? []).map((rp, idx) => {
      const tracks: FlowTrack[] = (rp.trackIds ?? [])
        .map((id) => byId.get(id))
        .filter((x): x is RawNode => Boolean(x))
        .map((t, i) => {
          const edge = edgeByFrom.get(t.id);
          return {
            ...t,
            order: t.index ?? i + 1,
            resolvedBridge: edge?.bridgeNote ?? edge?.note ?? t.bridgeNote,
            resolvedTechnique: edge?.technique ?? t.technique,
            resolvedCamelotMove: edge?.camelotMove,
            resolvedBpmDelta: edge?.bpmDelta,
          };
        });
      const bpmRange =
        typeof rp.bpmRange === 'string'
          ? rp.bpmRange
          : Array.isArray(rp.bpmRange)
            ? `${rp.bpmRange[0]}–${rp.bpmRange[1]} BPM`
            : rp.actualBpmRange || 'Live Tempo';
      return {
        id: rp.id || `phase-${idx + 1}`,
        index: rp.order ?? idx + 1,
        title: rp.name || rp.title || `Phase ${idx + 1}`,
        bpmRange: bpmRange.includes('BPM') ? bpmRange : `${bpmRange} BPM`,
        timeWindow: rp.timeWindowEst,
        camelotArc: rp.camelotArc,
        vibe: rp.goal || '',
        accent: ACCENTS[idx % ACCENTS.length],
        tracks,
      };
    });

    const allTracks = phases.flatMap((p) => p.tracks);
    return {
      title: flowchart?.title || 're_kitsune · NYE 2027 Live Set Selections',
      subtitle:
        flowchart?.subtitle ||
        'Past Selections & Current Live 5× Vote on @re_kitsune · 10:00 PM EST Launch to NYE 2027 Midnight',
      twitchUrl: flowchart?.twitchUrl || 'https://www.twitch.tv/re_kitsune',
      votingUrl: flowchart?.votingUrl || 'https://1m1stories.com/c/dezock',
      launchStartEst: flowchart?.launchStartEst || 'Dec 30, 2026 · 10:00 PM EST',
      phases,
      allTracks,
    };
  }, [flowchart, playlist]);

  const stats = useMemo(() => {
    const bpms = data.allTracks.map((t) => t.bpm).filter((b): b is number => typeof b === 'number' && b > 0);
    let twitchCount = 0;
    let verifyCount = 0;
    let unlockedCount = 0;
    let activeSlotId: string | null = null;

    for (const t of data.allTracks) {
      const k = clearanceMeta(t.clearance).kind;
      if (k === 'twitch') twitchCount++;
      else if (k === 'verify') verifyCount++;
      const unlockMs = t.unlockAtIso ? Date.parse(t.unlockAtIso) : 0;
      if (!unlockMs || nowMs >= unlockMs) {
        unlockedCount++;
        activeSlotId = t.id;
      }
    }
    return {
      total: data.allTracks.length,
      minBpm: bpms.length ? Math.round(Math.min(...bpms)) : 0,
      maxBpm: bpms.length ? Math.round(Math.max(...bpms)) : 0,
      twitchCount,
      verifyCount,
      unlockedCount,
      activeSlotId,
    };
  }, [data.allTracks, nowMs]);

  const visiblePhases = useMemo(() => {
    return data.phases
      .filter((p) => activePhase === 'all' || p.id === activePhase)
      .map((p) => ({
        ...p,
        tracks: p.tracks.filter((t) => {
          if (!hostPreview) {
            const unlockMs = t.unlockAtIso ? Date.parse(t.unlockAtIso) : 0;
            const isUnlocked = !unlockMs || nowMs >= unlockMs;
            if (!isUnlocked) return false;
          }
          if (clearanceFilter === 'all') return true;
          return clearanceMeta(t.clearance).kind === clearanceFilter;
        }),
      }))
      .filter((p) => hostPreview || p.tracks.length > 0);
  }, [data.phases, activePhase, clearanceFilter, hostPreview, nowMs]);

  return (
    <div className="pf-page">
      <header className="pf-header">
        <div className="pf-brand">
          <div className="pf-eyebrow">
            <span className="pf-flap-tag">10:00 PM EST LAUNCH</span>
            <span className="pf-arrow">→</span>
            <span className="pf-flap-tag is-gold">NYE 2027 MIDNIGHT</span>
            <span className="pf-sep">•</span>
            <span>RE_KITSUNE · MUSIC + VOICE + SELECTED SFX</span>
          </div>
          <h1>{data.title}</h1>
          <p>{hostPreview ? data.subtitle : 'Audience view: Past Selections & Current Vote only. Upcoming setlist stays private to host.'}</p>
        </div>
        <nav className="pf-nav" aria-label="Stage navigation">
          <a className="pf-btn pf-btn-primary" href="/">
            Live Stage ↗
          </a>
          <a className="pf-btn" href="/control">
            Producer Deck
          </a>
          <a className="pf-btn" href={data.votingUrl} target="_blank" rel="noreferrer">
            5× Vote Page ↗
          </a>
          <a className="pf-btn" href={data.twitchUrl} target="_blank" rel="noreferrer">
            Twitch @re_kitsune ↗
          </a>
        </nav>
      </header>

      {loading ? (
        <div className="pf-state-card">Loading MINA-spine time-unlocking NYE 2027 flowchart…</div>
      ) : error ? (
        <div className="pf-state-card is-error">{error}</div>
      ) : (
        <>
          <section className="pf-overview">
            <div className="pf-kpis">
              <div className="pf-kpi is-emerald">
                <small>LIVE UNLOCKED</small>
                <strong>
                  {stats.unlockedCount}/{stats.total}
                </strong>
                <span>{data.launchStartEst}</span>
              </div>
              <div className="pf-kpi">
                <small>TEMPO ARC</small>
                <strong>
                  {stats.minBpm}–{stats.maxBpm}
                </strong>
                <span>BPM Progression</span>
              </div>
              <div className="pf-kpi">
                <small>TWITCH DJ CLEARED</small>
                <strong>{stats.twitchCount}</strong>
                <span>Major / Indie Labels</span>
              </div>
              <div className="pf-kpi is-amber">
                <small>VERIFY CATALOG</small>
                <strong>{stats.verifyCount}</strong>
                <span>Confirm Pre-Stream</span>
              </div>
            </div>
            <BpmArcChart tracks={data.allTracks} />
          </section>

          {/* Phase Ribbon */}
          <section className="pf-ribbon" aria-label="Set phase flow">
            <button
              type="button"
              className={`pf-ribbon-pill ${activePhase === 'all' ? 'is-active' : ''}`}
              onClick={() => setActivePhase('all')}
            >
              <small>ALL PHASES</small>
              <strong>Full Night Arc ({stats.total})</strong>
              <span>MINA Spine → A/B Vote Branches</span>
            </button>
            {data.phases.map((phase) => (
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
                    {phase.tracks.length} slots{phase.timeWindow ? ` · ${phase.timeWindow}` : ''}
                  </span>
                </button>
              </div>
            ))}
          </section>

          {/* Filter + Host Preview Toolbar */}
          <div className="pf-toolbar">
            <div className="pf-filters" role="group" aria-label="Filter by clearance">
              <button
                type="button"
                className={clearanceFilter === 'all' ? 'is-active' : ''}
                onClick={() => setClearanceFilter('all')}
              >
                All Slots ({stats.total})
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
            </div>

            {isAuthenticatedHost && (
              <button
                type="button"
                className={`pf-preview-toggle ${hostPreview ? 'is-active' : ''}`}
                onClick={() => setHostPreview((v) => !v)}
              >
                {hostPreview ? 'Host Preview ON (Showing Locked)' : 'Host Preview: Reveal Locked Slots'}
              </button>
            )}
          </div>

          {/* Time-Unlocking Spine + 2-Option Branching Flowchart */}
          <main className={`pf-lanes pf-lanes-timeline ${visiblePhases.length === 1 ? 'is-single' : ''}`}>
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
                    const unlockMs = track.unlockAtIso ? Date.parse(track.unlockAtIso) : 0;
                    const isUnlocked = !unlockMs || nowMs >= unlockMs;
                    const isCurrent = track.id === stats.activeSlotId && isUnlocked;
                    const canShow = isUnlocked || hostPreview;
                    const clr = clearanceMeta(track.clearance);
                    const spine = track.spineRef;

                    return (
                      <li key={track.id} className="pf-node-wrap">
                        <article
                          className={`pf-node ${track.isMidnightDrop ? 'is-midnight' : ''} ${isCurrent ? 'is-live-slot' : ''} ${!canShow ? 'is-locked' : ''}`}
                        >
                          <div className="pf-node-top">
                            <span className="pf-seq">
                              #{String(track.order).padStart(2, '0')} · {track.slotTimeEst || 'Scheduled'}
                            </span>
                            <span className={`pf-unlock-badge ${isUnlocked ? 'is-open' : 'is-locked'}`}>
                              {isCurrent
                                ? '● LIVE NOW'
                                : isUnlocked
                                  ? 'UNLOCKED'
                                  : `LOCKED · in ${formatCountdownShort(unlockMs - nowMs)}`}
                            </span>
                          </div>

                          {/* MINA Spine Anchor Pill */}
                          <div className="pf-spine-anchor">
                            <span className="pf-spine-tag">
                              {spine?.source === 'mina_playgrnd_spine' ? 'MINA SPINE' : 'EXTENDED NYE ARC'}
                              {spine?.videoTimestamp ? ` · ${spine.videoTimestamp}` : ''}
                            </span>
                            <span className="pf-genre-chip">{formatGenreLabel(spine?.genreTag || track.genreTag || track.genre)}</span>
                          </div>

                          {canShow ? (
                            <>
                              <div className="pf-title-row">
                                <div>
                                  <h3 className="pf-track-title">{track.title}</h3>
                                  <div className="pf-track-artist">
                                    {track.artist}
                                    {track.label ? <span className="pf-track-label"> · {track.label}</span> : null}
                                  </div>
                                </div>
                                <div className="pf-metrics">
                                  {track.bpm ? <span className="pf-pill pf-bpm">{Math.round(track.bpm)}</span> : null}
                                  {track.camelotKey ? <span className="pf-pill pf-key">{track.camelotKey.toUpperCase()}</span> : null}
                                </div>
                              </div>

                              <div className="pf-node-foot">
                                <span className="pf-genre">{[track.genre, track.role].filter(Boolean).join(' · ')}</span>
                                <span className={`pf-clearance is-${clr.kind}`} title={clr.detail}>
                                  {clr.badge}
                                </span>
                              </div>

                              {/* 2-Option 5x Vote Branch */}
                              {track.voteBranches && track.voteBranches.length > 0 && (
                                <div className="pf-branches">
                                  <div className="pf-branches-label">5× VOTE BRANCH → NEXT SLOT</div>
                                  <div className="pf-branches-grid">
                                    {track.voteBranches.map((br) => (
                                      <div key={br.id} className={`pf-branch is-${br.id.toLowerCase()}`}>
                                        <span className="pf-branch-pill">{br.id}</span>
                                        <div className="pf-branch-copy">
                                          <strong>{br.title}</strong>
                                          <small>
                                            {br.artist}
                                            {br.bpm ? ` · ${Math.round(br.bpm)} BPM` : ''}
                                            {br.camelotKey ? ` · ${br.camelotKey}` : ''}
                                          </small>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </>
                          ) : (
                            <div className="pf-locked-teaser">
                              <span className="pf-locked-title">Unlocks at {track.slotTimeEst || 'scheduled time'}</span>
                              <small>2-option 5× vote branch revealed live as the set reaches this slot.</small>
                            </div>
                          )}
                        </article>

                        {next && (
                          <div className="pf-bridge" aria-label="Musical transition to next slot">
                            <div className="pf-bridge-rail">
                              <span className="pf-bridge-arrow">↓</span>
                              {typeof track.resolvedBpmDelta === 'number' && (
                                <span className="pf-bridge-chip">
                                  {track.resolvedBpmDelta === 0
                                    ? '0 BPM'
                                    : `${track.resolvedBpmDelta > 0 ? '+' : ''}${Math.round(track.resolvedBpmDelta)} BPM`}
                                </span>
                              )}
                              {track.resolvedCamelotMove && (
                                <span className="pf-bridge-chip is-harmonic">{track.resolvedCamelotMove}</span>
                              )}
                              {track.resolvedTechnique && <span className="pf-bridge-chip">{track.resolvedTechnique}</span>}
                            </div>
                            {canShow && track.resolvedBridge && <p className="pf-bridge-note">{track.resolvedBridge}</p>}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </section>
            ))}
          </main>

          <footer className="pf-footer">
            <div>
              <strong>Audio Rule:</strong> <strong>Music</strong> + <strong>Character Voice (Jen · Fish Audio)</strong> +{' '}
              <strong>explicitly triggered SFX</strong> on{' '}
              <a href={data.twitchUrl} target="_blank" rel="noreferrer" style={{ color: '#f7c971' }}>
                twitch.tv/re_kitsune
              </a>
              . {hostPreview ? 'Host mode active: full upcoming setlist visible.' : 'Public view shows Past Selections & Current Vote only.'}
            </div>
            <div className="pf-footer-links">
              <a href="/">← Live Stage</a>
              <a href="/control">Producer Deck →</a>
            </div>
          </footer>
        </>
      )}
    </div>
  );
}
