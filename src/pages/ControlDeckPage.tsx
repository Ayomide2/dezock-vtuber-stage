import { useEffect, useMemo, useRef, useState } from 'react';
import { CHANNEL_NAME } from '../engine/StageController';
import { REMOTE_URL, TTS_URL, hasStageToken, newCommandId, postCommand, setStageToken } from '../engine/liveApi';
import { initialState } from '../engine/stageStore';
import { DJ_CLIP_LIST } from '../engine/spiderversePack';
import {
  HOST_SCRIPT_LINES,
  SCRIPT_CATEGORIES,
  type HostScriptLine,
  type ScriptCategoryId,
} from '../engine/hostScripts';
import {
  HOST_LABEL,
  SOURCE_LABEL,
  VENUE_LABEL,
  optionScore,
  type CameraPreset,
  type Command,
  type HostId,
  type Mood,
  type StageState,
  type VenueId,
} from '../engine/types';

const HOSTS: HostId[] = ['team_blue_girl', 'team_blue_boy', 'kyle'];
const VENUES: VenueId[] = ['split_flap_terminal', 'concert_stage', 'midnight_rooftop'];
const CAMERAS: Array<[CameraPreset, string]> = [
  ['booth_wide', 'Booth Wide'],
  ['turntable_macro', 'Turntable Macro'],
  ['host_closeup', 'Host Close-Up'],
];
const MOODS: Array<{ id: Mood; label: string }> = [
  { id: 'chill', label: 'Chill' },
  { id: 'warm', label: 'Warm' },
  { id: 'hype', label: 'Hype' },
  { id: 'celebrate', label: 'Celebrate' },
];
const DANCE_CLIPS = DJ_CLIP_LIST.filter((c) => c.category === 'dance');
const REACTION_CLIPS = DJ_CLIP_LIST.filter((c) => c.category === 'reaction');

function formatClockLeft(endsAt?: number, pausedAt?: number | null): string {
  if (!endsAt) return '05:00';
  const ref = pausedAt ?? Date.now();
  const remSec = Math.max(0, Math.floor((endsAt - ref) / 1000));
  const m = Math.floor(remSec / 60);
  const s = remSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * Broadcast Producer Deck (`/control`) for `re_kitsune` · NYE 2027 Live Stage.
 * Voice + Music only on Twitch (no SFX pads). Static porcelain Kitsune mask (no expression controls).
 * Technical settings, API token, raw log, camera debug & dry-run tools live inside Advanced / Settings.
 */
export function ControlDeckPage() {
  const [state, setState] = useState<StageState>(initialState);
  const [online, setOnline] = useState(false);
  const [text, setText] = useState('');
  const [mood, setMood] = useState<Mood>('hype');
  const [speak, setSpeak] = useState(true);
  const [copiedObs, setCopiedObs] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [tokenInput, setTokenInput] = useState('');
  const [tokenSaved, setTokenSaved] = useState(() => hasStageToken());
  const [scriptTab, setScriptTab] = useState<ScriptCategoryId>('launch');
  const [log, setLog] = useState<string[]>([]);
  const [, setClockTick] = useState(0);
  const lastSeen = useRef(0);
  const channel = useRef<BroadcastChannel | null>(null);
  const copyTimer = useRef(0);

  useEffect(() => {
    document.documentElement.classList.remove('is-stage');
    const ch = new BroadcastChannel(CHANNEL_NAME);
    channel.current = ch;
    ch.onmessage = (e: MessageEvent) => {
      const m = e.data as { kind?: string; state?: StageState };
      if (m?.kind === 'state' && m.state) {
        lastSeen.current = Date.now();
        setState(m.state);
        setOnline(true);
      }
    };
    ch.postMessage({ kind: 'hello' });
    const id = window.setInterval(() => {
      setOnline(Date.now() - lastSeen.current < 2500);
      if (Date.now() - lastSeen.current > 2500) ch.postMessage({ kind: 'hello' });
      setClockTick((t) => t + 1);
    }, 1000);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(copyTimer.current);
      ch.close();
    };
  }, []);

  const pushLog = (entry: string) => {
    setLog((l) => [`${new Date().toLocaleTimeString()}  ${entry}`, ...l].slice(0, 12));
  };

  const send = (cmd: Command, label?: string) => {
    const cid = newCommandId();
    channel.current?.postMessage({ kind: 'cmd', cmd, cid });
    if (REMOTE_URL) void postCommand(cmd, cid);
    pushLog(label ?? cmd.type);
  };

  const copyObsUrl = async () => {
    const obsUrl = `${window.location.origin}/?obs=1`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(obsUrl);
      } else {
        const ta = document.createElement('textarea');
        ta.value = obsUrl;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedObs(true);
      pushLog(`copied OBS URL: ${obsUrl}`);
      window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopiedObs(false), 2500);
    } catch {
      pushLog(`OBS URL: ${obsUrl}`);
    }
  };

  const saveToken = () => {
    setStageToken(tokenInput);
    const has = hasStageToken();
    setTokenSaved(has);
    setTokenInput('');
    pushLog(has ? '1M1 stage token saved locally' : '1M1 stage token cleared');
  };

  const submitSpeech = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    send({ type: 'say', text: trimmed, mood, speak }, speak ? `speak (${mood})` : `caption (${mood})`);
    setText('');
  };

  const speakScriptLine = (line: HostScriptLine) => {
    if (line.clip) {
      send({ type: 'playClip', clip: line.clip }, `move: ${line.clip}`);
    }
    send(
      { type: 'say', text: line.text, mood: line.mood, speak },
      speak ? `script (${line.label})` : `caption (${line.label})`,
    );
  };

  const loadScriptLine = (line: HostScriptLine) => {
    setText(line.text);
    setMood(line.mood);
  };

  const visibleScripts = useMemo(
    () => HOST_SCRIPT_LINES.filter((line) => line.category === scriptTab),
    [scriptTab],
  );

  const battle = state.battle;
  const now = state.nowPlaying;
  const queue = useMemo(() => state.queue, [state.queue]);
  const voiceLabel = state.voiceProvider && state.voiceProvider !== '—' ? state.voiceProvider : TTS_URL ? 'Fish Audio · Jen' : 'Web Speech';
  const activeGenre = now?.track.genre ?? 'Afro-House';

  const optA = battle?.options[0];
  const optB = battle?.options[1];
  const scoreA = optA ? optionScore(optA) : 0;
  const scoreB = optB ? optionScore(optB) : 0;
  const totalScore = scoreA + scoreB;
  const pctA = totalScore > 0 ? Math.round((scoreA / totalScore) * 100) : 50;
  const pctB = 100 - pctA;

  return (
    <div className="deck">
      {/* Top On-Air Producer Header */}
      <header className="deck-head">
        <div className="deck-brand">
          <div className="deck-eyebrow">
            <span className={`deck-live-pill ${online ? 'is-live' : REMOTE_URL ? 'is-api' : ''}`}>
              <i className="deck-live-dot" />
              {online ? 'ON AIR · LOCAL STAGE' : REMOTE_URL ? 'CLOUD API READY' : 'WAITING FOR STAGE'}
            </span>
            <span className="deck-badge-subtle">Voice + Music Only</span>
            <span className="deck-badge-subtle">Static Mask</span>
          </div>
          <h1>re_kitsune · NYE 2027 Live Deck</h1>
          <div className="deck-now-bar">
            {now ? (
              <>
                <span className="deck-now-label">NOW SPINNING</span>
                <strong>{now.track.title}</strong>
                <span className="deck-now-artist">{now.track.artist}</span>
                {now.track.bpm ? <span className="deck-pill-meta">{Math.round(now.track.bpm)} BPM</span> : null}
                <span className="deck-pill-genre">{activeGenre}</span>
              </>
            ) : (
              <span className="deck-now-artist">Connecting to stage playlist…</span>
            )}
          </div>
        </div>

        <nav className="deck-quick-links" aria-label="Broadcast links">
          <a className="deck-link-btn is-primary" href="/" target="_blank" rel="noreferrer">
            Live Stage ↗
          </a>
          <button type="button" onClick={() => void copyObsUrl()}>
            {copiedObs ? 'OBS URL Copied ✓' : 'Copy OBS URL'}
          </button>
          <a className="deck-link-btn" href="/playlist">
            Flowchart (/playlist)
          </a>
          <a className="deck-link-btn" href="https://1m1stories.com/studio?tab=live" target="_blank" rel="noreferrer">
            1m1 Studio ↗
          </a>
          <a className="deck-link-btn" href="https://www.twitch.tv/re_kitsune" target="_blank" rel="noreferrer">
            Twitch @re_kitsune ↗
          </a>
        </nav>
      </header>

      {/* Main Clean Producer Grid */}
      <div className="deck-grid">
        {/* 1. Speak as Kitsune (Jen · Fish Audio) */}
        <section className="panel wide deck-panel-voice">
          <div className="deck-panel-head">
            <div>
              <h2>Speak as Kitsune</h2>
              <p className="deck-panel-sub">
                Music ducks smoothly while Jen speaks. Hand gestures animate automatically beneath the static Kitsune mask.
              </p>
            </div>
            <span className="deck-voice-chip">{voiceLabel}</span>
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write a shoutout, intro, or NYE countdown line for Kitsune to deliver live…"
            rows={3}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.preventDefault();
                submitSpeech();
              }
            }}
          />
          <div className="deck-voice-controls">
            <div className="deck-mood-group" role="group" aria-label="Delivery mood">
              {MOODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`deck-chip ${mood === m.id ? 'is-active' : ''}`}
                  onClick={() => setMood(m.id)}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <div className="deck-voice-actions">
              <label className="deck-toggle">
                <input type="checkbox" checked={speak} onChange={(e) => setSpeak(e.target.checked)} />
                <span>Send audio</span>
              </label>
              <button type="button" className="primary" disabled={!text.trim()} onClick={submitSpeech}>
                {speak ? 'Speak Live' : 'Show Caption'}
              </button>
            </div>
          </div>

          <div className="deck-scripts">
            <div className="deck-scripts-head">
              <h3 className="deck-scripts-title">Launch Script &amp; Reusable Lines</h3>
              <div className="deck-mood-group" role="tablist" aria-label="Script categories">
                {SCRIPT_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={scriptTab === cat.id}
                    className={`deck-chip ${scriptTab === cat.id ? 'is-active' : ''}`}
                    onClick={() => setScriptTab(cat.id)}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="deck-scripts-list">
              {visibleScripts.map((line) => (
                <div key={line.id} className="deck-script-row">
                  <div className="deck-script-copy">
                    <div className="deck-script-meta">
                      <span>{line.label}</span>
                      <span className="deck-script-mood">{line.mood}</span>
                    </div>
                    <div className="deck-script-text" title={line.text}>
                      {line.text}
                    </div>
                  </div>
                  <div className="deck-script-btns">
                    <button type="button" onClick={() => loadScriptLine(line)}>
                      Edit
                    </button>
                    <button type="button" className="primary" onClick={() => speakScriptLine(line)}>
                      {speak ? 'Speak' : 'Show'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 2. DJ Genre Actions & Booth Moves */}
        <section className="panel deck-panel-actions">
          <div className="deck-panel-head">
            <div>
              <h2>DJ Moves &amp; Venue Shatter</h2>
              <p className="deck-panel-sub">Genre-mapped MINA choreography auto-runs when idle. Trigger any booth move or room switch live.</p>
            </div>
          </div>

          <h3>Genre &amp; Booth Choreography</h3>
          <div className="btns">
            {DANCE_CLIPS.map((c) => {
              const active = c.id === 'IDLE_GROOVE' ? !state.actionClip : state.actionClip?.clip === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={active ? 'active' : ''}
                  onClick={() => send({ type: 'playClip', clip: c.id }, `move: ${c.label}`)}
                >
                  {c.label}
                </button>
              );
            })}
          </div>

          <h3>Quick Reactions</h3>
          <div className="btns">
            {REACTION_CLIPS.map((c) => (
              <button
                key={c.id}
                type="button"
                className={state.actionClip?.clip === c.id ? 'active' : ''}
                onClick={() => send({ type: 'playClip', clip: c.id }, `react: ${c.label}`)}
              >
                {c.label}
              </button>
            ))}
          </div>

          <h3>Venue Shatter</h3>
          <div className="btns">
            {VENUES.map((v) => (
              <button
                key={v}
                type="button"
                className={state.venue === v ? 'active' : ''}
                disabled={!!state.sceneTransition}
                onClick={() => send({ type: 'shatterVenue', venue: v }, `venue: ${VENUE_LABEL[v]}`)}
              >
                {VENUE_LABEL[v]}
              </button>
            ))}
            <button
              type="button"
              className="warn"
              disabled={!!state.sceneTransition}
              onClick={() => send({ type: 'shatterVenue' }, 'shatter next venue')}
            >
              {state.sceneTransition ? 'Shattering…' : 'Shatter → Next'}
            </button>
          </div>
        </section>

        {/* 3. 5-Min Battle & Set Controls */}
        <section className="panel deck-panel-battle">
          <div className="deck-panel-head">
            <div>
              <h2>5-Min Battle &amp; Set Controls</h2>
              <p className="deck-panel-sub">1M1 web votes carry 5× power over Twitch chat (1×).</p>
            </div>
            <span className="deck-timer-badge">{formatClockLeft(battle?.endsAt, state.pausedAt)}</span>
          </div>

          {battle && optA && optB ? (
            <div className="deck-battle-card">
              <div className="deck-battle-row">
                <div className="deck-battle-opt">
                  <span className="deck-opt-tag is-a">A</span>
                  <div>
                    <strong>{optA.track.title}</strong>
                    <small>{optA.track.artist}</small>
                  </div>
                </div>
                <div className="deck-battle-score">
                  <strong>{scoreA} pts</strong>
                  <small>
                    {optA.web} web · {optA.twitch} chat
                  </small>
                </div>
              </div>

              <div className="deck-tally-bar" aria-label={`Option A ${pctA}% vs Option B ${pctB}%`}>
                <i className="is-a" style={{ width: `${pctA}%` }} />
                <i className="is-b" style={{ width: `${pctB}%` }} />
              </div>

              <div className="deck-battle-row">
                <div className="deck-battle-opt">
                  <span className="deck-opt-tag is-b">B</span>
                  <div>
                    <strong>{optB.track.title}</strong>
                    <small>{optB.track.artist}</small>
                  </div>
                </div>
                <div className="deck-battle-score">
                  <strong>{scoreB} pts</strong>
                  <small>
                    {optB.web} web · {optB.twitch} chat
                  </small>
                </div>
              </div>
            </div>
          ) : (
            <div className="deck-battle-empty">Waiting for next 5-minute vote round…</div>
          )}

          <div className="btns" style={{ marginTop: 16 }}>
            <button
              type="button"
              className={state.loopRunning ? 'active' : 'primary'}
              onClick={() => send({ type: 'loop', running: !state.loopRunning }, state.loopRunning ? 'pause 5-min loop' : 'resume 5-min loop')}
            >
              {state.loopRunning ? 'Pause 5-Min Loop' : 'Resume 5-Min Loop'}
            </button>
            <button
              type="button"
              className="primary"
              disabled={state.swapping}
              onClick={() => send({ type: 'nextSong' }, 'next track / vinyl swap')}
            >
              {state.swapping ? 'Swapping Vinyl…' : 'Next Track / Vinyl Swap'}
            </button>
          </div>

          <p className="deck-footnote">
            Audio rule enforced: only <strong>Music</strong> + <strong>Jen Fish Audio Voice</strong> reach the Twitch stream mix.
          </p>
        </section>

        {/* Up Next Queue */}
        <section className="panel wide">
          <div className="deck-panel-head" style={{ marginBottom: 10 }}>
            <h2 style={{ fontSize: 16 }}>Setlist Queue</h2>
            <a className="deck-text-link" href="/playlist">
              Time-Unlocking Flowchart →
            </a>
          </div>
          <ol className="queue">
            {queue.map((t) => {
              const playing = now?.track.id === t.id;
              const tag = battle?.options.find((o) => o.track.id === t.id)?.id;
              return (
                <li key={t.id} className={playing ? 'playing' : ''}>
                  <span className="q-title">{t.title}</span>
                  <span className="q-artist">{t.artist}</span>
                  <span className="q-meta">
                    {[t.bpm ? `${Math.round(t.bpm)} BPM` : '', t.camelotKey ?? '', t.genre, t.phase].filter(Boolean).join(' · ')}
                  </span>
                  {playing && now && <span className="q-tag">{SOURCE_LABEL[now.source]}</span>}
                  {tag && <span className="q-tag q-battle">BATTLE {tag}</span>}
                </li>
              );
            })}
            {!queue.length && <li className="q-empty">Waiting for the stage to load /tracks/playlist.json…</li>}
          </ol>
        </section>
      </div>

      {/* Collapsible Advanced / Settings Drawer (closed by default) */}
      <section className="deck-advanced">
        <button
          type="button"
          className="deck-advanced-toggle"
          aria-expanded={advancedOpen}
          onClick={() => setAdvancedOpen((v) => !v)}
        >
          <span>Advanced / Settings</span>
          <small>
            {advancedOpen ? 'Hide' : 'API Token · Camera · Host · Dry-Run · Event Log'}
            {' '}
            {advancedOpen ? '▴' : '▾'}
          </small>
        </button>

        {advancedOpen && (
          <div className="deck-advanced-body">
            <div className="deck-adv-grid">
              <div>
                <h3>1M1 Stage API Token (localStorage)</h3>
                <p className="deck-adv-hint">
                  Status: <strong>{tokenSaved ? 'Saved locally' : 'Not set'}</strong> · API: <strong>{state.remote}</strong>
                </p>
                <div className="row" style={{ marginTop: 8 }}>
                  <input
                    type="password"
                    className="deck-token-input"
                    value={tokenInput}
                    onChange={(e) => setTokenInput(e.target.value)}
                    placeholder="Paste M1_MCP_TOKEN or leave blank to clear…"
                  />
                  <button type="button" className="primary" onClick={saveToken}>
                    {tokenInput.trim() ? 'Save Token' : 'Clear Token'}
                  </button>
                </div>
              </div>

              <div>
                <h3>Camera Presets</h3>
                <div className="btns">
                  {CAMERAS.map(([c, label]) => (
                    <button
                      key={c}
                      type="button"
                      className={state.camera === c ? 'active' : ''}
                      onClick={() => send({ type: 'setCamera', camera: c }, `camera: ${label}`)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3>VTuber Host</h3>
                <div className="btns">
                  {HOSTS.map((h) => (
                    <button
                      key={h}
                      type="button"
                      className={state.host === h ? 'active' : ''}
                      onClick={() => send({ type: 'setHost', host: h }, `host: ${HOST_LABEL[h]}`)}
                    >
                      {HOST_LABEL[h]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3>Diagnostics &amp; Dry-Run Triggers</h3>
                <div className="btns">
                  <button type="button" onClick={() => send({ type: 'startAudio' }, 'start audio')}>
                    Start Audio on Stage
                  </button>
                  <button type="button" onClick={() => send({ type: 'shoutoutDemo' }, '5× shoutout demo')}>
                    5× Shoutout Demo
                  </button>
                  <button type="button" className="warn" onClick={() => send({ type: 'dryRunNye' }, 'NYE 10s dry-run')}>
                    Dry-Run NYE 10s Countdown
                  </button>
                </div>
              </div>
            </div>

            <div style={{ marginTop: 18 }}>
              <h3>Event Log</h3>
              <pre className="log">{log.join('\n') || '—'}</pre>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
