import {
  ALL_UNIQUE_EXERCISES,
  NUOBELL_MAX_KG,
  NUOBELL_MIN_KG,
  NUOBELL_STEP_KG,
  SESSIONS,
} from '../data/sheetData';
import {
  ExerciseDefinition,
  ProgressionStatus,
  ScheduleMode,
  SessionId,
  WorkoutKPIs,
  WorkoutLogEntry,
} from '../types';

const EXERCISE_NAME_TO_ID: Record<string, string> = {
  'weighted bulgarian split squats': 'bulgarian-split-squats',
  'feet-elevated push-ups': 'feet-elevated-push-ups',
  'deficit feet-elevated push-ups': 'feet-elevated-push-ups',
  'paused feet-elevated push-ups': 'feet-elevated-push-ups',
  'weighted feet-elevated push-ups': 'feet-elevated-push-ups',
  'feet-elevated pike push-ups': 'feet-elevated-push-ups',
  'push-ups': 'feet-elevated-push-ups',
  'single-arm dumbbell row': 'single-arm-db-row',
  'dumbbell bicep curls': 'db-bicep-curls',
  'lateral raises': 'lateral-raises',
  'weighted dumbbell crunches': 'weighted-db-crunches',
  'kitchen-table inverted rows': 'table-inverted-rows',
  'kitchen-table inverted rows (bent-knee)': 'table-inverted-rows',
  'kitchen-table inverted rows (straight-leg)': 'table-inverted-rows',
  'feet-elevated table inverted rows': 'table-inverted-rows',
  'paused feet-elevated table rows': 'table-inverted-rows',
  'weighted / archer table rows': 'table-inverted-rows',
  'pull-ups (overhand)': 'table-inverted-rows',
  'close-grip push-ups': 'close-grip-push-ups',
  'feet-elevated close-grip push-ups': 'close-grip-push-ups',
  'deficit close-grip push-ups': 'close-grip-push-ups',
  'paused feet-elevated close-grip push-ups': 'close-grip-push-ups',
  'weighted close-grip push-ups': 'close-grip-push-ups',
  'half-kneeling overhead press': 'half-kneeling-ohp',
  'dumbbell rdls (or single-leg rdls)': 'dumbbell-rdls',
  'hammer curls': 'hammer-curls',
  'hammer or bicep curls': 'hammer-curls',
  'table-anchor reverse crunches': 'reverse-crunches',
  'table-anchor reverse crunches (bent-knee)': 'reverse-crunches',
  'table-anchor reverse crunches (straight-leg)': 'reverse-crunches',
  'slow-eccentric leg lowering': 'reverse-crunches',
  'tucked dragon flag negatives': 'reverse-crunches',
  'full dragon flag negatives': 'reverse-crunches',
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

export function resolveExerciseAtLevel(
  def: ExerciseDefinition,
  exerciseLevels: Record<string, number> = {},
): ExerciseDefinition & { currentLevel: number; maxLevel: number } {
  const ladder = def.progressionLadder;
  if (!ladder || ladder.length === 0) {
    return { ...def, currentLevel: 1, maxLevel: 1 };
  }
  const raw = exerciseLevels[def.id] ?? 1;
  const clamped = Math.max(1, Math.min(ladder.length, raw));
  const lvl = ladder[clamped - 1];
  return {
    ...def,
    name: lvl.name,
    repRangeLabel: lvl.repRangeLabel,
    minReps: lvl.minReps,
    maxReps: lvl.maxReps,
    cue: lvl.cue,
    currentLevel: clamped,
    maxLevel: ladder.length,
  };
}

export function getExerciseDefinition(exerciseId: string, sessionId?: SessionId): ExerciseDefinition | undefined {
  if (sessionId) {
    const inSession = SESSIONS[sessionId].exercises.find((e) => e.id === exerciseId);
    if (inSession) return inSession;
  }
  return ALL_UNIQUE_EXERCISES.find((e) => e.id === exerciseId);
}

export function getEffectiveTargetSets(def: ExerciseDefinition, mainSetCount: 2 | 3): number {
  return def.grouping === 'Finisher' ? def.targetSets : mainSetCount;
}

export function clampNuobellWeight(kg: number): number {
  const safe = Number.isFinite(kg) ? kg : NUOBELL_MIN_KG;
  const snapped = Math.round(safe / NUOBELL_STEP_KG) * NUOBELL_STEP_KG;
  return Math.max(NUOBELL_MIN_KG, Math.min(NUOBELL_MAX_KG, snapped));
}

export function formatDumbbellSetup(def: ExerciseDefinition): string {
  if (def.isBodyweight) return 'BW';
  if (def.dumbbellCount === 1) return '1 DB';
  if (def.dumbbellCount === 2) return '2 DBs';
  return 'DB';
}

export function getWorkingWeightKg(
  def: ExerciseDefinition,
  exerciseWeights: Record<string, number> = {},
  entries: WorkoutLogEntry[] = [],
): number {
  if (def.isBodyweight) return 0;
  const saved = exerciseWeights[def.id];
  if (typeof saved === 'number' && saved > 0) {
    return clampNuobellWeight(saved);
  }
  const latest = getLatestCompletedEntryForExercise(entries, def.id);
  if (latest && latest.weightKg > 0) {
    return clampNuobellWeight(latest.weightKg);
  }
  return def.defaultWeightKg > 0 ? clampNuobellWeight(def.defaultWeightKg) : NUOBELL_MIN_KG;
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
  levelFilter?: number,
): WorkoutLogEntry | null {
  const matches = entries
    .filter((e) => {
      if (e.exerciseId !== exerciseId || isPlannedEntry(e)) return false;
      if (levelFilter !== undefined && e.level !== undefined) {
        return e.level === levelFilter;
      }
      return true;
    })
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

export function getRecommendedNextSession(
  entries: WorkoutLogEntry[],
  scheduleMode: ScheduleMode = '2x',
): {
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
    const dayOfWeek = new Date().getDay(); // 0=Sun .. 6=Sat
    if (scheduleMode === '2x') {
      if (dayOfWeek >= 4) {
        return { sessionId: 'B', reason: 'Friday slot · 2x/wk Tue & Fri plan' };
      }
      return { sessionId: 'A', reason: 'Tuesday slot · 2x/wk Tue & Fri plan' };
    }
    if (dayOfWeek === 3 || dayOfWeek === 4) {
      return { sessionId: 'B', reason: 'Midweek slot · 3x/wk A-B-A plan' };
    }
    return { sessionId: 'A', reason: 'Next slot · 3x/wk A-B-A plan' };
  }

  const lastSession = completed[0].session;
  const nextId: SessionId = lastSession === 'Session A' ? 'B' : 'A';
  return {
    sessionId: nextId,
    reason: `Next up after ${lastSession} (${completed[0].date})`,
  };
}

export function computeProgressionForExercise(
  def: ExerciseDefinition,
  entries: WorkoutLogEntry[],
  mainSetCount: 2 | 3 = 3,
  exerciseLevels: Record<string, number> = {},
  exerciseWeights: Record<string, number> = {},
): ProgressionStatus {
  const resolved = resolveExerciseAtLevel(def, exerciseLevels);
  const targetSets = getEffectiveTargetSets(resolved, mainSetCount);
  const hasLadder = Boolean(resolved.progressionLadder && resolved.progressionLadder.length > 0);
  const latest = getLatestCompletedEntryForExercise(
    entries,
    resolved.id,
    hasLadder ? resolved.currentLevel : undefined,
  );
  const unit = resolved.isTimed ? 'sec' : 'reps';
  const workingWeightKg = getWorkingWeightKg(resolved, exerciseWeights, entries);

  if (!latest) {
    return {
      exerciseId: resolved.id,
      exerciseName: resolved.name,
      session: resolved.session,
      state: 'new',
      lastDate: null,
      lastWeightKg: null,
      recommendedWeightKg: resolved.isBodyweight ? 0 : workingWeightKg,
      lastSets: [],
      targetSets,
      minReps: resolved.minReps,
      maxReps: resolved.maxReps,
      isTimed: resolved.isTimed,
      isBodyweight: resolved.isBodyweight,
      currentLevel: hasLadder ? resolved.currentLevel : undefined,
      maxLevel: hasLadder ? resolved.maxLevel : undefined,
      headline: hasLadder
        ? `Lvl ${resolved.currentLevel} baseline`
        : resolved.isBodyweight
        ? 'Baseline session'
        : `Dial ${formatWeight(workingWeightKg)} kg`,
      detail: resolved.isBodyweight
        ? `Target ${targetSets} × ${resolved.repRangeLabel}`
        : `${formatDumbbellSetup(resolved)} · Target ${targetSets} × ${resolved.repRangeLabel}`,
      progressRatio: 0,
    };
  }

  const activeSets = latest.sets.slice(0, targetSets).filter((v): v is number => v !== null);
  const setsString = activeSets.join('/');

  // Bodyweight ladder exercises (Push-ups, Inverted Rows, Reverse Crunches)
  if (resolved.isBodyweight) {
    const total = activeSets.reduce((s, n) => s + n, 0);
    const maxReps = resolved.maxReps;
    const allHitCeiling =
      maxReps !== null &&
      activeSets.length >= targetSets &&
      activeSets.every((r) => r >= maxReps);

    if (hasLadder && maxReps !== null && resolved.progressionLadder) {
      const totalTargetCeiling = targetSets * maxReps;
      const clampedSum = activeSets.reduce((sum, r) => sum + Math.min(r, maxReps), 0);
      const missingToCeiling = Math.max(0, totalTargetCeiling - clampedSum);
      const ratio = Math.min(1, clampedSum / totalTargetCeiling);
      const canAdvance = resolved.currentLevel < resolved.maxLevel;
      const nextLvl = canAdvance ? resolved.progressionLadder[resolved.currentLevel] : undefined;

      if (allHitCeiling && canAdvance && nextLvl) {
        return {
          exerciseId: resolved.id,
          exerciseName: resolved.name,
          session: resolved.session,
          state: 'level_up',
          lastDate: latest.date,
          lastWeightKg: 0,
          recommendedWeightKg: 0,
          lastSets: activeSets,
          targetSets,
          minReps: resolved.minReps,
          maxReps: resolved.maxReps,
          isTimed: resolved.isTimed,
          isBodyweight: true,
          currentLevel: resolved.currentLevel,
          maxLevel: resolved.maxLevel,
          nextLevelName: nextLvl.name,
          headline: `Ready for Lvl ${resolved.currentLevel + 1}`,
          detail: `Hit ${setsString} — level up to ${nextLvl.name}`,
          progressRatio: 1,
        };
      }

      if (missingToCeiling <= 2 && activeSets.length >= targetSets && canAdvance) {
        return {
          exerciseId: resolved.id,
          exerciseName: resolved.name,
          session: resolved.session,
          state: 'close',
          lastDate: latest.date,
          lastWeightKg: 0,
          recommendedWeightKg: 0,
          lastSets: activeSets,
          targetSets,
          minReps: resolved.minReps,
          maxReps: resolved.maxReps,
          isTimed: resolved.isTimed,
          isBodyweight: true,
          currentLevel: resolved.currentLevel,
          maxLevel: resolved.maxLevel,
          nextLevelName: nextLvl?.name,
          headline: `${missingToCeiling} ${missingToCeiling === 1 ? 'rep' : 'reps'} from Lvl ${
            resolved.currentLevel + 1
          }`,
          detail: `Last ${setsString} — hit ${targetSets}×${maxReps} to unlock ${nextLvl?.name}`,
          progressRatio: ratio,
        };
      }

      return {
        exerciseId: resolved.id,
        exerciseName: resolved.name,
        session: resolved.session,
        state: 'bodyweight',
        lastDate: latest.date,
        lastWeightKg: 0,
        recommendedWeightKg: 0,
        lastSets: activeSets,
        targetSets,
        minReps: resolved.minReps,
        maxReps: resolved.maxReps,
        isTimed: resolved.isTimed,
        isBodyweight: true,
        currentLevel: resolved.currentLevel,
        maxLevel: resolved.maxLevel,
        headline: allHitCeiling
          ? `Max Lvl ${resolved.currentLevel} (${setsString})`
          : `Lvl ${resolved.currentLevel} (${setsString})`,
        detail: `Build toward ${targetSets}×${maxReps} ${unit}`,
        progressRatio: ratio,
      };
    }

    return {
      exerciseId: resolved.id,
      exerciseName: resolved.name,
      session: resolved.session,
      state: 'bodyweight',
      lastDate: latest.date,
      lastWeightKg: latest.weightKg,
      recommendedWeightKg: latest.weightKg,
      lastSets: activeSets,
      targetSets,
      minReps: resolved.minReps,
      maxReps: resolved.maxReps,
      isTimed: resolved.isTimed,
      isBodyweight: true,
      headline: allHitCeiling
        ? `Ceiling hit (${setsString})!`
        : `Last: ${setsString} (${total} total ${unit})`,
      detail: resolved.isMaxReps
        ? `Aim to beat ${total} clean ${unit} total`
        : `Aim to beat ${setsString} toward ${targetSets}×${resolved.maxReps}`,
      progressRatio:
        resolved.maxReps && activeSets.length > 0
          ? Math.min(1, total / (targetSets * resolved.maxReps))
          : 0.65,
    };
  }

  // Weighted exercises (Nuobell 232 +2 kg progression)
  if (resolved.maxReps !== null) {
    if (workingWeightKg !== latest.weightKg) {
      const resetReps = resolved.minReps ?? 8;
      return {
        exerciseId: resolved.id,
        exerciseName: resolved.name,
        session: resolved.session,
        state: 'building',
        lastDate: latest.date,
        lastWeightKg: latest.weightKg,
        recommendedWeightKg: workingWeightKg,
        lastSets: activeSets,
        targetSets,
        minReps: resolved.minReps,
        maxReps: resolved.maxReps,
        isTimed: resolved.isTimed,
        isBodyweight: false,
        headline:
          workingWeightKg > latest.weightKg
            ? `Dial ${formatWeight(workingWeightKg)} kg (new)`
            : `Dial ${formatWeight(workingWeightKg)} kg`,
        detail: `Reset to ${targetSets} × ${resetReps} ${unit} @ ${formatWeight(workingWeightKg)} kg`,
        progressRatio: 0,
      };
    }

    const allHitCeiling =
      activeSets.length >= targetSets && activeSets.every((r) => r >= resolved.maxReps!);
    const totalTargetCeiling = targetSets * resolved.maxReps;
    const clampedSum = activeSets.reduce((sum, r) => sum + Math.min(r, resolved.maxReps!), 0);
    const missingToCeiling = Math.max(0, totalTargetCeiling - clampedSum);
    const ratio = Math.min(1, clampedSum / totalTargetCeiling);

    if (allHitCeiling) {
      if (workingWeightKg >= NUOBELL_MAX_KG) {
        return {
          exerciseId: resolved.id,
          exerciseName: resolved.name,
          session: resolved.session,
          state: 'building',
          lastDate: latest.date,
          lastWeightKg: latest.weightKg,
          recommendedWeightKg: NUOBELL_MAX_KG,
          lastSets: activeSets,
          targetSets,
          minReps: resolved.minReps,
          maxReps: resolved.maxReps,
          isTimed: resolved.isTimed,
          isBodyweight: false,
          headline: `Max ${NUOBELL_MAX_KG} kg hit (${setsString})`,
          detail: 'Nuobell 232 ceiling reached — add pauses or slower tempo',
          progressRatio: 1,
        };
      }

      const nextWeight = clampNuobellWeight(workingWeightKg + NUOBELL_STEP_KG);
      const resetNote = resolved.minReps
        ? `reset to ${targetSets}×${resolved.minReps} ${unit}`
        : `build back up`;
      return {
        exerciseId: resolved.id,
        exerciseName: resolved.name,
        session: resolved.session,
        state: 'level_up',
        lastDate: latest.date,
        lastWeightKg: latest.weightKg,
        recommendedWeightKg: nextWeight,
        lastSets: activeSets,
        targetSets,
        minReps: resolved.minReps,
        maxReps: resolved.maxReps,
        isTimed: resolved.isTimed,
        isBodyweight: false,
        headline: `Ready for ${nextWeight} kg (+2 kg)`,
        detail: `Hit ${setsString} @ ${workingWeightKg} kg — dial ${nextWeight} kg & ${resetNote}`,
        progressRatio: 1,
      };
    }

    if (
      missingToCeiling <= 2 &&
      activeSets.length >= targetSets &&
      workingWeightKg < NUOBELL_MAX_KG
    ) {
      const nextWeight = clampNuobellWeight(workingWeightKg + NUOBELL_STEP_KG);
      return {
        exerciseId: resolved.id,
        exerciseName: resolved.name,
        session: resolved.session,
        state: 'close',
        lastDate: latest.date,
        lastWeightKg: latest.weightKg,
        recommendedWeightKg: workingWeightKg,
        lastSets: activeSets,
        targetSets,
        minReps: resolved.minReps,
        maxReps: resolved.maxReps,
        isTimed: resolved.isTimed,
        isBodyweight: false,
        headline: `${missingToCeiling} ${unit === 'sec' ? 'sec' : missingToCeiling === 1 ? 'rep' : 'reps'} from ${nextWeight} kg`,
        detail: `Last ${setsString} @ ${workingWeightKg} kg — hit ${targetSets}×${resolved.maxReps} to unlock ${nextWeight} kg`,
        progressRatio: ratio,
      };
    }

    return {
      exerciseId: resolved.id,
      exerciseName: resolved.name,
      session: resolved.session,
      state: 'building',
      lastDate: latest.date,
      lastWeightKg: latest.weightKg,
      recommendedWeightKg: workingWeightKg,
      lastSets: activeSets,
      targetSets,
      minReps: resolved.minReps,
      maxReps: resolved.maxReps,
      isTimed: resolved.isTimed,
      isBodyweight: false,
      headline: `Hold ${workingWeightKg} kg (${setsString})`,
      detail: `Build toward ${targetSets}×${resolved.maxReps} ${unit} @ ${workingWeightKg} kg`,
      progressRatio: ratio,
    };
  }

  return {
    exerciseId: resolved.id,
    exerciseName: resolved.name,
    session: resolved.session,
    state: 'building',
    lastDate: latest.date,
    lastWeightKg: latest.weightKg,
    recommendedWeightKg: workingWeightKg,
    lastSets: activeSets,
    targetSets,
    minReps: resolved.minReps,
    maxReps: resolved.maxReps,
    isTimed: resolved.isTimed,
    isBodyweight: resolved.isBodyweight,
    headline: `Last: ${setsString} @ ${workingWeightKg} kg`,
    detail: `Keep building clean volume`,
    progressRatio: 0.5,
  };
}

export function computeNextSessionSetTargets(
  def: ExerciseDefinition,
  entries: WorkoutLogEntry[],
  mainSetCount: 2 | 3,
  exerciseLevels: Record<string, number> = {},
  exerciseWeights: Record<string, number> = {},
): {
  weightKg: number;
  targetReps: [number | null, number | null, number | null];
  isLevelUp: boolean;
} {
  const resolved = resolveExerciseAtLevel(def, exerciseLevels);
  const targetSets = getEffectiveTargetSets(resolved, mainSetCount);
  const status = computeProgressionForExercise(
    def,
    entries,
    mainSetCount,
    exerciseLevels,
    exerciseWeights,
  );
  const workingWeightKg = getWorkingWeightKg(resolved, exerciseWeights, entries);
  const floorReps = resolved.minReps ?? 8;

  if (status.state === 'new' || status.lastSets.length === 0) {
    return {
      weightKg: resolved.isBodyweight ? 0 : workingWeightKg,
      targetReps: [floorReps, floorReps, targetSets >= 3 ? floorReps : null],
      isLevelUp: false,
    };
  }

  if (
    !resolved.isBodyweight &&
    status.lastWeightKg !== null &&
    workingWeightKg !== status.lastWeightKg
  ) {
    return {
      weightKg: workingWeightKg,
      targetReps: [floorReps, floorReps, targetSets >= 3 ? floorReps : null],
      isLevelUp: workingWeightKg > status.lastWeightKg,
    };
  }

  if (status.state === 'level_up') {
    const nextKg = resolved.isBodyweight
      ? 0
      : clampNuobellWeight((status.lastWeightKg ?? workingWeightKg) + NUOBELL_STEP_KG);
    return {
      weightKg: nextKg,
      targetReps: [floorReps, floorReps, targetSets >= 3 ? floorReps : null],
      isLevelUp: true,
    };
  }

  const prev = Array.from({ length: targetSets }, (_, i) => status.lastSets[i] ?? floorReps);
  const ceiling = resolved.maxReps ?? floorReps + 4;
  const belowCeiling = prev.filter((r) => r < ceiling);
  const minVal = belowCeiling.length > 0 ? Math.min(...belowCeiling) : null;

  const nudged = prev.map((r) =>
    minVal !== null && r === minVal ? Math.min(ceiling, r + 1) : r,
  );

  return {
    weightKg: resolved.isBodyweight ? 0 : workingWeightKg,
    targetReps: [
      nudged[0] ?? floorReps,
      nudged[1] ?? floorReps,
      targetSets >= 3 ? nudged[2] ?? floorReps : null,
    ],
    isLevelUp: false,
  };
}

export function checkLiveSetCeilingReached(
  def: ExerciseDefinition,
  sets: [number | null, number | null, number | null],
  targetSetsOverride?: number,
): boolean {
  if (def.maxReps === null) return false;
  if (def.isBodyweight && (!def.progressionLadder || def.progressionLadder.length === 0)) {
    return false;
  }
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
