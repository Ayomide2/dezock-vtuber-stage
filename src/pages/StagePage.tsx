import { useCallback, useEffect, useRef, useState } from 'react';
import { StageController } from '../engine/StageController';
import { TurntableStage3D } from '../engine/TurntableStage3D';
import { useStageState } from '../engine/stageStore';
import { DjVtuberLayer } from '../components/DjVtuberLayer';
import { ConcertBackdropLayer, ConcertForegroundLayer } from '../components/ConcertEnvironmentLayer';
import { SceneShatterOverlay } from '../components/SceneShatterOverlay';
import { StageHud } from '../components/StageHud';

/** The 1920×1080 OBS Browser Source: WebGL booth + Cartoon stage + VTuber + Shatter FX + HUD. */
export function StagePage() {
  const stageElRef = useRef<HTMLDivElement>(null);
  const canvasHost = useRef<HTMLDivElement>(null);
  const stageRef = useRef<TurntableStage3D | null>(null);
  const [ctl] = useState(() => new StageController());
  const state = useStageState(ctl.store);
  const [hideAudioGate] = useState(() => {
    const qp = new URLSearchParams(window.location.search);
    const obs = qp.get('obs');
    const autoplay = qp.get('autoplay');
    return obs === '1' || obs === 'true' || autoplay === '1' || autoplay === 'true';
  });

  const getLevels = useCallback(() => ctl.audio.levels, [ctl]);
  const getStage = useCallback(() => stageRef.current, [ctl]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    document.documentElement.classList.add('is-stage');
    const host = canvasHost.current!;
    const stage = new TurntableStage3D(host, {
      getLevels: () => {
        ctl.audio.sample();
        return ctl.audio.levels;
      },
      getProgress: () => ctl.audio.progress,
    });
    stageRef.current = stage;
    ctl.attachStage(stage);
    void ctl.init();
    // expose a tiny debug hook for rehearsal from the devtools console
    (window as unknown as { stage: unknown }).stage = { ctl, stage };

    const gate = () => void ctl.tryStartAudio();
    window.addEventListener('pointerdown', gate);
    window.addEventListener('keydown', gate);
    return () => {
      window.removeEventListener('pointerdown', gate);
      window.removeEventListener('keydown', gate);
      ctl.attachStage(null);
      stage.dispose();
      stageRef.current = null;
      ctl.dispose();
      document.documentElement.classList.remove('is-stage');
    };
  }, [ctl]);

  useEffect(() => {
    stageRef.current?.setPlaying(state.audioRunning || state.nowPlaying !== null);
  }, [state.audioRunning, state.nowPlaying]);

  return (
    <div className="stage-viewport">
      <div className="stage" ref={stageElRef}>
        <ConcertBackdropLayer state={state} getLevels={getLevels} />
        <DjVtuberLayer state={state} getLevels={getLevels} getStage={getStage} />
        <div className="stage-canvas" ref={canvasHost} />
        <ConcertForegroundLayer state={state} getLevels={getLevels} />
        <div className="spiderverse-halftone" aria-hidden />
        <SceneShatterOverlay transition={state.sceneTransition} stageElRef={stageElRef} />
        <StageHud state={state} />
        {!state.audioRunning && !hideAudioGate && (
          <button className="audio-gate" onClick={() => void ctl.tryStartAudio()}>
            ▶ Click to start audio
          </button>
        )}
      </div>
    </div>
  );
}
