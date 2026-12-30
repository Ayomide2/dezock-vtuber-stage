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

function NowPlayingCard({ state, now }: { state: StageState; now: number }) {
  const np = state.nowPlaying;
  const winner = np?.source === '1m1_5x_winner';
  const elapsedSec = np ? Math.max(0, (now - np.startedAt) / 1000) : 0;
  // Smooth visual track scrubber progression (rolls gracefully over ~180 s loop)
  const pct = Math.min(96, Math.max(8, ((elapsedSec % 180) / 180) * 100));
  return (
    <section className={`card now-playing ${winner ? 'is-winner' : ''}`}>
      <div className="widget-grain" aria-hidden />
      <div className="np-top">
        <EqIcon />
        <span className="np-live">
          <i className="live-dot" />
          {state.swapping ? 'VINYL SWAP' : 'ON AIR'}
        </span>
      </div>
      <div className="np-center">
        <div className="np-meta">
          <h2 className="np-title">{np?.track.title ?? 'Warming up the decks…'}</h2>
          <p className="np-artist">{np?.track.artist ?? '1M1 × dezock'}</p>
        </div>
        <div className={`np-play-btn ${state.swapping ? 'is-swapping' : ''}`} aria-hidden>
          <span className="np-pause-bars">
            <i />
            <i />
          </span>
        </div>
      </div>
      <div className="hairline-scrub">
        <div className="scrub-track">
          <div className="scrub-fill" style={{ width: `${pct.toFixed(2)}%` }} />
          <span className="scrub-tick" style={{ left: `${pct.toFixed(2)}%` }} />
        </div>
      </div>
      <div className="np-foot">
        <span className="np-foot-left">
          {[np?.track.bpm ? `${Math.round(np.track.bpm)} BPM` : null, np?.track.genre].filter(Boolean).join(' · ')}
        </span>
        <span className={`np-foot-right ${winner ? 'is-gold' : ''}`}>
          {np ? SOURCE_LABEL[np.source] : SOURCE_LABEL.playlist_auto}
        </span>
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
        <b>{Math.round(share * 100)}%</b>
        <small>
          {optionScore(o)} pts · W{o.web} T{o.twitch}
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
  const pct = (elapsed * 100).toFixed(2);
  return (
    <section className="card battle">
      <div className="widget-grain" aria-hidden />
      <div className="battle-top">
        <span className="battle-kicker">NEXT SONG BATTLE</span>
        <em className="timer">{state.loopRunning ? mmss(Math.ceil(left / 1000)) : 'PAUSED'}</em>
      </div>
      <div className="hairline-scrub battle-scrub">
        <div className="scrub-track">
          <div className="scrub-fill" style={{ width: `${pct}%` }} />
          <span className="scrub-tick" style={{ left: `${pct}%` }} />
        </div>
      </div>
      <div className="opt-list">
        <Option o={A} share={shareA} leading={sa > sb} />
        <Option o={B} share={1 - shareA} leading={sb > sa} />
      </div>
      <div className="versus-bar" title="combined 5x Web + 1x Twitch">
        <i className="vb-a" style={{ width: `${shareA * 100}%` }} />
        <i className="vb-b" style={{ width: `${(1 - shareA) * 100}%` }} />
      </div>
      <div className="versus-legend">
        <span className="legend-meta">
          <em className="dot-web">{WEB_WEIGHT}× WEB</em>
          <span className="legend-sep">·</span>
          <em className="dot-twitch">{TWITCH_WEIGHT}× TWITCH</em>
        </span>
        <span className="legend-url">
          <b>{STUDIO_SHORT}</b>
        </span>
      </div>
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
        <NowPlayingCard state={state} now={now} />
        <BattleCard state={state} now={now} />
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
