import {
  ALL_UNIQUE_EXERCISES,
  SESSIONS,
} from '../data/sheetData';
import {
  ExerciseDefinition,
  ProgressionStatus,
  SessionId,
  WorkoutKPIs,
  WorkoutLogEntry,
} from '../types';

const EXERCISE_NAME_TO_ID: Record<string, string> = {
  'weighted bulgarian split squats': 'bulgarian-split-squats',
  'push-ups': 'push-ups',
  'single-arm dumbbell row': 'single-arm-db-row',
  'weighted single-leg tåhävningar': 'single-leg-tahavningar',
  'lateral raises': 'lateral-raises',
  'dumbbell rdls (or single-leg rdls)': 'dumbbell-rdls',
  'pull-ups (overhand)': 'pull-ups',
  'half-kneeling overhead press': 'half-kneeling-ohp',
  'hammer or bicep curls': 'hammer-bicep-curls',
  'suitcase carries': 'suitcase-carries',
};

export function resolveExerciseId(name: string, fallback?: string): string {
  const normalized = name.trim().toLowerCase();
  if (EXERCISE_NAME_TO_ID[normalized]) {
    return EXERCISE_NAME_TO_ID[normalized];
  }
  const fuzzy = ALL_UNIQUE_EXERCISES.find(
    (ex) => ex.name.toLowerCase() === normalized || normalized.includes(ex.name.toLowerCase()),
  );
  if (fuzzy) return fuzzy.id;
  return fallback ?? normalized.replace(/[^a-z0-9]+/g, '-');
}

export function getExerciseDefinition(exerciseId: string, sessionId?: SessionId): ExerciseDefinition | undefined {
  if (sessionId) {
    const inSession = SESSIONS[sessionId].exercises.find((e) => e.id === exerciseId);
    if (inSession) return inSession;
  }
  return ALL_UNIQUE_EXERCISES.find((e) => e.id === exerciseId);
}

export function isPlannedEntry(entry: WorkoutLogEntry): boolean {
  return Boolean(entry.isPlanned) || entry.sets.every((s) => s === null);
}

export function getEntryTotalReps(entry: WorkoutLogEntry): number {
  return entry.sets.reduce<number>((sum, val) => sum + (typeof val === 'number' ? val : 0), 0);
}

export function getEntryCompletedSetsCount(entry: WorkoutLogEntry): number {
  return entry.sets.filter((val) => typeof val === 'number').length;
}

export function getEntryTotalLoad(entry: WorkoutLogEntry): number {
  const reps = getEntryTotalReps(entry);
  return entry.weightKg > 0 ? Math.round(reps * entry.weightKg * 10) / 10 : 0;
}

export function computeKPIs(entries: WorkoutLogEntry[]): WorkoutKPIs {
  const uniqueDates = new Set<string>();
  const completedDates = new Set<string>();
  let setsCompleted = 0;
  let totalReps = 0;
  let totalVolumeKg = 0;
  let latestSessionDate = '—';

  for (const entry of entries) {
    if (entry.date) {
      uniqueDates.add(entry.date);
      if (latestSessionDate === '—' || entry.date > latestSessionDate) {
        latestSessionDate = entry.date;
      }
    }
    if (!isPlannedEntry(entry)) {
      if (entry.date) completedDates.add(entry.date);
      setsCompleted += getEntryCompletedSetsCount(entry);
      totalReps += getEntryTotalReps(entry);
      totalVolumeKg += getEntryTotalLoad(entry);
    }
  }

  return {
    workoutsLogged: uniqueDates.size,
    completedWorkouts: completedDates.size,
    setsCompleted,
    totalReps,
    totalVolumeKg: Math.round(totalVolumeKg),
    latestSessionDate,
  };
}

export function getLatestCompletedEntryForExercise(
  entries: WorkoutLogEntry[],
  exerciseId: string,
): WorkoutLogEntry | null {
  const matches = entries
    .filter((e) => e.exerciseId === exerciseId && !isPlannedEntry(e))
    .sort((a, b) => b.date.localeCompare(a.date));
  return matches[0] ?? null;
}

export function getPlannedEntriesForDate(entries: WorkoutLogEntry[]): {
  date: string;
  sessionId: SessionId;
  entries: WorkoutLogEntry[];
} | null {
  const planned = entries.filter((e) => isPlannedEntry(e));
  if (planned.length === 0) return null;
  const sorted = [...planned].sort((a, b) => b.date.localeCompare(a.date));
  const latestDate = sorted[0].date;
  const sessionId: SessionId = sorted[0].session === 'Session B' ? 'B' : 'A';
  return {
    date: latestDate,
    sessionId,
    entries: sorted.filter((e) => e.date === latestDate),
  };
}

export function getRecommendedNextSession(entries: WorkoutLogEntry[]): {
  sessionId: SessionId;
  reason: string;
  plannedDate?: string;
} {
  const planned = getPlannedEntriesForDate(entries);
  if (planned) {
    return {
      sessionId: planned.sessionId,
      reason: `Planned ${planned.sessionId === 'A' ? 'Session A' : 'Session B'} waiting from ${planned.date}`,
      plannedDate: planned.date,
    };
  }

  const completed = entries
    .filter((e) => !isPlannedEntry(e))
    .sort((a, b) => b.date.localeCompare(a.date));

  if (completed.length === 0) {
    return { sessionId: 'A', reason: 'Start with Session A' };
  }

  const lastSession = completed[0].session;
  const nextId: SessionId = lastSession === 'Session A' ? 'B' : 'A';
  return {
    sessionId: nextId,
    reason: `Alternating after ${lastSession} on ${completed[0].date}`,
  };
}

export function getEffectiveTargetSets(def: ExerciseDefinition, mainSetCount: 2 | 3): number {
  return def.grouping === 'Finisher' ? def.targetSets : mainSetCount;
}

export function computeProgressionForExercise(
  def: ExerciseDefinition,
  entries: WorkoutLogEntry[],
  mainSetCount: 2 | 3 = 3,
): ProgressionStatus {
  const targetSets = getEffectiveTargetSets(def, mainSetCount);
  const latest = getLatestCompletedEntryForExercise(entries, def.id);
  const unit = def.isTimed ? 'sec' : 'reps';

  if (!latest) {
    return {
      exerciseId: def.id,
      exerciseName: def.name,
      session: def.session,
      state: 'new',
      lastDate: null,
      lastWeightKg: null,
      recommendedWeightKg: def.isBodyweight ? 0 : null,
      lastSets: [],
      targetSets,
      minReps: def.minReps,
      maxReps: def.maxReps,
      isTimed: def.isTimed,
      isBodyweight: def.isBodyweight,
      headline: 'Baseline session',
      detail: `Target ${targetSets} × ${def.repRangeLabel}`,
      progressRatio: 0,
    };
  }

  const activeSets = latest.sets.slice(0, targetSets).filter((v): v is number => v !== null);
  const setsString = activeSets.join('/');

  // Bodyweight exercises (Push-ups, Pull-ups)
  if (def.isBodyweight) {
    const total = activeSets.reduce((s, n) => s + n, 0);
    const hitCeiling =
      def.maxReps !== null &&
      activeSets.length >= targetSets &&
      activeSets.every((r) => r >= def.maxReps!);

    return {
      exerciseId: def.id,
      exerciseName: def.name,
      session: def.session,
      state: 'bodyweight',
      lastDate: latest.date,
      lastWeightKg: latest.weightKg,
      recommendedWeightKg: latest.weightKg,
      lastSets: activeSets,
      targetSets,
      minReps: def.minReps,
      maxReps: def.maxReps,
      isTimed: def.isTimed,
      isBodyweight: true,
      headline: hitCeiling
        ? `Ceiling hit (${setsString})!`
        : `Last: ${setsString} (${total} total ${unit})`,
      detail: def.isMaxReps
        ? `Aim to beat ${total} clean ${unit} total`
        : `Aim to beat ${setsString} toward ${targetSets}×${def.maxReps}`,
      progressRatio:
        def.maxReps && activeSets.length > 0
          ? Math.min(1, total / (targetSets * def.maxReps))
          : 0.65,
    };
  }

  // Weighted exercises with a rep/time ceiling
  if (def.maxReps !== null) {
    const allHitCeiling =
      activeSets.length >= targetSets && activeSets.every((r) => r >= def.maxReps!);
    const totalTargetCeiling = targetSets * def.maxReps;
    const clampedSum = activeSets.reduce((sum, r) => sum + Math.min(r, def.maxReps!), 0);
    const missingToCeiling = Math.max(0, totalTargetCeiling - clampedSum);
    const ratio = Math.min(1, clampedSum / totalTargetCeiling);

    if (allHitCeiling) {
      const nextWeight = latest.weightKg + 2;
      const resetNote = def.minReps
        ? `reset to ${targetSets}×${def.minReps} ${unit}`
        : `build back up`;
      return {
        exerciseId: def.id,
        exerciseName: def.name,
        session: def.session,
        state: 'level_up',
        lastDate: latest.date,
        lastWeightKg: latest.weightKg,
        recommendedWeightKg: nextWeight,
        lastSets: activeSets,
        targetSets,
        minReps: def.minReps,
        maxReps: def.maxReps,
        isTimed: def.isTimed,
        isBodyweight: false,
        headline: `Ready for ${nextWeight} kg (+2 kg)`,
        detail: `Hit ${setsString} @ ${latest.weightKg} kg — advance to ${nextWeight} kg & ${resetNote}`,
        progressRatio: 1,
      };
    }

    if (missingToCeiling <= 2 && activeSets.length >= targetSets) {
      const nextWeight = latest.weightKg + 2;
      return {
        exerciseId: def.id,
        exerciseName: def.name,
        session: def.session,
        state: 'close',
        lastDate: latest.date,
        lastWeightKg: latest.weightKg,
        recommendedWeightKg: latest.weightKg,
        lastSets: activeSets,
        targetSets,
        minReps: def.minReps,
        maxReps: def.maxReps,
        isTimed: def.isTimed,
        isBodyweight: false,
        headline: `${missingToCeiling} ${unit === 'sec' ? 'sec' : missingToCeiling === 1 ? 'rep' : 'reps'} from ${nextWeight} kg`,
        detail: `Last ${setsString} @ ${latest.weightKg} kg — hit ${targetSets}×${def.maxReps} to unlock ${nextWeight} kg`,
        progressRatio: ratio,
      };
    }

    return {
      exerciseId: def.id,
      exerciseName: def.name,
      session: def.session,
      state: 'building',
      lastDate: latest.date,
      lastWeightKg: latest.weightKg,
      recommendedWeightKg: latest.weightKg,
      lastSets: activeSets,
      targetSets,
      minReps: def.minReps,
      maxReps: def.maxReps,
      isTimed: def.isTimed,
      isBodyweight: false,
      headline: `Hold ${latest.weightKg} kg (${setsString})`,
      detail: `Build toward ${targetSets}×${def.maxReps} ${unit} @ ${latest.weightKg} kg`,
      progressRatio: ratio,
    };
  }

  return {
    exerciseId: def.id,
    exerciseName: def.name,
    session: def.session,
    state: 'building',
    lastDate: latest.date,
    lastWeightKg: latest.weightKg,
    recommendedWeightKg: latest.weightKg,
    lastSets: activeSets,
    targetSets,
    minReps: def.minReps,
    maxReps: def.maxReps,
    isTimed: def.isTimed,
    isBodyweight: def.isBodyweight,
    headline: `Last: ${setsString} @ ${latest.weightKg} kg`,
    detail: `Keep building clean volume`,
    progressRatio: 0.5,
  };
}

export function checkLiveSetCeilingReached(
  def: ExerciseDefinition,
  sets: [number | null, number | null, number | null],
  targetSetsOverride?: number,
): boolean {
  if (def.maxReps === null || def.isBodyweight) return false;
  const targetSets = targetSetsOverride ?? def.targetSets;
  const relevant = sets.slice(0, targetSets);
  return relevant.every((val) => val !== null && val >= def.maxReps!);
}

export function formatWeight(kg: number): string {
  return Number.isInteger(kg) ? `${kg}` : kg.toFixed(1);
}

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
