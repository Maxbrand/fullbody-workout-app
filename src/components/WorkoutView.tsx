import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Award,
  Check,
  ChevronDown,
  Clock,
  Copy,
  HelpCircle,
  Play,
  Trash2,
} from 'lucide-react';
import {
  NUOBELL_MAX_KG,
  NUOBELL_MIN_KG,
  NUOBELL_STEP_KG,
  SESSIONS,
  USER_PROFILE,
} from '../data/sheetData';
import {
  ActiveExerciseDraft,
  ActiveWorkoutDraft,
  AppSettings,
  ExerciseDefinition,
  GroupingType,
  HealthSnapshot,
  ProgressionStatus,
  SessionId,
  TableRowGrip,
  WorkoutLogEntry,
} from '../types';
import {
  getHealthTrainingSuggestion,
  hasLongRunToday,
  isHealthSnapshotFresh,
} from '../utils/healthSync';
import {
  checkLiveSetCeilingReached,
  clampNuobellWeight,
  computeProgressionForExercise,
  formatDumbbellSetup,
  formatWeight,
  getEffectiveTargetSets,
  getPlannedEntriesForDate,
  getRecommendedNextSession,
  getThisWeekCompletedSessionsCount,
  getWorkingOrEstimatedWeight,
  getWorkingWeightKg,
  isInBeginnerPhase,
  isPlannedEntry,
  resolveExerciseAtLevel,
} from '../utils/progression';
import { entriesToTSV } from '../utils/sheetsSync';
import { CarryTimer } from './CarryTimer';
import { ExerciseIllustration } from './ExerciseIllustration';
import { ModalDialog } from './ModalDialog';

interface WorkoutViewProps {
  entries: WorkoutLogEntry[];
  activeDraft: ActiveWorkoutDraft | null;
  settings: AppSettings;
  elapsedSeconds: number;
  healthData?: HealthSnapshot | null;
  healthConfigured?: boolean;
  onOpenHealthSync?: () => void;
  onSyncWorkoutToHealth?: (meta: {
    sessionName: string;
    startedAt: number;
    endedAt: number;
    entries: WorkoutLogEntry[];
    expressMode: boolean;
  }) => Promise<void>;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onSetExerciseLevel: (exerciseId: string, level: number) => void;
  onSetExerciseWeight: (
    exerciseId: string,
    weightKg: number,
    options?: { syncActiveDraft?: boolean },
  ) => void;
  onStartWorkout: (
    sessionId: SessionId,
    options: { expressMode: boolean; skipLegs: boolean; resumePlannedDate?: string },
  ) => void;
  onUpdateDraft: (updater: (prev: ActiveWorkoutDraft) => ActiveWorkoutDraft) => void;
  onDiscardDraft: () => void;
  onCompleteWorkout: (savedEntries: WorkoutLogEntry[], resumedPlannedDate?: string) => void;
  onStartRestTimer: (seconds: number, label: string) => void;
  onShowToast: (msg: string) => void;
}

const RPE_OPTIONS = [7, 7.5, 8, 8.5, 9, 9.5, 10];
const NUOBELL_WEIGHTS = Array.from(
  { length: (NUOBELL_MAX_KG - NUOBELL_MIN_KG) / NUOBELL_STEP_KG + 1 },
  (_, i) => NUOBELL_MIN_KG + i * NUOBELL_STEP_KG,
);

const SHORT_EXERCISE_NAMES: Record<string, string> = {
  'feet-elevated-push-ups': 'Push-ups',
  'single-arm-db-row': 'Lat Row',
  'bulgarian-split-squats': 'Split Squats',
  'db-bicep-curls': 'Curls',
  'overhead-triceps-ext': 'Overhead Triceps',
  'lateral-raises': 'Lateral Raises',
  'weighted-db-crunches': 'Crunches',
  'close-grip-floor-press': 'Floor Press',
  'table-inverted-rows': 'Table Rows',
  'half-kneeling-ohp': 'OHP',
  'hammer-curls': 'Hammer Curls',
  'reverse-crunches': 'Reverse Crunches',
  'dumbbell-rdls': 'RDLs',
};

function shortExerciseName(ex: ExerciseDefinition): string {
  return SHORT_EXERCISE_NAMES[ex.id] ?? ex.name;
}

function formatElapsed(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function WorkoutView({
  entries,
  activeDraft,
  settings,
  elapsedSeconds,
  healthData = null,
  healthConfigured = false,
  onOpenHealthSync,
  onSyncWorkoutToHealth,
  onUpdateSettings,
  onSetExerciseLevel,
  onSetExerciseWeight,
  onStartWorkout,
  onUpdateDraft,
  onDiscardDraft,
  onCompleteWorkout,
  onStartRestTimer,
  onShowToast,
}: WorkoutViewProps) {
  const recommendation = useMemo(() => getRecommendedNextSession(entries), [entries]);
  const plannedBatch = useMemo(() => getPlannedEntriesForDate(entries), [entries]);
  const weekSessionsCount = useMemo(() => getThisWeekCompletedSessionsCount(entries), [entries]);
  const beginnerPhase = useMemo(
    () => isInBeginnerPhase(entries, settings.beginnerStartedAt),
    [entries, settings.beginnerStartedAt],
  );
  const longRunToday = useMemo(() => hasLongRunToday(healthData), [healthData]);

  const [manualSessionOverride, setManualSessionOverride] = useState<SessionId | null>(null);
  const selectedSession = manualSessionOverride ?? recommendation.sessionId;
  const [expressMode, setExpressMode] = useState(false);
  const [skipLegsOverride, setSkipLegsOverride] = useState<boolean | null>(null);
  const skipLegs = expressMode ? true : skipLegsOverride ?? Boolean(longRunToday);

  const [activeBlock, setActiveBlock] = useState<GroupingType>('Superset 1');
  const [openWeightPickerId, setOpenWeightPickerId] = useState<string | null>(null);
  const [upNextTarget, setUpNextTarget] = useState<{
    exerciseId: string;
    setIdx: number;
  } | null>(null);
  const cardRefs = useRef<Record<string, HTMLElement | null>>({});
  const [infoExercise, setInfoExercise] = useState<ExerciseDefinition | null>(null);
  const [showFinishDialog, setShowFinishDialog] = useState(false);
  const [showDiscardDialog, setShowDiscardDialog] = useState(false);
  const [syncToHealth, setSyncToHealth] = useState(true);

  useEffect(() => {
    setManualSessionOverride(null);
  }, [recommendation.sessionId]);

  const sessionDef = SESSIONS[selectedSession];

  const progressionMap = useMemo(() => {
    const map: Record<string, ProgressionStatus> = {};
    for (const ex of [...SESSIONS.A.exercises, ...SESSIONS.B.exercises]) {
      map[ex.id] = computeProgressionForExercise(
        ex,
        entries,
        settings.exerciseLevels,
        settings.exerciseWeights,
        getEffectiveTargetSets(ex, settings.mainSetCount),
      );
    }
    return map;
  }, [entries, settings.mainSetCount, settings.exerciseLevels, settings.exerciseWeights]);

  useEffect(() => {
    if (activeDraft) {
      setActiveBlock('Superset 1');
      setUpNextTarget(null);
      setOpenWeightPickerId(null);
    }
  }, [activeDraft?.startedAt]);

  useEffect(() => {
    setUpNextTarget(null);
    setOpenWeightPickerId(null);
  }, [activeBlock]);

  // Launchpad (Pre-Workout)
  if (!activeDraft) {
    const visibleExercises =
      expressMode || skipLegs
        ? sessionDef.exercises.filter((e) => e.grouping !== 'Legs')
        : sessionDef.exercises;

    const healthHint = getHealthTrainingSuggestion(healthData);
    const lastAgoText =
      recommendation.daysSinceLast === null
        ? 'no workouts logged yet'
        : recommendation.daysSinceLast === 0
        ? 'last workout today'
        : recommendation.daysSinceLast === 1
        ? 'last workout 1 day ago'
        : `last workout ${recommendation.daysSinceLast} days ago`;

    return (
      <div className="stack-gap">
        {isHealthSnapshotFresh(healthData, 2) && healthHint && (
          <button
            type="button"
            className="health-pill-bar"
            onClick={onOpenHealthSync}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
              <Activity size={14} style={{ color: 'var(--session-a)', flexShrink: 0 }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {healthHint}
              </span>
            </span>
            {healthData?.source === 'sample' && (
              <span className="badge badge-amber" style={{ flexShrink: 0 }}>
                Sample
              </span>
            )}
          </button>
        )}

        <section className="card stack-gap">
          <div className="home-summary-strip">
            <div style={{ minWidth: 0 }}>
              <div className="home-next-line">
                Next: <strong>Session {recommendation.sessionId}</strong> · {lastAgoText}
              </div>
              <div className="home-week-sub tabular-nums">
                This week: <strong>{Math.min(weekSessionsCount, 3)} of 3</strong> sessions
                {weekSessionsCount > 3 ? ` (${weekSessionsCount} total)` : ''}
              </div>
            </div>
            <div className="week-progress-dots" aria-label={`${weekSessionsCount} of 3 sessions this week`}>
              {[0, 1, 2].map((idx) => (
                <span
                  key={idx}
                  className={`week-progress-pip ${idx < weekSessionsCount ? 'is-done' : ''}`}
                />
              ))}
            </div>
          </div>

          <div className="segmented-control" role="radiogroup" aria-label="Choose workout session">
            {(['A', 'B'] as SessionId[]).map((id) => {
              const isSelected = selectedSession === id;
              const isRec = recommendation.sessionId === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  className={`segmented-btn ${isSelected ? `is-active-${id.toLowerCase()}` : ''}`}
                  onClick={() => setManualSessionOverride(id)}
                >
                  <span>Session {id}</span>
                  {isRec && (
                    <span
                      className={`rec-dot ${id === 'B' ? 'is-b' : 'is-a'}`}
                      title="Recommended next"
                      aria-label="Recommended"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div>
            <h2 className="section-title">{sessionDef.name}</h2>
            <p className="section-desc">
              {sessionDef.focus} ·{' '}
              {expressMode
                ? '~18 min Express'
                : skipLegs
                ? '~20–24 min (no legs)'
                : settings.mainSetCount === 2
                ? '~20–24 min'
                : '~26–30 min'}
            </p>
            {selectedSession === recommendation.sessionId && (
              <p className="rec-reason">{recommendation.reason}</p>
            )}
          </div>

          {beginnerPhase && (
            <div className="beginner-hint-pill">
              First 2 weeks: {USER_PROFILE.beginnerHint}
            </div>
          )}

          <div className="clean-list">
            {visibleExercises.map((ex) => {
              const resolved = resolveExerciseAtLevel(ex, settings.exerciseLevels);
              const status = progressionMap[resolved.id];
              const dialKg =
                status?.recommendedWeightKg ??
                getWorkingWeightKg(resolved, settings.exerciseWeights, entries);
              const effectiveSets = getEffectiveTargetSets(
                resolved,
                settings.mainSetCount,
                expressMode,
                skipLegs,
              );
              const hasLadder = Boolean(resolved.progressionLadder?.length);
              return (
                <button
                  key={`${selectedSession}-${resolved.id}`}
                  type="button"
                  className="clean-list-row"
                  onClick={() => setInfoExercise(ex)}
                >
                  <div className="clean-list-left">
                    <span className="clean-list-title">{resolved.name}</span>
                    <span className="clean-list-sub">
                      {resolved.grouping}
                      {!resolved.isBodyweight ? ` · ${formatDumbbellSetup(resolved)}` : ''}
                      {hasLadder ? ` · Lvl ${resolved.currentLevel}/${resolved.maxLevel}` : ''}
                    </span>
                  </div>
                  <div className="clean-list-right">
                    <span className="clean-list-meta tabular-nums">
                      {effectiveSets} × {resolved.repRangeLabel.replace(' / leg', '/leg').replace(' / side', '/side')}
                    </span>
                    <span className="dial-pill tabular-nums" title={status?.isEstimatedWeight ? 'Estimated from your logged lifts' : undefined}>
                      {resolved.isBodyweight && !resolved.allowsAddedWeight
                        ? 'BW'
                        : dialKg !== null && dialKg > 0
                        ? `${status?.isEstimatedWeight ? '~' : ''}${formatWeight(dialKg, settings.decimalFormat)} kg`
                        : resolved.allowsAddedWeight
                        ? 'BW'
                        : 'Pick kg'}
                    </span>
                    {status?.state === 'level_up' && (
                      <span className="badge badge-a">
                        {hasLadder && (status.currentLevel ?? 1) < (status.maxLevel ?? 1)
                          ? `Lvl ${(status.currentLevel ?? 1) + 1}`
                          : '+2 kg'}
                      </span>
                    )}
                    {status?.state === 'deload' && (
                      <span className="badge badge-amber">−2 kg</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="launchpad-toggles">
            <label className="inline-switch">
              <input
                type="checkbox"
                className="switch-input"
                checked={skipLegs}
                disabled={expressMode}
                onChange={(e) => setSkipLegsOverride(e.target.checked)}
              />
              <span>
                Ran today? Skip legs
                {longRunToday && !expressMode ? ' (run detected today)' : ''}
              </span>
            </label>

            <div className="launchpad-options-row">
              <label className="inline-switch">
                <input
                  type="checkbox"
                  className="switch-input"
                  checked={expressMode}
                  onChange={(e) => setExpressMode(e.target.checked)}
                />
                <span>Express (skip legs · 2 sets)</span>
              </label>

              <div className="mini-segmented" role="radiogroup" aria-label="Main superset sets">
                {([2, 3] as const).map((count) => (
                  <button
                    key={count}
                    type="button"
                    role="radio"
                    aria-checked={settings.mainSetCount === count}
                    className={`mini-segmented-btn ${
                      settings.mainSetCount === count ? 'is-active' : ''
                    }`}
                    onClick={() => onUpdateSettings({ mainSetCount: count })}
                  >
                    {count} sets
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <button
              type="button"
              className={`btn btn-primary btn-lg btn-full ${
                selectedSession === 'B' ? 'is-session-b' : ''
              }`}
              onClick={() =>
                onStartWorkout(selectedSession, {
                  expressMode,
                  skipLegs,
                })
              }
            >
              <Play size={17} />
              <span>Start {sessionDef.name}</span>
            </button>

            {plannedBatch && (
              <button
                type="button"
                className="btn btn-ghost btn-sm btn-full"
                onClick={() =>
                  onStartWorkout(plannedBatch.sessionId, {
                    expressMode,
                    skipLegs,
                    resumePlannedDate: plannedBatch.date,
                  })
                }
              >
                Resume planned {plannedBatch.date} session
              </button>
            )}
          </div>
        </section>

        <ExerciseInfoDialog
          exercise={infoExercise}
          exerciseLevels={settings.exerciseLevels}
          exerciseWeights={settings.exerciseWeights}
          decimalFormat={settings.decimalFormat}
          progression={infoExercise ? progressionMap[infoExercise.id] : undefined}
          entries={entries}
          onSetExerciseLevel={onSetExerciseLevel}
          onSetExerciseWeight={onSetExerciseWeight}
          onClose={() => setInfoExercise(null)}
        />
      </div>
    );
  }

  // Active Workout Mode (Block-by-Block Focus)
  const activeSession = SESSIONS[activeDraft.sessionId];
  const activeExercises = activeSession.exercises.filter((ex) => {
    const d = activeDraft.exercises[ex.id];
    return d ? !d.skipped : true;
  });

  const availableBlocks: GroupingType[] = [];
  for (const ex of activeExercises) {
    if (!availableBlocks.includes(ex.grouping)) {
      availableBlocks.push(ex.grouping);
    }
  }

  const currentBlock: GroupingType = availableBlocks.includes(activeBlock)
    ? activeBlock
    : availableBlocks[0] ?? 'Superset 1';
  const currentBlockIdx = availableBlocks.indexOf(currentBlock);
  const nextBlock =
    currentBlockIdx >= 0 && currentBlockIdx < availableBlocks.length - 1
      ? availableBlocks[currentBlockIdx + 1]
      : null;

  const blockExercises = activeExercises.filter((e) => e.grouping === currentBlock);

  const totalSetsCount = activeExercises.reduce((sum, ex) => {
    const d = activeDraft.exercises[ex.id];
    if (!d || d.skipped) return sum;
    return sum + (d.targetSets ?? ex.targetSets);
  }, 0);
  const completedSetsCount = activeExercises.reduce((sum, ex) => {
    const d = activeDraft.exercises[ex.id];
    if (!d || d.skipped) return sum;
    return sum + d.completedSets.slice(0, d.targetSets).filter(Boolean).length;
  }, 0);

  const updateExerciseDraft = (
    exerciseId: string,
    updater: (ex: ActiveExerciseDraft) => ActiveExerciseDraft,
  ) => {
    onUpdateDraft((prev) => ({
      ...prev,
      exercises: {
        ...prev.exercises,
        [exerciseId]: updater(prev.exercises[exerciseId]),
      },
    }));
  };

  const computeNextSupersetTarget = (
    completedExId: string,
    updatedCompletedForEx: [boolean, boolean, boolean],
  ): {
    exerciseId: string | null;
    setIdx: number;
    label: string;
    shouldJump: boolean;
  } => {
    const paired = blockExercises.find((e) => e.id !== completedExId);
    if (paired) {
      const pairedDraft = activeDraft.exercises[paired.id];
      const pairedTargetSets = pairedDraft?.targetSets ?? paired.targetSets;
      const pairedNextIdx = pairedDraft
        ? pairedDraft.completedSets.slice(0, pairedTargetSets).findIndex((c) => !c)
        : -1;
      if (pairedNextIdx >= 0) {
        return {
          exerciseId: paired.id,
          setIdx: pairedNextIdx,
          label: `Next: ${shortExerciseName(paired)} · Set ${pairedNextIdx + 1}`,
          shouldJump: true,
        };
      }
    }

    const currentEx = blockExercises.find((e) => e.id === completedExId);
    const currentDraft = activeDraft.exercises[completedExId];
    const currentTargetSets = currentDraft?.targetSets ?? currentEx?.targetSets ?? 2;
    const sameNextIdx = updatedCompletedForEx.slice(0, currentTargetSets).findIndex((c) => !c);
    if (sameNextIdx >= 0 && currentEx) {
      return {
        exerciseId: completedExId,
        setIdx: sameNextIdx,
        label: `Next: ${shortExerciseName(currentEx)} · Set ${sameNextIdx + 1}`,
        shouldJump: false,
      };
    }

    return {
      exerciseId: null,
      setIdx: -1,
      label: nextBlock ? `${currentBlock} done · Next: ${nextBlock}` : 'All sets done · Ready to finish!',
      shouldJump: false,
    };
  };

  const handleToggleSetComplete = (exDef: ExerciseDefinition, setIdx: number) => {
    const draftEx = activeDraft.exercises[exDef.id];
    if (!draftEx) return;
    const willComplete = !draftEx.completedSets[setIdx];

    const nextCompleted = [...draftEx.completedSets] as [boolean, boolean, boolean];
    nextCompleted[setIdx] = willComplete;

    updateExerciseDraft(exDef.id, (cur) => {
      const nextSets = [...cur.sets] as [number | null, number | null, number | null];
      if (willComplete && nextSets[setIdx] === null) {
        nextSets[setIdx] = exDef.minReps ?? 8;
      }

      return {
        ...cur,
        completedSets: nextCompleted,
        sets: nextSets,
      };
    });

    if (willComplete) {
      const restSec = exDef.restSeconds || settings.defaultRestSeconds;
      const next = computeNextSupersetTarget(exDef.id, nextCompleted);
      onStartRestTimer(restSec, next.label);
      setUpNextTarget(
        next.exerciseId && next.setIdx >= 0
          ? { exerciseId: next.exerciseId, setIdx: next.setIdx }
          : null,
      );
      if (next.shouldJump && next.exerciseId) {
        const targetId = next.exerciseId;
        window.setTimeout(() => {
          cardRefs.current[targetId]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 80);
      }
    }
  };

  const handleStepReps = (exDef: ExerciseDefinition, setIdx: number, delta: number) => {
    updateExerciseDraft(exDef.id, (cur) => {
      const nextSets = [...cur.sets] as [number | null, number | null, number | null];
      const base = nextSets[setIdx] ?? exDef.minReps ?? 8;
      nextSets[setIdx] = Math.max(0, base + delta);
      return { ...cur, sets: nextSets };
    });
  };

  const handleDirectRepInput = (exerciseId: string, setIdx: number, raw: string) => {
    const parsed = raw.trim() === '' ? null : Math.max(0, Math.round(Number(raw)));
    updateExerciseDraft(exerciseId, (cur) => {
      const nextSets = [...cur.sets] as [number | null, number | null, number | null];
      nextSets[setIdx] = Number.isFinite(parsed as number) ? parsed : null;
      return { ...cur, sets: nextSets };
    });
  };

  const handleBuildSaveEntries = (): WorkoutLogEntry[] => {
    const out: WorkoutLogEntry[] = [];
    for (const exDefRaw of activeExercises) {
      const exDef = resolveExerciseAtLevel(exDefRaw, settings.exerciseLevels);
      const d = activeDraft.exercises[exDef.id];
      if (!d || d.skipped) continue;
      const targetSets = d.targetSets ?? exDef.targetSets;
      const hasAnySet = d.sets.slice(0, targetSets).some((v) => v !== null && v > 0);
      if (!hasAnySet) continue;

      const cleanSets: [number | null, number | null, number | null] = [
        d.sets[0] ?? null,
        d.sets[1] ?? null,
        targetSets >= 3 ? d.sets[2] ?? null : null,
      ];
      const loggedWeight =
        exDef.isBodyweight && !exDef.allowsAddedWeight ? 0 : d.weightKg ?? 0;

      let autoNote = d.notes.trim();
      if (!autoNote && checkLiveSetCeilingReached(exDef, cleanSets, targetSets)) {
        if (exDef.isBodyweight && exDef.progressionLadder && exDef.currentLevel < exDef.maxLevel) {
          autoNote = `Hit ${targetSets}×${exDef.maxReps} ceiling! Ready for Lvl ${
            exDef.currentLevel + 1
          }.`;
        } else if (!exDef.isBodyweight && loggedWeight > 0) {
          autoNote = `Hit ${targetSets}×${exDef.maxReps} ceiling! Try ${formatWeight(
            clampNuobellWeight(loggedWeight + NUOBELL_STEP_KG),
            settings.decimalFormat,
          )} kg next.`;
        }
      }

      out.push({
        id: `log-${activeDraft.date}-${activeDraft.sessionId}-${exDef.id}-${Date.now()}`,
        date: activeDraft.date,
        session: activeDraft.sessionId === 'A' ? 'Session A' : 'Session B',
        grouping: exDef.grouping,
        exerciseId: exDef.id,
        exercise: exDef.name,
        targetSets,
        sets: cleanSets,
        weightKg: loggedWeight,
        rpe: d.rpe,
        notes: autoNote,
        level: exDef.progressionLadder ? exDef.currentLevel : undefined,
        grip: exDef.id === 'table-inverted-rows' ? d.grip ?? settings.tableRowGrip ?? 'palms-away' : undefined,
        isPlanned: false,
      });
    }
    return out;
  };

  const previewEntries = handleBuildSaveEntries();
  const previewVolume = previewEntries.reduce((sum, e) => {
    const reps = e.sets.reduce<number>((s, v) => s + (v ?? 0), 0);
    return sum + reps * e.weightKg;
  }, 0);

  return (
    <div className="stack-gap">
      {/* Minimal Active Top Bar */}
      <div className="active-header-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className={`badge ${activeDraft.sessionId === 'A' ? 'badge-a' : 'badge-b'}`}>
            {activeSession.name}
          </span>
          <span className="quiet-meta tabular-nums">
            <Clock size={13} /> {formatElapsed(elapsedSeconds)}
          </span>
          <span className="quiet-meta tabular-nums">
            Sets {completedSetsCount}/{totalSetsCount}
          </span>
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setShowDiscardDialog(true)}
            aria-label="Cancel workout"
          >
            <Trash2 size={14} />
            <span>Cancel</span>
          </button>
          <button
            type="button"
            className={`btn btn-primary btn-sm ${
              activeDraft.sessionId === 'B' ? 'is-session-b' : ''
            }`}
            onClick={() => setShowFinishDialog(true)}
          >
            <Check size={14} />
            <span>Finish</span>
          </button>
        </div>
      </div>

      {/* Block Step Pills */}
      <div className="block-tabs" role="tablist" aria-label="Workout blocks">
        {availableBlocks.map((grp) => {
          const grpExercises = activeExercises.filter((e) => e.grouping === grp);
          const grpTotal = grpExercises.reduce((s, e) => {
            const d = activeDraft.exercises[e.id];
            if (!d || d.skipped) return s;
            return s + (d.targetSets ?? e.targetSets);
          }, 0);
          const grpDone = grpExercises.reduce((s, e) => {
            const d = activeDraft.exercises[e.id];
            if (!d || d.skipped) return s;
            return s + d.completedSets.slice(0, d.targetSets).filter(Boolean).length;
          }, 0);
          const isComplete = grpTotal > 0 && grpDone === grpTotal;

          return (
            <button
              key={grp}
              type="button"
              role="tab"
              aria-selected={currentBlock === grp}
              className={`block-tab-btn ${currentBlock === grp ? 'is-active' : ''} ${
                isComplete ? 'is-done' : ''
              }`}
              onClick={() => setActiveBlock(grp)}
            >
              <span>{grp}</span>
              <span className="block-tab-count tabular-nums">
                {isComplete ? (
                  <span className="block-tab-tick" aria-label="Completed">
                    <Check size={12} strokeWidth={2.75} />
                  </span>
                ) : (
                  `${grpDone}/${grpTotal}`
                )}
              </span>
            </button>
          );
        })}
      </div>

      <p className="block-hint">
        {currentBlock === 'Legs'
          ? 'Lower-body maintenance · Rest 60–90s between sets'
          : currentBlock === 'Finisher'
          ? 'Alternating shoulders & abs · Rest 45s between exercises'
          : 'Alternating superset · Rest 45–60s between exercises'}
      </p>

      {/* Active Block Exercises */}
      {blockExercises.map((exDefRaw) => {
        const exDef = resolveExerciseAtLevel(exDefRaw, settings.exerciseLevels);
        const draftEx = activeDraft.exercises[exDef.id];
        if (!draftEx) return null;

        const targetSets = draftEx.targetSets ?? exDef.targetSets;
        const status =
          progressionMap[exDef.id] ??
          computeProgressionForExercise(
            exDefRaw,
            entries,
            settings.exerciseLevels,
            settings.exerciseWeights,
            targetSets,
          );
        const doneSets = draftEx.completedSets.slice(0, targetSets).filter(Boolean).length;
        const allDone = doneSets === targetSets;
        const hitCeilingLive = checkLiveSetCeilingReached(exDef, draftEx.sets, targetSets);
        const hasNextLevel = Boolean(
          exDef.isBodyweight && exDef.progressionLadder && exDef.currentLevel < exDef.maxLevel,
        );
        const isUpNextCard = Boolean(upNextTarget?.exerciseId === exDef.id && !allDone);
        const showWeightPicker = openWeightPickerId === exDef.id;
        const needsTableSafety =
          exDef.id === 'table-inverted-rows' && !settings.tableSafetyAcknowledged;
        const gripValue: TableRowGrip = draftEx.grip ?? settings.tableRowGrip ?? 'palms-away';

        return (
          <article
            key={exDef.id}
            ref={(el) => {
              cardRefs.current[exDef.id] = el;
            }}
            className={`exercise-card ${allDone ? 'is-complete' : ''} ${
              hitCeilingLive ? 'is-ceiling-celebration' : ''
            } ${isUpNextCard ? 'is-up-next' : ''}`}
          >
            {needsTableSafety && (
              <div className="safety-banner" role="alert">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertTriangle size={15} style={{ flexShrink: 0 }} />
                  <span>{USER_PROFILE.tableSafetyNote}</span>
                </div>
                <button
                  type="button"
                  className="chip-btn is-active"
                  onClick={() => onUpdateSettings({ tableSafetyAcknowledged: true })}
                >
                  Got it
                </button>
              </div>
            )}

            <div className="exercise-head">
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <h3 className="exercise-name">{exDef.name}</h3>
                  <button
                    type="button"
                    className="subtle-icon-btn"
                    onClick={() => setInfoExercise(exDefRaw)}
                    aria-label={`Info and history for ${exDef.name}`}
                  >
                    <HelpCircle size={15} />
                  </button>
                  {isUpNextCard && upNextTarget && (
                    <span className="badge badge-b">Up next · Set {upNextTarget.setIdx + 1}</span>
                  )}
                </div>

                <p className="exercise-sub">
                  {exDef.repRangeLabel}
                  {!exDef.isBodyweight || exDef.allowsAddedWeight
                    ? ` · ${formatDumbbellSetup(exDef)}`
                    : ''}
                  {exDef.progressionLadder ? ` · Lvl ${exDef.currentLevel}/${exDef.maxLevel}` : ''}
                </p>

                {status?.lastSets.length ? (
                  <div className="exercise-last-line tabular-nums">
                    Last: {status.lastSets.join(', ')}{' '}
                    {exDef.isBodyweight
                      ? status.lastWeightKg && status.lastWeightKg > 0
                        ? `@ +${formatWeight(status.lastWeightKg, settings.decimalFormat)} kg`
                        : '(BW)'
                      : status.lastWeightKg
                      ? `@ ${formatWeight(status.lastWeightKg, settings.decimalFormat)} kg`
                      : ''}
                  </div>
                ) : status?.isEstimatedWeight && draftEx.weightKg !== null ? (
                  <div className="exercise-last-line tabular-nums">
                    Est. ~{formatWeight(status.recommendedWeightKg ?? draftEx.weightKg, settings.decimalFormat)} kg from your logged lifts — adjust freely
                  </div>
                ) : null}

                {/* Table Row Grip Toggle */}
                {exDef.id === 'table-inverted-rows' && (
                  <div className="grip-toggle-row">
                    <span style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>
                      Grip:
                    </span>
                    <div className="mini-segmented" role="radiogroup" aria-label="Table row grip">
                      {(
                        [
                          { id: 'palms-away', label: 'Palms away' },
                          { id: 'palms-toward', label: 'Palms toward you' },
                        ] as const
                      ).map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          role="radio"
                          aria-checked={gripValue === g.id}
                          className={`mini-segmented-btn ${gripValue === g.id ? 'is-active' : ''}`}
                          onClick={() => {
                            updateExerciseDraft(exDef.id, (cur) => ({ ...cur, grip: g.id }));
                            onUpdateSettings({ tableRowGrip: g.id });
                          }}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Live Ceiling Celebration OR Progression Guidance Badges */}
                {hitCeilingLive ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                    {exDef.isBodyweight ? (
                      exDef.allowsAddedWeight ? (
                        (() => {
                          const nextKg = clampNuobellWeight((draftEx.weightKg ?? 0) + NUOBELL_STEP_KG);
                          return (
                            <>
                              <span className="badge badge-a">
                                <Award size={11} /> Go heavier: try +{formatWeight(nextKg, settings.decimalFormat)} kg backpack
                              </span>
                              <button
                                type="button"
                                className="chip-btn is-active"
                                onClick={() =>
                                  onSetExerciseWeight(exDef.id, nextKg, { syncActiveDraft: false })
                                }
                              >
                                Save +{formatWeight(nextKg, settings.decimalFormat)} kg next
                              </button>
                            </>
                          );
                        })()
                      ) : (
                        <>
                          <span className="badge badge-a">
                            <Award size={11} />{' '}
                            {hasNextLevel
                              ? `Ceiling hit — Move up to Lvl ${exDef.currentLevel + 1}!`
                              : 'Ceiling hit!'}
                          </span>
                          {hasNextLevel && (
                            <button
                              type="button"
                              className="chip-btn is-active"
                              onClick={() => onSetExerciseLevel(exDef.id, exDef.currentLevel + 1)}
                            >
                              Level Up
                            </button>
                          )}
                        </>
                      )
                    ) : draftEx.weightKg !== null && draftEx.weightKg >= NUOBELL_MAX_KG ? (
                      <span className="badge badge-a">
                        <Award size={11} /> Ceiling hit at {NUOBELL_MAX_KG} kg max!
                      </span>
                    ) : draftEx.weightKg !== null ? (
                      (() => {
                        const nextKg = clampNuobellWeight(draftEx.weightKg + NUOBELL_STEP_KG);
                        const alreadyDialedNext =
                          (settings.exerciseWeights[exDef.id] ?? 0) >= nextKg;
                        return (
                          <>
                            <span className="badge badge-a">
                              <Award size={11} /> Go heavier next: try{' '}
                              {formatWeight(nextKg, settings.decimalFormat)} kg
                            </span>
                            <button
                              type="button"
                              className={`chip-btn ${alreadyDialedNext ? '' : 'is-active'}`}
                              disabled={alreadyDialedNext}
                              onClick={() =>
                                onSetExerciseWeight(exDef.id, nextKg, { syncActiveDraft: false })
                              }
                            >
                              {alreadyDialedNext
                                ? `Next: ${formatWeight(nextKg, settings.decimalFormat)} kg ✓`
                                : `Save ${formatWeight(nextKg, settings.decimalFormat)} kg next`}
                            </button>
                          </>
                        );
                      })()
                    ) : null}
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                    {status?.state === 'level_up' &&
                      (!exDef.isBodyweight || exDef.allowsAddedWeight) &&
                      status.recommendedWeightKg !== null && (
                        <>
                          <span className="badge badge-a">
                            Go heavier: try{' '}
                            {formatWeight(status.recommendedWeightKg, settings.decimalFormat)} kg
                          </span>
                          {(draftEx.weightKg ?? 0) < status.recommendedWeightKg && (
                            <button
                              type="button"
                              className="chip-btn is-active"
                              onClick={() =>
                                updateExerciseDraft(exDef.id, (cur) => ({
                                  ...cur,
                                  weightKg: status.recommendedWeightKg!,
                                }))
                              }
                            >
                              Try {formatWeight(status.recommendedWeightKg, settings.decimalFormat)} kg
                            </button>
                          )}
                        </>
                      )}

                    {status?.state === 'level_up' && exDef.isBodyweight && hasNextLevel && (
                      <>
                        <span className="badge badge-a">
                          Ready for Lvl {exDef.currentLevel + 1}!
                        </span>
                        <button
                          type="button"
                          className="chip-btn is-active"
                          onClick={() => onSetExerciseLevel(exDef.id, exDef.currentLevel + 1)}
                        >
                          Level Up
                        </button>
                      </>
                    )}

                    {status?.state === 'deload' && status.recommendedWeightKg !== null && (
                      <>
                        <span className="badge badge-amber">{status.headline}</span>
                        {(draftEx.weightKg ?? 0) > status.recommendedWeightKg && (
                          <button
                            type="button"
                            className="chip-btn"
                            onClick={() =>
                              updateExerciseDraft(exDef.id, (cur) => ({
                                ...cur,
                                weightKg: status.recommendedWeightKg!,
                              }))
                            }
                          >
                            Use {formatWeight(status.recommendedWeightKg, settings.decimalFormat)} kg
                          </button>
                        )}
                      </>
                    )}

                    {status?.state !== 'level_up' &&
                      status?.state !== 'deload' &&
                      exDef.isSmallMuscle &&
                      status?.lastSets.length > 0 && (
                        <span className="badge badge-neutral">Add reps first</span>
                      )}

                    {status?.state === 'close' && !exDef.isSmallMuscle && (
                      <span className="badge badge-amber">{status.headline}</span>
                    )}

                    {!exDef.isBodyweight &&
                      (draftEx.weightKg === null || (beginnerPhase && status?.state === 'new')) && (
                        <span className="beginner-inline-hint">{USER_PROFILE.beginnerHint}</span>
                      )}
                  </div>
                )}
              </div>

              {/* Weight Control: Bodyweight badge OR NÜOBELL 2–32 kg picker */}
              {exDef.isBodyweight && !exDef.allowsAddedWeight ? (
                <span className="badge badge-neutral">BW</span>
              ) : exDef.allowsAddedWeight ? (
                <div className="weight-stepper" aria-label="Added backpack weight">
                  <button
                    type="button"
                    className="stepper-btn"
                    aria-label="Decrease backpack weight by 2 kg"
                    disabled={(draftEx.weightKg ?? 0) <= 0}
                    onClick={() =>
                      updateExerciseDraft(exDef.id, (cur) => ({
                        ...cur,
                        weightKg: Math.max(0, (cur.weightKg ?? 0) - NUOBELL_STEP_KG),
                      }))
                    }
                  >
                    −
                  </button>
                  <button
                    type="button"
                    className="weight-value-btn tabular-nums"
                    onClick={() =>
                      setOpenWeightPickerId(showWeightPicker ? null : exDef.id)
                    }
                  >
                    {(draftEx.weightKg ?? 0) > 0
                      ? `+${formatWeight(draftEx.weightKg ?? 0, settings.decimalFormat)} kg`
                      : '+0 kg'}
                  </button>
                  <button
                    type="button"
                    className="stepper-btn"
                    aria-label="Increase backpack weight by 2 kg"
                    disabled={(draftEx.weightKg ?? 0) >= NUOBELL_MAX_KG}
                    onClick={() =>
                      updateExerciseDraft(exDef.id, (cur) => ({
                        ...cur,
                        weightKg: Math.min(NUOBELL_MAX_KG, (cur.weightKg ?? 0) + NUOBELL_STEP_KG),
                      }))
                    }
                  >
                    +
                  </button>
                </div>
              ) : draftEx.weightKg === null ? (
                <button
                  type="button"
                  className="chip-btn is-active"
                  onClick={() => setOpenWeightPickerId(showWeightPicker ? null : exDef.id)}
                >
                  Pick kg
                </button>
              ) : (
                <div className="weight-stepper" aria-label={`Weight for ${exDef.name}`}>
                  <button
                    type="button"
                    className="stepper-btn"
                    aria-label={`Decrease weight by ${NUOBELL_STEP_KG} kg`}
                    disabled={draftEx.weightKg <= NUOBELL_MIN_KG}
                    onClick={() =>
                      updateExerciseDraft(exDef.id, (cur) => ({
                        ...cur,
                        weightKg: clampNuobellWeight((cur.weightKg ?? NUOBELL_MIN_KG) - NUOBELL_STEP_KG),
                      }))
                    }
                  >
                    −
                  </button>
                  <button
                    type="button"
                    className="weight-value-btn tabular-nums"
                    onClick={() =>
                      setOpenWeightPickerId(showWeightPicker ? null : exDef.id)
                    }
                    title="Tap to open 2–32 kg picker"
                  >
                    {formatWeight(draftEx.weightKg, settings.decimalFormat)} kg
                  </button>
                  <button
                    type="button"
                    className="stepper-btn"
                    aria-label={`Increase weight by ${NUOBELL_STEP_KG} kg`}
                    disabled={draftEx.weightKg >= NUOBELL_MAX_KG}
                    onClick={() =>
                      updateExerciseDraft(exDef.id, (cur) => ({
                        ...cur,
                        weightKg: clampNuobellWeight((cur.weightKg ?? NUOBELL_MIN_KG) + NUOBELL_STEP_KG),
                      }))
                    }
                  >
                    +
                  </button>
                </div>
              )}
            </div>

            {/* Inline Tap-to-Select 2–32 kg NÜOBELL Grid (Zero Typing) */}
            {showWeightPicker && (!exDef.isBodyweight || exDef.allowsAddedWeight) && (
              <div className="weight-picker-grid" role="group" aria-label="Select NÜOBELL weight">
                {exDef.allowsAddedWeight && (
                  <button
                    type="button"
                    className={`weight-tile tabular-nums ${
                      (draftEx.weightKg ?? 0) === 0 ? 'is-active' : ''
                    }`}
                    onClick={() => {
                      updateExerciseDraft(exDef.id, (cur) => ({ ...cur, weightKg: 0 }));
                      setOpenWeightPickerId(null);
                    }}
                  >
                    0 kg
                  </button>
                )}
                {NUOBELL_WEIGHTS.map((w) => (
                  <button
                    key={w}
                    type="button"
                    className={`weight-tile tabular-nums ${
                      draftEx.weightKg === w ? 'is-active' : ''
                    }`}
                    onClick={() => {
                      updateExerciseDraft(exDef.id, (cur) => ({ ...cur, weightKg: w }));
                      setOpenWeightPickerId(null);
                    }}
                  >
                    {w}
                  </button>
                ))}
              </div>
            )}

            {exDef.isTimed && (
              <CarryTimer
                targetSeconds={35}
                soundEnabled={settings.soundEnabled}
                onLogSeconds={(sec) => {
                  const nextUnchecked = draftEx.completedSets
                    .slice(0, targetSets)
                    .findIndex((c) => !c);
                  const targetIdx = nextUnchecked === -1 ? 0 : nextUnchecked;
                  updateExerciseDraft(exDef.id, (cur) => {
                    const nextSets = [...cur.sets] as [
                      number | null,
                      number | null,
                      number | null,
                    ];
                    const nextCompleted = [...cur.completedSets] as [boolean, boolean, boolean];
                    nextSets[targetIdx] = sec;
                    nextCompleted[targetIdx] = true;
                    return { ...cur, sets: nextSets, completedSets: nextCompleted };
                  });
                  onStartRestTimer(exDef.restSeconds, `${shortExerciseName(exDef)} · Set ${targetIdx + 1}`);
                }}
              />
            )}

            <div className="sets-list">
              {Array.from({ length: targetSets }).map((_, setIdx) => {
                const isChecked = draftEx.completedSets[setIdx];
                const isUpNextSet = Boolean(
                  !isChecked &&
                    upNextTarget?.exerciseId === exDef.id &&
                    upNextTarget.setIdx === setIdx,
                );
                const val = draftEx.sets[setIdx];
                const stepAmount = exDef.isTimed ? 5 : 1;
                return (
                  <div
                    key={setIdx}
                    className={`set-row ${isChecked ? 'is-done' : ''} ${
                      isUpNextSet ? 'is-up-next-set' : ''
                    }`}
                  >
                    <span className="set-label">Set {setIdx + 1}</span>
                    <div className="rep-stepper">
                      <button
                        type="button"
                        className="stepper-btn"
                        aria-label={`Decrease set ${setIdx + 1}`}
                        onClick={() => handleStepReps(exDef, setIdx, -stepAmount)}
                      >
                        −
                      </button>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        className="rep-input tabular-nums"
                        aria-label={`Set ${setIdx + 1} ${exDef.isTimed ? 'seconds' : 'reps'}`}
                        placeholder={exDef.minReps ? String(exDef.minReps) : '—'}
                        value={val ?? ''}
                        onChange={(e) => handleDirectRepInput(exDef.id, setIdx, e.target.value)}
                      />
                      <button
                        type="button"
                        className="stepper-btn"
                        aria-label={`Increase set ${setIdx + 1}`}
                        onClick={() => handleStepReps(exDef, setIdx, stepAmount)}
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      className={`set-check-btn ${isChecked ? 'is-checked' : ''}`}
                      onClick={() => handleToggleSetComplete(exDef, setIdx)}
                      aria-label={`Mark set ${setIdx + 1} complete`}
                      aria-pressed={isChecked}
                    >
                      <Check size={17} />
                    </button>
                  </div>
                );
              })}
            </div>

            <details className="cue-details">
              <summary>
                <ChevronDown size={14} />
                <span>Notes, RPE &amp; Form Cue</span>
                {draftEx.rpe !== null && (
                  <span className="badge badge-neutral" style={{ marginLeft: 'auto' }}>
                    RPE {formatWeight(draftEx.rpe, settings.decimalFormat)}
                  </span>
                )}
              </summary>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 10 }}>
                <div className="rpe-row">
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>
                    RPE
                  </span>
                  <div className="rpe-chips">
                    {RPE_OPTIONS.map((rpeVal) => (
                      <button
                        key={rpeVal}
                        type="button"
                        className={`chip-btn ${draftEx.rpe === rpeVal ? 'is-active' : ''}`}
                        onClick={() =>
                          updateExerciseDraft(exDef.id, (cur) => ({
                            ...cur,
                            rpe: cur.rpe === rpeVal ? null : rpeVal,
                          }))
                        }
                      >
                        {formatWeight(rpeVal, settings.decimalFormat)}
                      </button>
                    ))}
                  </div>
                </div>

                <input
                  type="text"
                  className="notes-input"
                  placeholder="Optional note..."
                  value={draftEx.notes}
                  onChange={(e) =>
                    updateExerciseDraft(exDef.id, (cur) => ({
                      ...cur,
                      notes: e.target.value,
                    }))
                  }
                />

                <ExerciseIllustration
                  exerciseId={exDef.id}
                  level={exDef.currentLevel}
                  compact
                />

                <p style={{ margin: 0 }}>{exDef.cue}</p>
              </div>
            </details>
          </article>
        );
      })}

      {/* Bottom Block Navigation */}
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
        {nextBlock ? (
          <button
            type="button"
            className="btn btn-secondary btn-full"
            onClick={() => setActiveBlock(nextBlock)}
          >
            <span>Next: {nextBlock}</span>
            <ArrowRight size={16} />
          </button>
        ) : (
          <button
            type="button"
            className={`btn btn-primary btn-lg btn-full ${
              activeDraft.sessionId === 'B' ? 'is-session-b' : ''
            }`}
            onClick={() => setShowFinishDialog(true)}
          >
            <Check size={17} />
            <span>Finish &amp; Save {activeSession.name}</span>
          </button>
        )}
      </div>

      {/* Finish Session Summary Dialog */}
      <ModalDialog
        open={showFinishDialog}
        onClose={() => setShowFinishDialog(false)}
        title={`Finish ${activeSession.name}`}
        subtitle={`${activeDraft.date} · ${formatElapsed(elapsedSeconds)}`}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowFinishDialog(false)}
            >
              Keep Training
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={previewEntries.length === 0}
              onClick={async () => {
                const tsv = entriesToTSV(previewEntries, settings.decimalFormat);
                const healthPayload = {
                  sessionName: activeSession.name,
                  startedAt: activeDraft.startedAt,
                  endedAt: Date.now(),
                  entries: previewEntries,
                  expressMode: activeDraft.expressMode,
                };
                try {
                  await navigator.clipboard.writeText(tsv);
                  onCompleteWorkout(previewEntries, activeDraft.resumedPlannedDate);
                  setShowFinishDialog(false);
                  onShowToast('Saved & copied TSV for Google Sheets!');
                } catch {
                  onCompleteWorkout(previewEntries, activeDraft.resumedPlannedDate);
                  setShowFinishDialog(false);
                }
                if (healthConfigured && syncToHealth && onSyncWorkoutToHealth) {
                  void onSyncWorkoutToHealth(healthPayload);
                }
              }}
            >
              <Copy size={15} />
              <span>Save &amp; Copy TSV</span>
            </button>
            <button
              type="button"
              className={`btn btn-primary ${activeDraft.sessionId === 'B' ? 'is-session-b' : ''}`}
              disabled={previewEntries.length === 0}
              onClick={() => {
                const healthPayload = {
                  sessionName: activeSession.name,
                  startedAt: activeDraft.startedAt,
                  endedAt: Date.now(),
                  entries: previewEntries,
                  expressMode: activeDraft.expressMode,
                };
                onCompleteWorkout(previewEntries, activeDraft.resumedPlannedDate);
                setShowFinishDialog(false);
                if (healthConfigured && syncToHealth && onSyncWorkoutToHealth) {
                  void onSyncWorkoutToHealth(healthPayload);
                }
              }}
            >
              <Check size={15} />
              <span>Save</span>
            </button>
          </>
        }
      >
        {previewEntries.length === 0 ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--amber)' }}>
            <AlertCircle size={18} />
            <span>Log at least one set before saving.</span>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="compact-stat-strip">
              <div>
                <span className="kpi-label">Exercises</span>
                <strong className="tabular-nums">{previewEntries.length}</strong>
              </div>
              <div>
                <span className="kpi-label">Sets</span>
                <strong className="tabular-nums">{completedSetsCount}</strong>
              </div>
              <div>
                <span className="kpi-label">Volume</span>
                <strong className="tabular-nums">{Math.round(previewVolume)} kg</strong>
              </div>
            </div>

            <div className="clean-list">
              {previewEntries.map((entry) => {
                const reps = entry.sets.filter((v): v is number => v !== null).join('/');
                return (
                  <div key={entry.id} className="clean-list-row is-static">
                    <span className="clean-list-title">
                      {entry.exercise}
                      {entry.grip === 'palms-toward' ? ' (palms toward you)' : ''}
                    </span>
                    <span className="clean-list-meta tabular-nums">
                      {reps} ·{' '}
                      {entry.weightKg > 0
                        ? `${formatWeight(entry.weightKg, settings.decimalFormat)} kg`
                        : 'BW'}
                    </span>
                  </div>
                );
              })}
            </div>

            {healthConfigured && (
              <label className="inline-switch">
                <input
                  type="checkbox"
                  className="switch-input"
                  checked={syncToHealth}
                  onChange={(e) => setSyncToHealth(e.target.checked)}
                />
                <span>Also log workout to Google Health</span>
              </label>
            )}
          </div>
        )}
      </ModalDialog>

      {/* Discard Workout Confirmation Dialog */}
      <ModalDialog
        open={showDiscardDialog}
        onClose={() => setShowDiscardDialog(false)}
        title="Discard Workout?"
        maxWidth="sm"
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowDiscardDialog(false)}
            >
              Keep Going
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                setShowDiscardDialog(false);
                onDiscardDraft();
              }}
            >
              Discard
            </button>
          </>
        }
      >
        <p style={{ margin: 0, fontSize: 14, color: 'var(--text-muted)' }}>
          Sets logged in this active workout won&apos;t be saved.
        </p>
      </ModalDialog>

      <ExerciseInfoDialog
        exercise={infoExercise}
        exerciseLevels={settings.exerciseLevels}
        exerciseWeights={settings.exerciseWeights}
        decimalFormat={settings.decimalFormat}
        progression={infoExercise ? progressionMap[infoExercise.id] : undefined}
        entries={entries}
        onSetExerciseLevel={onSetExerciseLevel}
        onSetExerciseWeight={onSetExerciseWeight}
        onClose={() => setInfoExercise(null)}
      />
    </div>
  );
}

function ExerciseInfoDialog({
  exercise,
  exerciseLevels,
  exerciseWeights,
  decimalFormat,
  progression,
  entries,
  onSetExerciseLevel,
  onSetExerciseWeight,
  onClose,
}: {
  exercise: ExerciseDefinition | null;
  exerciseLevels: Record<string, number>;
  exerciseWeights: Record<string, number>;
  decimalFormat: 'comma' | 'dot';
  progression?: ProgressionStatus;
  entries: WorkoutLogEntry[];
  onSetExerciseLevel: (exerciseId: string, level: number) => void;
  onSetExerciseWeight: (
    exerciseId: string,
    weightKg: number,
    options?: { syncActiveDraft?: boolean },
  ) => void;
  onClose: () => void;
}) {
  const resolved = useMemo(
    () => (exercise ? resolveExerciseAtLevel(exercise, exerciseLevels) : null),
    [exercise, exerciseLevels],
  );

  const pastLogs = useMemo(() => {
    if (!exercise) return [];
    return entries
      .filter((e) => e.exerciseId === exercise.id && !isPlannedEntry(e))
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 4);
  }, [exercise, entries]);

  return (
    <ModalDialog
      open={Boolean(resolved)}
      onClose={onClose}
      title={resolved?.name ?? 'Exercise'}
      subtitle={
        resolved
          ? `${resolved.grouping} · ${resolved.targetSets} × ${resolved.repRangeLabel}${
              resolved.progressionLadder ? ` · Lvl ${resolved.currentLevel}/${resolved.maxLevel}` : ''
            }`
          : undefined
      }
    >
      {resolved && (
        <>
          <ExerciseIllustration exerciseId={resolved.id} level={resolved.currentLevel} />
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55 }}>{resolved.cue}</p>

          {progression && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--surface-elevated)',
                border: '1px solid var(--border)',
                fontSize: 13,
              }}
            >
              <strong>Progression:</strong> {progression.headline}
            </div>
          )}

          {!resolved.isBodyweight && (
            (() => {
              const weightInfo = getWorkingOrEstimatedWeight(resolved, exerciseWeights, entries);
              const currentWeight = weightInfo.weightKg;
              const canApplyNextKg = Boolean(
                (progression?.state === 'level_up' || progression?.state === 'deload') &&
                  progression.recommendedWeightKg !== null &&
                  progression.recommendedWeightKg !== currentWeight,
              );
              return (
                <div className="nuobell-dial-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.03em' }}>
                        NÜOBELL 232 DIAL
                      </div>
                      <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
                        {resolved.dumbbellCount === 1 ? '1 dumbbell' : '2 dumbbells · each'}
                      </div>
                    </div>

                    <div className="weight-stepper" aria-label={`Nuobell dial weight for ${resolved.name}`}>
                      <button
                        type="button"
                        className="stepper-btn"
                        aria-label={`Decrease Nuobell dial by ${NUOBELL_STEP_KG} kg`}
                        disabled={currentWeight === null || currentWeight <= NUOBELL_MIN_KG}
                        onClick={() =>
                          onSetExerciseWeight(
                            resolved.id,
                            (currentWeight ?? NUOBELL_MIN_KG) - NUOBELL_STEP_KG,
                          )
                        }
                      >
                        −
                      </button>
                      <span className="weight-value tabular-nums">
                        {currentWeight !== null
                          ? `${weightInfo.isEstimated ? '~' : ''}${formatWeight(currentWeight, decimalFormat)} kg${weightInfo.isEstimated ? ' (est.)' : ''}`
                          : 'Not set'}
                      </span>
                      <button
                        type="button"
                        className="stepper-btn"
                        aria-label={`Increase Nuobell dial by ${NUOBELL_STEP_KG} kg`}
                        disabled={currentWeight !== null && currentWeight >= NUOBELL_MAX_KG}
                        onClick={() =>
                          onSetExerciseWeight(
                            resolved.id,
                            currentWeight !== null
                              ? currentWeight + NUOBELL_STEP_KG
                              : Math.max(NUOBELL_MIN_KG, resolved.defaultWeightKg || 6),
                          )
                        }
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {canApplyNextKg && progression?.recommendedWeightKg && (
                    <button
                      type="button"
                      className="chip-btn is-active"
                      style={{ marginTop: 10 }}
                      onClick={() =>
                        onSetExerciseWeight(resolved.id, progression.recommendedWeightKg!)
                      }
                    >
                      Set {formatWeight(progression.recommendedWeightKg, decimalFormat)} kg
                    </button>
                  )}
                </div>
              );
            })()
          )}

          {resolved.progressionLadder && (
            <div className="stack-gap-sm">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>
                  PROGRESSION LADDER (LVL {resolved.currentLevel} / {resolved.maxLevel})
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="chip-btn"
                    disabled={resolved.currentLevel <= 1}
                    onClick={() => onSetExerciseLevel(resolved.id, resolved.currentLevel - 1)}
                  >
                    Prev
                  </button>
                  <button
                    type="button"
                    className="chip-btn is-active"
                    disabled={resolved.currentLevel >= resolved.maxLevel}
                    onClick={() => onSetExerciseLevel(resolved.id, resolved.currentLevel + 1)}
                  >
                    Next Level
                  </button>
                </div>
              </div>

              <div className="clean-list">
                {resolved.progressionLadder.map((lvl) => {
                  const isCurrent = lvl.level === resolved.currentLevel;
                  return (
                    <button
                      key={lvl.level}
                      type="button"
                      className="clean-list-row"
                      onClick={() => onSetExerciseLevel(resolved.id, lvl.level)}
                    >
                      <div className="clean-list-left">
                        <span className="clean-list-title">
                          Lvl {lvl.level}: {lvl.name}
                        </span>
                        <span className="clean-list-sub">{lvl.repRangeLabel}</span>
                      </div>
                      {isCurrent && <span className="badge badge-a">Current</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {pastLogs.length > 0 && (
            <div className="clean-list">
              {pastLogs.map((log) => (
                <div key={log.id} className="clean-list-row is-static">
                  <span className="tabular-nums" style={{ fontSize: 13 }}>
                    {log.date}
                    {log.level ? ` · Lvl ${log.level}` : ''}
                  </span>
                  <span className="tabular-nums" style={{ fontSize: 13, fontWeight: 600 }}>
                    {log.sets.filter((v): v is number => v !== null).join('/')} ·{' '}
                    {log.weightKg > 0 ? `${formatWeight(log.weightKg, decimalFormat)} kg` : 'BW'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </ModalDialog>
  );
}
