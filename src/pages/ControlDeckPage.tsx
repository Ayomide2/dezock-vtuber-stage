import { useEffect, useMemo, useRef, useState } from 'react';
import { CHANNEL_NAME } from '../engine/StageController';
import { REMOTE_URL, TTS_URL, hasStageToken, newCommandId, postCommand, setStageToken } from '../engine/liveApi';
import { initialState } from '../engine/stageStore';
import { DJ_CLIP_LIST } from '../engine/spiderversePack';
import {
  HOST_LABEL,
  SOURCE_LABEL,
  VENUE_LABEL,
  optionScore,
  type CameraPreset,
  type Command,
  type Expression,
  type HostId,
  type Mood,
  type SfxKind,
  type StageState,
  type VenueId,
} from '../engine/types';

const HOSTS: HostId[] = ['team_blue_girl', 'team_blue_boy', 'kyle'];
const VENUES: VenueId[] = ['split_flap_terminal', 'concert_stage', 'midnight_rooftop'];
const EXPRESSIONS: Array<[Expression, string]> = [
  ['idle', 'Idle'],
  ['talking', 'Talking'],
  ['hype', 'Hype'],
];
const CAMERAS: Array<[CameraPreset, string]> = [
  ['booth_wide', 'Booth Wide'],
  ['turntable_macro', 'Turntable Macro'],
  ['host_closeup', 'Host Close-Up'],
];
const MOODS: Mood[] = ['chill', 'warm', 'hype', 'celebrate'];
const SFX_PADS: Array<[SfxKind, string]> = [
  ['riser', 'Riser'],
  ['vinyl_brake', 'Vinyl Brake'],
  ['drop_impact', 'Drop Impact'],
  ['transition_sweep', 'Transition Sweep'],
  ['crowd_swell', 'Crowd Swell'],
];
const DANCE_CLIPS = DJ_CLIP_LIST.filter((c) => c.category === 'dance');
const REACTION_CLIPS = DJ_CLIP_LIST.filter((c) => c.category === 'reaction');

/** Host control deck. Zero-latency BroadcastChannel to the local stage + mirrored to the 1M1 API. */
export function ControlDeckPage() {
  const [state, setState] = useState<StageState>(initialState);
  const [online, setOnline] = useState(false);
  const [text, setText] = useState('');
  const [mood, setMood] = useState<Mood>('hype');
  const [speak, setSpeak] = useState(true);
  const [copiedObs, setCopiedObs] = useState(false);
  const [tokenOpen, setTokenOpen] = useState(false);
  const [tokenInput, setTokenInput] = useState('');
  const [tokenSaved, setTokenSaved] = useState(() => hasStageToken());
  const [log, setLog] = useState<string[]>([]);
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
    }, 1000);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(copyTimer.current);
      ch.close();
    };
  }, []);

  const pushLog = (entry: string) => {
    setLog((l) => [`${new Date().toLocaleTimeString()}  ${entry}`, ...l].slice(0, 8));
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
    setTokenOpen(false);
    pushLog(has ? '1M1 stage token saved locally' : '1M1 stage token cleared');
  };

  const battle = state.battle;
  const now = state.nowPlaying;
  const queue = useMemo(() => state.queue, [state.queue]);
  const voiceLabel = state.voiceProvider && state.voiceProvider !== '—' ? state.voiceProvider : TTS_URL ? 'Fish Audio · Jen' : 'Web Speech';

  return (
    <div className="deck">
      <header className="deck-head">
        <div>
          <h1>Control Deck</h1>
          <p>dezock × 1M1 · NYE 2027 launch party</p>
          <div className="btns" style={{ marginTop: 12 }}>
            <button className="primary" onClick={() => void copyObsUrl()}>
              {copiedObs ? 'Copied OBS URL (/?obs=1) ✓' : 'Copy OBS URL (/?obs=1)'}
            </button>
            <a
              href="/playlist"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                font: '700 13px var(--font)',
                color: 'var(--ink)',
                background: '#1f2128',
                border: '1px solid var(--line)',
                borderRadius: 10,
                padding: '10px 14px',
                textDecoration: 'none',
              }}
            >
              Playlist Flowchart (/playlist) ↗
            </a>
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                font: '700 13px var(--font)',
                color: 'var(--muted)',
                background: '#15161a',
                border: '1px solid var(--line)',
                borderRadius: 10,
                padding: '10px 14px',
                textDecoration: 'none',
              }}
            >
              Open Live Stage ↗
            </a>
            <button onClick={() => setTokenOpen((v) => !v)}>
              {tokenSaved ? '1M1 Token: Set' : 'Set 1M1 Token'}
            </button>
          </div>
        </div>
        <div className="deck-status">
          <span className={`dot ${online ? 'ok' : 'off'}`} />
          {online ? 'Stage online' : REMOTE_URL ? 'No local stage — commands go via API' : 'No local stage detected'}
          <small>
            audio: {state.audioRunning ? state.audioMode : 'not started'} · voice: <strong>{voiceLabel}</strong> · api: {state.remote}
          </small>
        </div>
      </header>

      {tokenOpen && (
        <section className="panel" style={{ marginBottom: 16 }}>
          <h3>1M1 Live Stage Auth Token (stored locally in browser — never committed)</h3>
          <div className="row" style={{ marginTop: 6 }}>
            <input
              type="password"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="Paste M1_MCP_TOKEN or leave blank to clear…"
              style={{
                flex: 1,
                minWidth: 240,
                background: '#0e0e10',
                color: 'var(--ink)',
                border: '1px solid var(--line)',
                borderRadius: 10,
                padding: '10px 12px',
                font: '500 14px var(--font)',
              }}
            />
            <button className="primary" onClick={saveToken}>
              {tokenInput.trim() ? 'Save Token' : 'Clear Token'}
            </button>
          </div>
        </section>
      )}

      <div className="deck-grid">
        <section className="panel wide">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 10 }}>
            <h3 style={{ margin: 0 }}>Live Host Text (Masked Gesture &amp; Voice)</h3>
            <span
              style={{
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                padding: '4px 10px',
                borderRadius: 99,
                background: 'rgba(59, 130, 246, 0.16)',
                border: '1px solid rgba(59, 130, 246, 0.45)',
                color: '#93c5fd',
              }}
            >
              Voice: {voiceLabel}
            </span>
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type what the host says on stream… (routed to Fish Audio · Jen — static Kitsune mask, hands gesture while speaking)"
            rows={3}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && text.trim()) {
                send({ type: 'say', text: text.trim(), mood, speak }, 'say');
                setText('');
              }
            }}
          />
          <div className="row">
            <label>
              Mood
              <select value={mood} onChange={(e) => setMood(e.target.value as Mood)}>
                {MOODS.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <label className="check">
              <input type="checkbox" checked={speak} onChange={(e) => setSpeak(e.target.checked)} /> Send &amp; Speak
            </label>
            <button
              className="primary"
              disabled={!text.trim()}
              onClick={() => {
                send({ type: 'say', text: text.trim(), mood, speak }, speak ? 'say + speak' : 'say');
                setText('');
              }}
            >
              {speak ? 'Send & Speak' : 'Send'}
            </button>
          </div>
        </section>

        <section className="panel wide">
          <h3>DJ Transition SFX Pads</h3>
          <div className="btns">
            {SFX_PADS.map(([sfx, label]) => (
              <button key={sfx} className={sfx === 'drop_impact' ? 'warn' : ''} onClick={() => send({ type: 'playSfx', sfx }, `sfx: ${label}`)}>
                {label}
              </button>
            ))}
          </div>
          <h3>Prepared DJ Moves (Kitsune Spider-Verse)</h3>
          <div className="btns">
            {DANCE_CLIPS.map((c) => {
              const active = c.id === 'IDLE_GROOVE' ? !state.actionClip : state.actionClip?.clip === c.id;
              return (
                <button
                  key={c.id}
                  className={active ? 'active' : ''}
                  onClick={() => send({ type: 'playClip', clip: c.id }, `clip: ${c.label}`)}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
          <h3>One-Click Reactions</h3>
          <div className="btns">
            {REACTION_CLIPS.map((c) => (
              <button
                key={c.id}
                className={state.actionClip?.clip === c.id ? 'active' : ''}
                onClick={() => send({ type: 'playClip', clip: c.id }, `react: ${c.label}`)}
              >
                {c.label}
              </button>
            ))}
          </div>
        </section>

        <section className="panel">
          <h3>VTuber Host</h3>
          <div className="btns">
            {HOSTS.map((h) => (
              <button key={h} className={state.host === h ? 'active' : ''} onClick={() => send({ type: 'setHost', host: h }, HOST_LABEL[h])}>
                {HOST_LABEL[h]}
              </button>
            ))}
          </div>
          <h3>Expression</h3>
          <div className="btns">
            {EXPRESSIONS.map(([e, label]) => (
              <button key={e} className={state.expression === e ? 'active' : ''} onClick={() => send({ type: 'setExpression', expression: e }, label)}>
                {label}
              </button>
            ))}
          </div>
          <h3>Camera</h3>
          <div className="btns">
            {CAMERAS.map(([c, label]) => (
              <button key={c} className={state.camera === c ? 'active' : ''} onClick={() => send({ type: 'setCamera', camera: c }, label)}>
                {label}
              </button>
            ))}
          </div>
          <h3>Venue &amp; Scene Shatter</h3>
          <div className="btns">
            {VENUES.map((v) => (
              <button
                key={v}
                className={state.venue === v ? 'active' : ''}
                disabled={!!state.sceneTransition}
                onClick={() => send({ type: 'shatterVenue', venue: v }, `shatter -> ${VENUE_LABEL[v]}`)}
              >
                {VENUE_LABEL[v]}
              </button>
            ))}
            <button className="warn" disabled={!!state.sceneTransition} onClick={() => send({ type: 'shatterVenue' }, 'shatter next scene')}>
              {state.sceneTransition ? 'Shattering…' : 'Shatter → Next Scene'}
            </button>
          </div>
        </section>

        <section className="panel">
          <h3>5-Min Auto-Poll Loop</h3>
          <div className="btns">
            <button className={state.loopRunning ? 'active' : ''} onClick={() => send({ type: 'loop', running: !state.loopRunning }, state.loopRunning ? 'pause loop' : 'start loop')}>
              {state.loopRunning ? 'Pause Loop' : 'Start Loop'}
            </button>
            <button onClick={() => send({ type: 'nextSong' }, 'next song / force vinyl swap')} disabled={state.swapping}>
              {state.swapping ? 'Swapping…' : 'Next Song / Force Vinyl Swap'}
            </button>
            <button onClick={() => send({ type: 'shoutoutDemo' }, '5× shoutout demo')}>Trigger 5× Shoutout Demo</button>
            <button className="warn" onClick={() => send({ type: 'dryRunNye' }, 'NYE 10s dry-run')}>
              Dry-Run NYE 10s Countdown &amp; Speech
            </button>
            <button onClick={() => send({ type: 'startAudio' }, 'start audio')}>Start Audio on Stage</button>
          </div>
          {battle && (
            <div className="mini-battle">
              {battle.options.map((o) => (
                <div key={o.id}>
                  <b>{o.id}</b> {o.track.title} — <span>{optionScore(o)} pts</span> <small>(W{o.web}×5 + T{o.twitch})</small>
                </div>
              ))}
            </div>
          )}
          <h3>Log</h3>
          <pre className="log">{log.join('\n') || '—'}</pre>
        </section>

        <section className="panel wide">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h3 style={{ margin: 0 }}>Playlist Queue</h3>
            <a href="/playlist" style={{ fontSize: 12, fontWeight: 700, color: 'var(--amber)', textDecoration: 'none' }}>
              View Full NYE 2027 Flowchart →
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
    </div>
  );
}
