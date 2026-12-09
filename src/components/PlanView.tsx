import { ChevronDown, Cloud, ExternalLink } from 'lucide-react';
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
import { AppSettings, HealthSnapshot, ThemePreference, WorkoutLogEntry } from '../types';
import { CloudSyncState } from '../utils/cloudSync';
import { formatHealthSyncAge, isHealthSnapshotFresh } from '../utils/healthSync';
import {
  formatDumbbellSetup,
  formatWeight,
  getEffectiveTargetSets,
  getWorkingOrEstimatedWeight,
  resolveExerciseAtLevel,
} from '../utils/progression';
import { ExerciseIllustration } from './ExerciseIllustration';

interface PlanViewProps {
  entries: WorkoutLogEntry[];
  settings: AppSettings;
  healthData: HealthSnapshot | null;
  healthConnected: boolean;
  cloudUserEmail: string | null;
  cloudSyncState: CloudSyncState;
  onOpenHealthSync: () => void;
  onOpenCloudSync: () => void;
  onSetExerciseWeight: (exerciseId: string, weightKg: number) => void;
  onApplyEstimatedWeights?: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
}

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
  healthData,
  healthConnected,
  cloudUserEmail,
  cloudSyncState,
  onOpenHealthSync,
  onOpenCloudSync,
  onSetExerciseWeight,
  onApplyEstimatedWeights,
  onUpdateSettings,
}: PlanViewProps) {
  const weightedExercises = ALL_UNIQUE_EXERCISES.filter((ex) => !ex.isBodyweight);
  const estimatedCount = weightedExercises.filter(
    (ex) => getWorkingOrEstimatedWeight(ex, settings.exerciseWeights, entries).isEstimated,
  ).length;
  const syncAge = formatHealthSyncAge(healthData);
  const isFresh = isHealthSnapshotFresh(healthData, 2);

  const healthStatusLabel = healthConnected
    ? 'Connected'
    : healthData
    ? `Cached · ${syncAge}${!isFresh ? ' (stale)' : ''}`
    : 'Not connected';

  return (
    <div className="stack-gap">
      {/* Compact Header */}
      <section className="card stack-gap-sm">
        <div className="section-header" style={{ alignItems: 'center' }}>
          <div>
            <h2 className="section-title">3x/wk Alternating A/B Plan</h2>
            <p className="section-desc">
              {SPREADSHEET_TITLE} · 3x/wk Alternating
            </p>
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

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', paddingTop: 4 }}>
          <span style={{ fontSize: 13, fontWeight: 700 }}>3x / week · Alternating</span>
          <span className="badge badge-neutral">Next = opposite of last completed</span>
        </div>

        <div className="schedule-row">
          {SCHEDULE_3X.map((slot) => (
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
                const weightInfo = getWorkingOrEstimatedWeight(ex, settings.exerciseWeights, entries);
                const dialKg = weightInfo.weightKg;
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
                      {ex.isBodyweight
                        ? ' · BW'
                        : dialKg !== null
                        ? ` · ${weightInfo.isEstimated ? '~' : ''}${formatWeight(dialKg, settings.decimalFormat)} kg${weightInfo.isEstimated ? ' est.' : ''}`
                        : ' · Not set'}
                    </span>
                  </div>
                );
              })}
            </div>
          </details>
        );
      })}

      {/* Collapsible NÜOBELL 232 Dial Settings */}
      <details className="card guide-accordion">
        <summary className="guide-accordion-summary">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <strong style={{ fontSize: 15 }}>NÜOBELL 232 Dial Settings</strong>
            <span className="badge badge-neutral">2–32 kg · ±2 kg</span>
          </div>
          <ChevronDown size={16} style={{ flexShrink: 0, color: 'var(--text-muted)' }} />
        </summary>

        <div className="clean-list" style={{ marginTop: 12 }}>
          {estimatedCount > 0 && onApplyEstimatedWeights && (
            <div className="clean-list-row is-static">
              <div className="clean-list-left">
                <span className="clean-list-title">Estimated starting weights</span>
                <span className="clean-list-sub">
                  Calculated from your logged lifts for {estimatedCount} unlogged exercise{estimatedCount === 1 ? '' : 's'}
                </span>
              </div>
              <button
                type="button"
                className="chip-btn is-active"
                onClick={onApplyEstimatedWeights}
              >
                Save all estimates
              </button>
            </div>
          )}
          {weightedExercises.map((ex) => {
            const weightInfo = getWorkingOrEstimatedWeight(ex, settings.exerciseWeights, entries);
            const dialKg = weightInfo.weightKg;
            return (
              <div key={ex.id} className="clean-list-row is-static">
                <div className="clean-list-left">
                  <span className="clean-list-title">{ex.name}</span>
                  <span className="clean-list-sub">
                    {formatDumbbellSetup(ex)}
                    {weightInfo.isEstimated ? ' · Est. from your logs' : ''}
                  </span>
                </div>
                <div className="weight-stepper is-compact" aria-label={`Nuobell weight for ${ex.name}`}>
                  <button
                    type="button"
                    className="stepper-btn"
                    aria-label={`Decrease ${ex.name} weight by ${NUOBELL_STEP_KG} kg`}
                    disabled={dialKg === null || dialKg <= NUOBELL_MIN_KG}
                    onClick={() =>
                      onSetExerciseWeight(ex.id, (dialKg ?? NUOBELL_MIN_KG) - NUOBELL_STEP_KG)
                    }
                  >
                    −
                  </button>
                  <span className="weight-value tabular-nums">
                    {dialKg !== null
                      ? `${weightInfo.isEstimated ? '~' : ''}${formatWeight(dialKg, settings.decimalFormat)} kg`
                      : 'Not set'}
                  </span>
                  <button
                    type="button"
                    className="stepper-btn"
                    aria-label={`Increase ${ex.name} weight by ${NUOBELL_STEP_KG} kg`}
                    disabled={dialKg !== null && dialKg >= NUOBELL_MAX_KG}
                    onClick={() =>
                      onSetExerciseWeight(
                        ex.id,
                        dialKg !== null ? dialKg + NUOBELL_STEP_KG : Math.max(NUOBELL_MIN_KG, ex.defaultWeightKg || 6),
                      )
                    }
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
        <h3 className="section-title" style={{ fontSize: 16 }}>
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
            <span style={{ fontSize: 13, fontWeight: 600 }}>Cloud Sync</span>
            <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 8 }}>
              {cloudUserEmail
                ? `${cloudSyncState === 'error' ? 'Error' : cloudSyncState === 'syncing' ? 'Syncing' : 'Synced'} · ${cloudUserEmail}`
                : 'Local only (this device)'}
            </span>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenCloudSync}>
            <Cloud size={14} />
            <span>{cloudUserEmail ? 'Manage' : 'Sign in'}</span>
          </button>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div>
            <span style={{ fontSize: 13, fontWeight: 600 }}>Google Health Sync</span>
            <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 8 }}>
              {healthStatusLabel}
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
