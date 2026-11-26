import { Pause, Play, Plus, Minus, SkipForward, Timer } from 'lucide-react';

interface RestTimerBarProps {
  secondsLeft: number;
  totalSeconds: number;
  isRunning: boolean;
  label: string;
  onTogglePause: () => void;
  onAdjust: (delta: number) => void;
  onSkip: () => void;
}

export function RestTimerBar({
  secondsLeft,
  totalSeconds,
  isRunning,
  label,
  onTogglePause,
  onAdjust,
  onSkip,
}: RestTimerBarProps) {
  const safeTotal = Math.max(1, totalSeconds);
  const progress = Math.max(0, Math.min(1, secondsLeft / safeTotal));
  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formatted = `${mins}:${String(secs).padStart(2, '0')}`;

  return (
    <aside className="rest-timer-dock" aria-live="polite" aria-label="Rest timer">
      <div
        className="rest-timer-progress"
        style={{ transform: `scaleX(${progress})` }}
        aria-hidden="true"
      />
      <div className="rest-timer-content">
        <div className="rest-timer-left">
          <div className={`rest-timer-badge ${secondsLeft <= 5 && isRunning ? 'is-urgent' : ''}`}>
            <Timer size={15} />
            <span className="tabular-nums">{formatted}</span>
          </div>
          <span className="rest-timer-label">{label}</span>
        </div>

        <div className="rest-timer-actions">
          <button
            type="button"
            className="timer-ctrl-btn"
            onClick={() => onAdjust(-15)}
            aria-label="Subtract 15 seconds"
          >
            <Minus size={13} />
            <span>15</span>
          </button>
          <button
            type="button"
            className="timer-ctrl-btn"
            onClick={() => onAdjust(15)}
            aria-label="Add 15 seconds"
          >
            <Plus size={13} />
            <span>15</span>
          </button>
          <button
            type="button"
            className="timer-ctrl-btn is-primary"
            onClick={onTogglePause}
            aria-label={isRunning ? 'Pause rest timer' : 'Resume rest timer'}
          >
            {isRunning ? <Pause size={15} /> : <Play size={15} />}
          </button>
          <button
            type="button"
            className="timer-ctrl-btn"
            onClick={onSkip}
            aria-label="Skip rest timer"
          >
            <SkipForward size={15} />
          </button>
        </div>
      </div>
    </aside>
  );
}
