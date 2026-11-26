import { useEffect, useState } from 'react';
import { Check, Play, RotateCcw, Square } from 'lucide-react';
import { playSideSwitchBeep, playTimerChime, triggerHapticFeedback } from '../utils/audio';

interface CarryTimerProps {
  targetSeconds: number;
  soundEnabled: boolean;
  onLogSeconds: (seconds: number) => void;
}

type CarryPhase = 'idle' | 'left' | 'switch' | 'right' | 'done';

export function CarryTimer({ targetSeconds, soundEnabled, onLogSeconds }: CarryTimerProps) {
  const [phase, setPhase] = useState<CarryPhase>('idle');
  const [elapsedInPhase, setElapsedInPhase] = useState(0);
  const [selectedTarget, setSelectedTarget] = useState(targetSeconds || 35);

  useEffect(() => {
    if (phase === 'idle' || phase === 'done') return;

    const timer = window.setInterval(() => {
      setElapsedInPhase((prev) => prev + 1);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    if (phase === 'left' && elapsedInPhase >= selectedTarget) {
      if (soundEnabled) playSideSwitchBeep();
      triggerHapticFeedback();
      setPhase('switch');
      setElapsedInPhase(0);
    } else if (phase === 'switch' && elapsedInPhase >= 5) {
      if (soundEnabled) playSideSwitchBeep();
      setPhase('right');
      setElapsedInPhase(0);
    } else if (phase === 'right' && elapsedInPhase >= selectedTarget) {
      if (soundEnabled) playTimerChime();
      triggerHapticFeedback();
      setPhase('done');
      setElapsedInPhase(0);
      onLogSeconds(selectedTarget);
    }
  }, [phase, elapsedInPhase, selectedTarget, soundEnabled, onLogSeconds]);

  const startCarry = () => {
    setPhase('left');
    setElapsedInPhase(0);
  };

  const stopEarly = () => {
    if (phase === 'left' && elapsedInPhase >= 5) {
      onLogSeconds(elapsedInPhase);
    } else if (phase === 'right') {
      onLogSeconds(selectedTarget);
    }
    setPhase('idle');
    setElapsedInPhase(0);
  };

  const remaining =
    phase === 'switch'
      ? Math.max(0, 5 - elapsedInPhase)
      : Math.max(0, selectedTarget - elapsedInPhase);

  return (
    <div className="carry-timer-box">
      <div className="carry-timer-header">
        <span className="carry-timer-title">Left / Right Carry Timer</span>
        <div className="carry-target-chips">
          {[30, 35, 40].map((sec) => (
            <button
              key={sec}
              type="button"
              disabled={phase !== 'idle' && phase !== 'done'}
              className={`chip-btn ${selectedTarget === sec ? 'is-active' : ''}`}
              onClick={() => setSelectedTarget(sec)}
            >
              {sec}s
            </button>
          ))}
        </div>
      </div>

      <div className="carry-timer-body">
        {phase === 'idle' && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={startCarry}>
            <Play size={14} />
            <span>Start {selectedTarget}s / side</span>
          </button>
        )}

        {(phase === 'left' || phase === 'switch' || phase === 'right') && (
          <div className="carry-live-row">
            <span className={`carry-phase-pill phase-${phase}`}>
              {phase === 'left' && 'Left Hand'}
              {phase === 'switch' && 'Switch Hands'}
              {phase === 'right' && 'Right Hand'}
            </span>
            <span className="carry-countdown tabular-nums">{remaining}s</span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={stopEarly}>
              <Square size={14} />
              <span>Stop</span>
            </button>
          </div>
        )}

        {phase === 'done' && (
          <div className="carry-live-row">
            <span className="carry-done-badge">
              <Check size={14} /> Logged {selectedTarget}s / side
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setPhase('idle')}
            >
              <RotateCcw size={14} />
              <span>Reset</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
