import { useEffect, useRef, useState } from 'react';
import { animate } from 'animejs';
import QRCode from 'qrcode';
import {
  BATTLE_MS,
  HOST_LABEL,
  SOURCE_LABEL,
  STUDIO_SHORT,
  STUDIO_URL,
  TWITCH_WEIGHT,
  WEB_WEIGHT,
  optionScore,
  type BattleOption,
  type StageState,
} from '../engine/types';

function useNow(ms: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), ms);
    return () => window.clearInterval(id);
  }, [ms]);
  return now;
}

const pad = (n: number) => String(Math.floor(n)).padStart(2, '0');

function formatClock(totalSec: number) {
  const s = Math.max(0, Math.floor(totalSec));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return d > 0 ? `${d}d ${pad(h)}:${pad(m)}:${pad(sec)}` : `${pad(h)}:${pad(m)}:${pad(sec)}`;
}

const mmss = (sec: number) => `${Math.floor(Math.max(0, sec) / 60)}:${pad(Math.max(0, sec) % 60)}`;

function EqIcon() {
  return (
    <span className="eq-icon" aria-hidden>
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

function NowPlayingCard({ state }: { state: StageState }) {
  const np = state.nowPlaying;
  const winner = np?.source === '1m1_5x_winner';
  return (
    <section className="card now-playing">
      <div className="eyebrow">
        <EqIcon />
        <span>NOW PLAYING</span>
        {state.swapping && <em className="swap-tag">VINYL SWAP</em>}
      </div>
      <h2 className="np-title">{np?.track.title ?? 'Warming up the decks…'}</h2>
      <p className="np-artist">{np?.track.artist ?? '1M1 × dezock'}</p>
      <div className="badges">
        {(np?.track.bpm || np?.track.genre) && (
          <span className="badge badge-bpm">
            {[np?.track.bpm ? `${Math.round(np.track.bpm)} BPM` : null, np?.track.genre].filter(Boolean).join(' · ')}
          </span>
        )}
        <span className={`badge ${winner ? 'badge-winner' : 'badge-auto'}`}>{np ? SOURCE_LABEL[np.source] : SOURCE_LABEL.playlist_auto}</span>
      </div>
    </section>
  );
}

function Option({ o, share, leading }: { o: BattleOption; share: number; leading: boolean }) {
  return (
    <div className={`opt ${o.id === 'A' ? 'opt-a' : 'opt-b'} ${leading ? 'opt-lead' : ''}`}>
      <span className="opt-chip">{o.id}</span>
      <div className="opt-text">
        <b>{o.track.title}</b>
        <small>{o.track.artist}</small>
      </div>
      <div className="opt-score">
        <b>{optionScore(o)}</b>
        <small>
          {Math.round(share * 100)}% · W{o.web} T{o.twitch}
        </small>
      </div>
    </div>
  );
}

function BattleCard({ state, now }: { state: StageState; now: number }) {
  const b = state.battle;
  if (!b) return null;
  const total = Math.max(1, b.endsAt - b.startedAt || BATTLE_MS);
  const t = state.loopRunning ? now : (state.pausedAt ?? now);
  const left = Math.max(0, b.endsAt - t);
  const elapsed = Math.min(1, Math.max(0, 1 - left / total));
  const [A, B] = b.options;
  const sa = optionScore(A);
  const sb = optionScore(B);
  const sum = sa + sb;
  const shareA = sum ? sa / sum : 0.5;
  return (
    <section className="card battle">
      <div className="eyebrow">
        <span>5-MIN NEXT SONG BATTLE</span>
        <em className="timer">{state.loopRunning ? mmss(Math.ceil(left / 1000)) : 'PAUSED'}</em>
      </div>
      <div className="progress">
        <i style={{ width: `${(elapsed * 100).toFixed(2)}%` }} />
      </div>
      <Option o={A} share={shareA} leading={sa > sb} />
      <Option o={B} share={1 - shareA} leading={sb > sa} />
      <div className="versus-bar" title="combined 5x Web + 1x Twitch">
        <i className="vb-a" style={{ width: `${shareA * 100}%` }} />
        <i className="vb-b" style={{ width: `${(1 - shareA) * 100}%` }} />
      </div>
      <div className="versus-legend">
        <span>
          {WEB_WEIGHT}× WEB · {TWITCH_WEIGHT}× TWITCH
        </span>
        <span>
          <b>{STUDIO_SHORT}</b> · <b>!vote 1/2</b>
        </span>
      </div>
    </section>
  );
}

function ClockCard({ state, now }: { state: StageState; now: number }) {
  const rem = (state.countdown.targetMs - now) / 1000;
  const done = rem <= 0;
  return (
    <section className="card clock">
      <div className="eyebrow">
        <span>EST MIDNIGHT · NYE 2027</span>
        {state.countdown.dryRun && <em className="swap-tag">DRY RUN</em>}
      </div>
      <div className="clock-digits">{done ? 'HAPPY NEW YEAR' : formatClock(Math.ceil(rem))}</div>
      <p className="clock-sub">New York • Toronto</p>
    </section>
  );
}

function NyeOverlay({ state, now }: { state: StageState; now: number }) {
  const rem = (state.countdown.targetMs - now) / 1000;
  const sec = Math.ceil(rem);
  const digitRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (digitRef.current && sec <= 10 && sec > 0) {
      animate(digitRef.current, { scale: [1.35, 1], duration: 700, ease: 'outQuint' });
    }
  }, [sec]);
  useEffect(() => {
    if (digitRef.current && rem <= 0 && rem > -40) {
      animate(digitRef.current, { scale: [0.8, 1], translateY: ['6%', '0%'], duration: 1200, ease: 'outQuint' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rem <= 0]);

  if (rem > 300 || rem <= -40) return null;
  if (rem <= 0) {
    return (
      <div className="nye nye-final">
        <div ref={digitRef} className="nye-hny">
          <span>HAPPY NEW YEAR</span>
          <strong>2027</strong>
        </div>
        <p>• 1M1 STORIES IS LIVE! •</p>
      </div>
    );
  }
  if (rem <= 10.5) {
    return (
      <div className="nye nye-count">
        <div ref={digitRef} className="nye-digit">
          {sec}
        </div>
      </div>
    );
  }
  return (
    <div className="nye nye-t5">
      <small>MIDNIGHT IN</small>
      <strong>T-{mmss(sec)}</strong>
    </div>
  );
}

function QrCard() {
  const [src, setSrc] = useState('');
  useEffect(() => {
    let live = true;
    QRCode.toDataURL(STUDIO_URL, { margin: 1, width: 440, errorCorrectionLevel: 'M', color: { dark: '#0e0e10', light: '#ffffff' } })
      .then((u) => live && setSrc(u))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);
  return (
    <section className="card qr">
      <div className="qr-img">{src ? <img src={src} alt={`QR code for ${STUDIO_URL}`} /> : null}</div>
      <div className="qr-copy">
        <span className="power">5× VOTE POWER</span>
        <b>Scan to pick the next song</b>
        <small>{STUDIO_SHORT}</small>
      </div>
    </section>
  );
}

function ShoutoutToast({ state, now }: { state: StageState; now: number }) {
  const s = state.shoutout;
  const ref = useRef<HTMLDivElement>(null);
  const visible = !!s && now - s.ts < 4800;
  useEffect(() => {
    if (s && ref.current) animate(ref.current, { translateY: ['-140%', '0%'], scale: [0.92, 1], duration: 800, ease: 'outQuint' });
  }, [s?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!s || !visible) return null;
  return (
    <div className="toast" ref={ref} key={s.id}>
      <span className="toast-bolt">5×</span>
      <b>POWER VOTE</b>
      <span className="toast-dash">—</span>
      <span className="toast-handle">@{s.handle}</span>
    </div>
  );
}

function SpeechBubble({ state, now }: { state: StageState; now: number }) {
  const sp = state.speech;
  const ref = useRef<HTMLDivElement>(null);
  const life = sp ? Math.max(6500, sp.text.length * 68) : 0;
  const visible = !!sp && now - sp.ts < life;
  useEffect(() => {
    if (sp && ref.current) animate(ref.current, { translateY: ['8%', '0%'], scale: [0.94, 1], duration: 650, ease: 'outQuint' });
  }, [sp?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!sp || !visible) return null;
  return (
    <div className="bubble" ref={ref} key={sp.id}>
      <span className="bubble-who">{HOST_LABEL[sp.host]}</span>
      <p>{sp.text}</p>
    </div>
  );
}

function CreatorCta({ now }: { now: number }) {
  // appears for 9 s of every 75 s
  const phase = Math.floor(now / 1000) % 75;
  const show = phase >= 20 && phase < 29;
  return (
    <div className={`cta ${show ? 'cta-on' : ''}`}>
      <img src="/assets/logo-1m1.png" alt="" />
      <span>
        Build your own interactive stage free • <b>1m1stories.com/studio</b>
      </span>
    </div>
  );
}

export function StageHud({ state }: { state: StageState }) {
  const now = useNow(250);
  return (
    <div className="hud">
      <div className="hud-tl">
        <NowPlayingCard state={state} />
        <BattleCard state={state} now={now} />
      </div>
      <div className="hud-tr">
        <ClockCard state={state} now={now} />
      </div>
      <ShoutoutToast state={state} now={now} />
      <NyeOverlay state={state} now={now} />
      <SpeechBubble state={state} now={now} />
      <div className="hud-br">
        <QrCard />
      </div>
      <CreatorCta now={now} />
    </div>
  );
}
