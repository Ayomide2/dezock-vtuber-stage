import { useEffect, useMemo, useRef, useState } from 'react';
import { CHANNEL_NAME } from '../engine/StageController';
import { REMOTE_URL, newCommandId, postCommand } from '../engine/liveApi';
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
  type StageState,
  type VenueId,
} from '../engine/types';

const HOSTS: HostId[] = ['team_blue_girl', 'team_blue_boy', 'kyle'];
const VENUES: VenueId[] = ['concert_stage', 'midnight_rooftop'];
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
const DANCE_CLIPS = DJ_CLIP_LIST.filter((c) => c.category === 'dance');
const REACTION_CLIPS = DJ_CLIP_LIST.filter((c) => c.category === 'reaction');

/** Host control deck. Zero-latency BroadcastChannel to the local stage + mirrored to the 1M1 API. */
export function ControlDeckPage() {
  const [state, setState] = useState<StageState>(initialState);
  const [online, setOnline] = useState(false);
  const [text, setText] = useState('');
  const [mood, setMood] = useState<Mood>('hype');
  const [speak, setSpeak] = useState(true);
  const [log, setLog] = useState<string[]>([]);
  const lastSeen = useRef(0);
  const channel = useRef<BroadcastChannel | null>(null);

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
      ch.close();
    };
  }, []);

  const send = (cmd: Command, label?: string) => {
    const cid = newCommandId();
    channel.current?.postMessage({ kind: 'cmd', cmd, cid });
    if (REMOTE_URL) void postCommand(cmd, cid);
    setLog((l) => [`${new Date().toLocaleTimeString()}  ${label ?? cmd.type}`, ...l].slice(0, 8));
  };

  const battle = state.battle;
  const now = state.nowPlaying;
  const queue = useMemo(() => state.queue, [state.queue]);

  return (
    <div className="deck">
      <header className="deck-head">
        <div>
          <h1>Control Deck</h1>
          <p>dezock × 1M1 · NYE 2027 launch party</p>
        </div>
        <div className="deck-status">
          <span className={`dot ${online ? 'ok' : 'off'}`} />
          {online ? 'Stage online' : REMOTE_URL ? 'No local stage — commands go via API' : 'No local stage detected'}
          <small>
            audio: {state.audioRunning ? state.audioMode : 'not started'} · voice: {state.voiceProvider} · api: {state.remote}
          </small>
        </div>
      </header>

      <div className="deck-grid">
        <section className="panel wide">
          <h3>Live Host Text (Masked Gesture &amp; Voice)</h3>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type what the host says on stream… (static Kitsune mask — hands gesture naturally while speaking)"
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
          <h3>Playlist Queue</h3>
          <ol className="queue">
            {queue.map((t) => {
              const playing = now?.track.id === t.id;
              const tag = battle?.options.find((o) => o.track.id === t.id)?.id;
              return (
                <li key={t.id} className={playing ? 'playing' : ''}>
                  <span className="q-title">{t.title}</span>
                  <span className="q-artist">{t.artist}</span>
                  <span className="q-meta">{[t.bpm ? `${Math.round(t.bpm)} BPM` : '', t.genre, t.phase].filter(Boolean).join(' · ')}</span>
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
