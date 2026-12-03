import { ChevronDown, ExternalLink } from 'lucide-react';
import {
  ALL_UNIQUE_EXERCISES,
  NUOBELL_MAX_KG,
  NUOBELL_MIN_KG,
  NUOBELL_STEP_KG,
  PROGRAM_PROTOCOLS,
  SESSIONS,
  SPREADSHEET_TITLE,
  SPREADSHEET_URL,
} from '../data/sheetData';
import { AppSettings, ScheduleMode, ThemePreference, WorkoutLogEntry } from '../types';
import {
  formatDumbbellSetup,
  formatWeight,
  getEffectiveTargetSets,
  getWorkingWeightKg,
  resolveExerciseAtLevel,
} from '../utils/progression';
import { ExerciseIllustration } from './ExerciseIllustration';

interface PlanViewProps {
  entries: WorkoutLogEntry[];
  settings: AppSettings;
  healthConnected: boolean;
  onOpenHealthSync: () => void;
  onSetExerciseWeight: (exerciseId: string, weightKg: number) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
}

const SCHEDULE_2X = [
  { day: 'W1 Tue', session: 'A' },
  { day: 'W1 Fri', session: 'B' },
  { day: 'W2 Tue', session: 'A' },
  { day: 'W2 Fri', session: 'B' },
];

const SCHEDULE_3X = [
  { day: 'W1 Mon', session: 'A' },
  { day: 'W1 Wed', session: 'B' },
  { day: 'W1 Fri', session: 'A' },
  { day: 'W2 Mon', session: 'B' },
  { day: 'W2 Wed', session: 'A' },
  { day: 'W2 Fri', session: 'B' },
];

export function PlanView({
  entries,
  settings,
  healthConnected,
  onOpenHealthSync,
  onSetExerciseWeight,
  onUpdateSettings,
}: PlanViewProps) {
  const schedule = settings.scheduleMode === '2x' ? SCHEDULE_2X : SCHEDULE_3X;
  const weightedExercises = ALL_UNIQUE_EXERCISES.filter((ex) => !ex.isBodyweight);

  return (
    <div className="stack-gap">
      {/* Compact Header */}
      <section className="card stack-gap-sm">
        <div className="section-header" style={{ alignItems: 'center' }}>
          <div>
            <h2 className="section-title">Full-Body A/B Plan</h2>
            <p className="section-desc">{SPREADSHEET_TITLE}</p>
          </div>
          <a
            href={SPREADSHEET_URL}
            target="_blank"
            rel="noreferrer"
            className="btn btn-secondary btn-sm"
          >
            <ExternalLink size={14} />
            <span>Open Sheet</span>
          </a>
        </div>

        {/* Compact Weekly Schedule */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', paddingTop: 4 }}>
          <span style={{ fontSize: 13, fontWeight: 700 }}>Weekly Schedule</span>
          <div style={{ display: 'flex', gap: 6 }}>
            {(['2x', '3x'] as ScheduleMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                className={`chip-btn ${settings.scheduleMode === mode ? 'is-active' : ''}`}
                onClick={() => onUpdateSettings({ scheduleMode: mode })}
              >
                {mode === '2x' ? '2x/wk (Tue & Fri)' : '3x/wk (A-B-A)'}
              </button>
            ))}
          </div>
        </div>

        <div className="schedule-row">
          {schedule.map((slot) => (
            <div key={slot.day} className="schedule-chip">
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{slot.day}</span>
              <span className={`badge ${slot.session === 'A' ? 'badge-a' : 'badge-b'}`}>
                {slot.session}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Collapsible Session A & B Reference */}
      {(['A', 'B'] as const).map((id) => {
        const session = SESSIONS[id];
        return (
          <details key={id} className="card guide-accordion" open={id === 'A'}>
            <summary className="guide-accordion-summary">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className={`badge ${id === 'A' ? 'badge-a' : 'badge-b'}`}>
                  {session.name}
                </span>
                <strong style={{ fontSize: 14 }}>{session.focus}</strong>
              </div>
              <ChevronDown size={16} style={{ flexShrink: 0, color: 'var(--text-muted)' }} />
            </summary>

            <div className="clean-list" style={{ marginTop: 12 }}>
              {session.exercises.map((exRaw) => {
                const ex = resolveExerciseAtLevel(exRaw, settings.exerciseLevels);
                const dialKg = getWorkingWeightKg(ex, settings.exerciseWeights, entries);
                return (
                  <div key={`${id}-${ex.id}`} className="clean-list-row is-static">
                    <div className="clean-list-left">
                      <span className="clean-list-title">{ex.name}</span>
                      <span className="clean-list-sub">
                        {ex.grouping}
                        {!ex.isBodyweight ? ` · ${formatDumbbellSetup(ex)}` : ''}
                        {ex.progressionLadder ? ` · Lvl ${ex.currentLevel}/${ex.maxLevel}` : ''}
                      </span>
                      <details className="guide-ex-details">
                        <summary>
                          <ChevronDown size={13} />
                          <span>Form diagram &amp; cue</span>
                        </summary>
                        <div style={{ paddingTop: 6 }}>
                          <ExerciseIllustration
                            exerciseId={ex.id}
                            level={ex.currentLevel}
                            compact
                          />
                          <p className="guide-ex-cue">{ex.cue}</p>
                        </div>
                      </details>
                    </div>
                    <span className="clean-list-meta tabular-nums" style={{ flexShrink: 0 }}>
                      {getEffectiveTargetSets(ex, settings.mainSetCount)} ×{' '}
                      {ex.repRangeLabel.replace(' / leg', '/leg').replace(' / side', '/side')}
                      {ex.isBodyweight ? ' · BW' : ` · ${formatWeight(dialKg)} kg`}
                    </span>
                  </div>
                );
              })}
            </div>
          </details>
        );
      })}

      {/* Collapsible Nuobell 232 Dial Settings */}
      <details className="card guide-accordion">
        <summary className="guide-accordion-summary">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <strong style={{ fontSize: 15 }}>Nuobell 232 Dial Settings</strong>
            <span className="badge badge-neutral">2–32 kg · ±2 kg</span>
          </div>
          <ChevronDown size={16} style={{ flexShrink: 0, color: 'var(--text-muted)' }} />
        </summary>

        <div className="clean-list" style={{ marginTop: 12 }}>
          {weightedExercises.map((ex) => {
            const dialKg = getWorkingWeightKg(ex, settings.exerciseWeights, entries);
            return (
              <div key={ex.id} className="clean-list-row is-static">
                <div className="clean-list-left">
                  <span className="clean-list-title">{ex.name}</span>
                  <span className="clean-list-sub">{formatDumbbellSetup(ex)}</span>
                </div>
                <div className="weight-stepper is-compact" aria-label={`Nuobell weight for ${ex.name}`}>
                  <button
                    type="button"
                    className="stepper-btn"
                    aria-label={`Decrease ${ex.name} weight by ${NUOBELL_STEP_KG} kg`}
                    disabled={dialKg <= NUOBELL_MIN_KG}
                    onClick={() => onSetExerciseWeight(ex.id, dialKg - NUOBELL_STEP_KG)}
                  >
                    -
                  </button>
                  <span className="weight-value tabular-nums">{formatWeight(dialKg)} kg</span>
                  <button
                    type="button"
                    className="stepper-btn"
                    aria-label={`Increase ${ex.name} weight by ${NUOBELL_STEP_KG} kg`}
                    disabled={dialKg >= NUOBELL_MAX_KG}
                    onClick={() => onSetExerciseWeight(ex.id, dialKg + NUOBELL_STEP_KG)}
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </details>

      {/* Collapsible 4 Program Rules */}
      <details className="card guide-accordion">
        <summary className="guide-accordion-summary">
          <strong style={{ fontSize: 15 }}>How to Run It (4 Rules)</strong>
          <ChevronDown size={16} style={{ flexShrink: 0, color: 'var(--text-muted)' }} />
        </summary>

        <div className="clean-list" style={{ marginTop: 12 }}>
          {PROGRAM_PROTOCOLS.map((proto) => (
            <div key={proto.title} className="clean-list-row is-static" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
              <strong style={{ fontSize: 13 }}>{proto.title}</strong>
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{proto.coreRule}</span>
            </div>
          ))}
        </div>
      </details>

      {/* Compact Preferences */}
      <section className="card stack-gap-sm">
        <h3 className="section-title" style={{ fontSize: 15 }}>
          Preferences
        </h3>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 13, fontWeight: 600 }}>Appearance</span>
          <div style={{ display: 'flex', gap: 6 }}>
            {(['system', 'light', 'dark'] as ThemePreference[]).map((mode) => (
              <button
                key={mode}
                type="button"
                className={`chip-btn ${settings.theme === mode ? 'is-active' : ''}`}
                onClick={() => onUpdateSettings({ theme: mode })}
              >
                {mode[0].toUpperCase() + mode.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div>
            <span style={{ fontSize: 13, fontWeight: 600 }}>Google Health Sync</span>
            <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 8 }}>
              {healthConnected ? 'Connected' : 'Not connected'}
            </span>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenHealthSync}>
            Configure
          </button>
        </div>

        <label className="switch-label">
          <span style={{ fontSize: 13, fontWeight: 600 }}>Rest Timer Sound Chime</span>
          <input
            type="checkbox"
            className="switch-input"
            checked={settings.soundEnabled}
            onChange={(e) => onUpdateSettings({ soundEnabled: e.target.checked })}
          />
        </label>

        <label className="switch-label">
          <span style={{ fontSize: 13, fontWeight: 600 }}>Keep Screen Awake During Workouts</span>
          <input
            type="checkbox"
            className="switch-input"
            checked={settings.wakeLockEnabled}
            onChange={(e) => onUpdateSettings({ wakeLockEnabled: e.target.checked })}
          />
        </label>
      </section>
    </div>
  );
}
