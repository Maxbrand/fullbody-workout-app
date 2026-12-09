import {
  ALL_UNIQUE_EXERCISES,
  NUOBELL_MAX_KG,
  NUOBELL_MIN_KG,
  NUOBELL_STEP_KG,
  SESSIONS,
} from '../data/sheetData';
import {
  DecimalFormat,
  ExerciseDefinition,
  ProgressionStatus,
  SessionId,
  WorkoutKPIs,
  WorkoutLogEntry,
} from '../types';

const EXERCISE_NAME_TO_ID: Record<string, string> = {
  'weighted bulgarian split squats': 'bulgarian-split-squats',
  'bulgarian split squats': 'bulgarian-split-squats',
  'feet-elevated push-ups': 'feet-elevated-push-ups',
  'deficit feet-elevated push-ups': 'feet-elevated-push-ups',
  'paused feet-elevated push-ups': 'feet-elevated-push-ups',
  'weighted feet-elevated push-ups': 'feet-elevated-push-ups',
  'feet-elevated pike push-ups': 'feet-elevated-push-ups',
  'push-ups': 'feet-elevated-push-ups',
  'single-arm dumbbell row': 'single-arm-db-row',
  'single-arm dumbbell row (lat style)': 'single-arm-db-row',
  'dumbbell bicep curls': 'db-bicep-curls',
  'dumbbell curls': 'db-bicep-curls',
  'overhead dumbbell triceps extension': 'overhead-triceps-ext',
  'lateral raises': 'lateral-raises',
  'leaning single-arm lateral raise': 'leaning-lateral-raise',
  'weighted dumbbell crunches': 'weighted-db-crunches',
  'kitchen-table inverted rows': 'table-inverted-rows',
  'kitchen-table inverted rows (bent-knee)': 'table-inverted-rows',
  'kitchen-table inverted rows (straight-leg)': 'table-inverted-rows',
  'feet-elevated table inverted rows': 'table-inverted-rows',
  'paused feet-elevated table rows': 'table-inverted-rows',
  'weighted / archer table rows': 'table-inverted-rows',
  'table rows': 'table-inverted-rows',
  'table rows (knees bent)': 'table-inverted-rows',
  'table rows (legs straight)': 'table-inverted-rows',
  'table rows (feet on chair)': 'table-inverted-rows',
  'table rows (feet up + 2s hold)': 'table-inverted-rows',
  'table rows (feet up + backpack)': 'table-inverted-rows',
  'pull-ups (overhand)': 'table-inverted-rows',
  'half-kneeling overhead press': 'half-kneeling-ohp',
  'half-kneeling dumbbell overhead press': 'half-kneeling-ohp',
  'close-grip dumbbell floor press': 'close-grip-floor-press',
  'close-grip push-ups': 'close-grip-push-ups',
  'bent-over rear-delt flies': 'rear-delt-flies',
  'dumbbell rdls (or single-leg rdls)': 'dumbbell-rdls',
  'dumbbell romanian deadlifts': 'dumbbell-rdls',
  'hammer curls': 'hammer-curls',
  'hammer or bicep curls': 'hammer-curls',
  'reverse crunches': 'reverse-crunches',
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
    allowsAddedWeight: Boolean(lvl.allowsAddedWeight ?? def.allowsAddedWeight),
    currentLevel: clamped,
    maxLevel: ladder.length,
  };
}

export function getExerciseDefinition(
  exerciseId: string,
  sessionId?: SessionId,
): ExerciseDefinition | undefined {
  if (sessionId) {
    const inSession = SESSIONS[sessionId].exercises.find((e) => e.id === exerciseId);
    if (inSession) return inSession;
  }
  return ALL_UNIQUE_EXERCISES.find((e) => e.id === exerciseId);
}

export function getEffectiveTargetSets(
  def: ExerciseDefinition,
  mainSetCount: 2 | 3,
  expressMode = false,
  skipLegs = false,
): number {
  if (def.grouping === 'Legs' && (expressMode || skipLegs)) {
    return 0;
  }
  if (def.grouping === 'Finisher' || def.grouping === 'Legs') {
    return 2;
  }
  if (expressMode) {
    return 2;
  }
  return mainSetCount;
}

export function clampNuobellWeight(kg: number): number {
  const safe = Number.isFinite(kg) ? kg : NUOBELL_MIN_KG;
  const snapped = Math.round(safe / NUOBELL_STEP_KG) * NUOBELL_STEP_KG;
  return Math.max(NUOBELL_MIN_KG, Math.min(NUOBELL_MAX_KG, snapped));
}

export function formatDumbbellSetup(def: ExerciseDefinition): string {
  if (def.isBodyweight) {
    return def.allowsAddedWeight ? 'BW + backpack' : 'BW';
  }
  if (def.dumbbellCount === 1) return '1 DB';
  if (def.dumbbellCount === 2) return '2 DBs';
  return 'DB';
}

export function formatDecimal(
  num: number,
  decimalFormat: DecimalFormat = 'comma',
  decimals = 1,
): string {
  const str = Number.isInteger(num) ? `${num}` : Number(num.toFixed(decimals)).toString();
  return decimalFormat === 'comma' ? str.replace('.', ',') : str;
}

export function formatWeight(kg: number, decimalFormat: DecimalFormat = 'comma'): string {
  return formatDecimal(kg, decimalFormat, 1);
}

// Biomechanical strength ratios normalized to 1-arm DB Row = 1.00 @ 10 reps (per dumbbell)
const STRENGTH_PROFILES: Record<string, { index: number; reliability: number }> = {
  'single-arm-db-row': { index: 1.0, reliability: 2.2 },
  'dumbbell-rdls': { index: 1.05, reliability: 2.0 },
  'bulgarian-split-squats': { index: 0.9, reliability: 1.8 },
  'close-grip-floor-press': { index: 0.88, reliability: 2.0 },
  'overhead-triceps-ext': { index: 0.78, reliability: 1.2 },
  'weighted-db-crunches': { index: 0.74, reliability: 0.9 },
  'half-kneeling-ohp': { index: 0.72, reliability: 1.8 },
  'hammer-curls': { index: 0.66, reliability: 1.4 },
  'db-bicep-curls': { index: 0.6, reliability: 1.4 },
  'lateral-raises': { index: 0.36, reliability: 0.6 },
};

const SIBLING_PAIRS: Record<string, string[]> = {
  'hammer-curls': ['db-bicep-curls', 'single-arm-db-row'],
  'db-bicep-curls': ['hammer-curls', 'single-arm-db-row'],
  'dumbbell-rdls': ['bulgarian-split-squats'],
  'bulgarian-split-squats': ['dumbbell-rdls'],
  'close-grip-floor-press': ['half-kneeling-ohp', 'overhead-triceps-ext'],
  'half-kneeling-ohp': ['close-grip-floor-press', 'lateral-raises'],
  'overhead-triceps-ext': ['close-grip-floor-press', 'half-kneeling-ohp'],
  'single-arm-db-row': ['hammer-curls', 'db-bicep-curls'],
};

export function estimateWeightForUnloggedExercise(
  def: ExerciseDefinition,
  exerciseWeights: Record<string, number> = {},
  entries: WorkoutLogEntry[] = [],
): { weightKg: number; basedOnCount: number } | null {
  if (def.isBodyweight) return null;
  const targetProfile = STRENGTH_PROFILES[def.id];
  if (!targetProfile) return null;

  let weightedScaleSum = 0;
  let totalWeight = 0;
  let basedOnCount = 0;

  for (const ex of ALL_UNIQUE_EXERCISES) {
    if (ex.id === def.id || ex.isBodyweight) continue;
    const profile = STRENGTH_PROFILES[ex.id];
    if (!profile) continue;

    const latest = getLatestCompletedEntryForExercise(entries, ex.id);
    const savedDial = exerciseWeights[ex.id];
    let anchorKg: number | null = null;
    let avgReps = ((ex.minReps ?? 10) + (ex.maxReps ?? 12)) / 2;
    let reliability = profile.reliability;

    if (latest && latest.weightKg > 0) {
      anchorKg = latest.weightKg;
      const validReps = latest.sets.filter((v): v is number => v !== null && v > 0);
      if (validReps.length > 0) {
        avgReps = validReps.reduce((s, r) => s + r, 0) / validReps.length;
      }
    } else if (typeof savedDial === 'number' && savedDial > 0) {
      anchorKg = savedDial;
      reliability *= 0.75;
    }

    if (anchorKg === null || anchorKg <= 0) continue;

    const w10 = (anchorKg * (1 + avgReps / 30)) / (1 + 10 / 30);
    const siblingBoost = SIBLING_PAIRS[def.id]?.includes(ex.id) ? 1.8 : 1.0;
    const weight = reliability * siblingBoost;

    weightedScaleSum += (w10 / profile.index) * weight;
    totalWeight += weight;
    basedOnCount += 1;
  }

  if (totalWeight === 0 || basedOnCount === 0) return null;

  const userScale = weightedScaleSum / totalWeight;
  const targetMidReps = ((def.minReps ?? 10) + (def.maxReps ?? 12)) / 2;
  const rawKg =
    ((userScale * targetProfile.index * (1 + 10 / 30)) / (1 + targetMidReps / 30)) * 0.94;

  return {
    weightKg: clampNuobellWeight(rawKg),
    basedOnCount,
  };
}

export function getWorkingOrEstimatedWeight(
  def: ExerciseDefinition,
  exerciseWeights: Record<string, number> = {},
  entries: WorkoutLogEntry[] = [],
): { weightKg: number | null; isEstimated: boolean; basedOnCount: number } {
  const exact = getWorkingWeightKg(def, exerciseWeights, entries);
  if (exact !== null) {
    return { weightKg: exact, isEstimated: false, basedOnCount: 0 };
  }
  const est = estimateWeightForUnloggedExercise(def, exerciseWeights, entries);
  if (est) {
    return { weightKg: est.weightKg, isEstimated: true, basedOnCount: est.basedOnCount };
  }
  return { weightKg: null, isEstimated: false, basedOnCount: 0 };
}

export function getWorkingWeightKg(
  def: ExerciseDefinition,
  exerciseWeights: Record<string, number> = {},
  entries: WorkoutLogEntry[] = [],
): number | null {
  if (def.isBodyweight && !def.allowsAddedWeight) return 0;

  const saved = exerciseWeights[def.id];
  if (typeof saved === 'number' && saved > 0) {
    return clampNuobellWeight(saved);
  }

  const latest = getLatestCompletedEntryForExercise(entries, def.id);
  if (latest && latest.weightKg > 0) {
    return clampNuobellWeight(latest.weightKg);
  }

  // First time ever: weighted exercises leave weight empty (null) rather than 0 kg;
  // Level 5 Table Row backpack starts at 0 kg until added.
  return def.isBodyweight ? 0 : null;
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

export function getCompletedEntriesForExercise(
  entries: WorkoutLogEntry[],
  exerciseId: string,
  levelFilter?: number,
): WorkoutLogEntry[] {
  return entries
    .filter((e) => {
      if (e.exerciseId !== exerciseId || isPlannedEntry(e)) return false;
      if (levelFilter !== undefined && e.level !== undefined) {
        return e.level === levelFilter;
      }
      return true;
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function getLatestCompletedEntryForExercise(
  entries: WorkoutLogEntry[],
  exerciseId: string,
  levelFilter?: number,
): WorkoutLogEntry | null {
  return getCompletedEntriesForExercise(entries, exerciseId, levelFilter)[0] ?? null;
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

export function daysBetweenISO(fromDateISO: string, toDateISO: string): number {
  const a = Date.parse(`${fromDateISO}T00:00:00Z`);
  const b = Date.parse(`${toDateISO}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return Math.max(0, Math.round((b - a) / 86_400_000));
}

export function getRecommendedNextSession(entries: WorkoutLogEntry[]): {
  sessionId: SessionId;
  reason: string;
  plannedDate?: string;
  lastDate: string | null;
  daysSinceLast: number | null;
} {
  const completed = entries
    .filter((e) => !isPlannedEntry(e))
    .sort((a, b) => b.date.localeCompare(a.date));

  const lastDate = completed[0]?.date ?? null;
  const daysSinceLast = lastDate ? daysBetweenISO(lastDate, todayISO()) : null;

  const planned = getPlannedEntriesForDate(entries);
  if (planned) {
    return {
      sessionId: planned.sessionId,
      reason: `Planned ${planned.sessionId === 'A' ? 'Session A' : 'Session B'} waiting from ${planned.date}`,
      plannedDate: planned.date,
      lastDate,
      daysSinceLast,
    };
  }

  if (completed.length === 0) {
    return {
      sessionId: 'A',
      reason: 'Start with Session A · 3x/wk alternating (A-B-A / B-A-B)',
      lastDate: null,
      daysSinceLast: null,
    };
  }

  const lastSession = completed[0].session;
  const nextId: SessionId = lastSession === 'Session A' ? 'B' : 'A';
  const agoLabel =
    daysSinceLast === 0
      ? 'earlier today'
      : daysSinceLast === 1
      ? 'yesterday'
      : `${daysSinceLast} days ago`;

  return {
    sessionId: nextId,
    reason: `Alternating after ${lastSession} (${agoLabel})`,
    lastDate,
    daysSinceLast,
  };
}

export function getCurrentWeekBounds(): { mondayISO: string; sundayISO: string } {
  const now = new Date();
  const day = now.getDay(); // 0=Sun..6=Sat
  const diffToMon = day === 0 ? -6 : 1 - day;
  const monday = new Date(now);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(now.getDate() + diffToMon);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const fmt = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate(),
    ).padStart(2, '0')}`;

  return { mondayISO: fmt(monday), sundayISO: fmt(sunday) };
}

export function getThisWeekCompletedSessionsCount(entries: WorkoutLogEntry[]): number {
  const { mondayISO, sundayISO } = getCurrentWeekBounds();
  const keys = new Set<string>();
  for (const e of entries) {
    if (isPlannedEntry(e)) continue;
    if (e.date >= mondayISO && e.date <= sundayISO) {
      keys.add(`${e.date}|${e.session}`);
    }
  }
  return keys.size;
}

export function isInBeginnerPhase(
  entries: WorkoutLogEntry[],
  beginnerStartedAt?: string,
): boolean {
  const completedKeys = new Set(
    entries.filter((e) => !isPlannedEntry(e)).map((e) => `${e.date}|${e.session}`),
  );
  if (completedKeys.size === 0) return true;
  if (beginnerStartedAt) {
    return daysBetweenISO(beginnerStartedAt, todayISO()) <= 14;
  }
  return completedKeys.size < 6;
}

export function computeProgressionForExercise(
  def: ExerciseDefinition,
  entries: WorkoutLogEntry[],
  exerciseLevels: Record<string, number> = {},
  exerciseWeights: Record<string, number> = {},
  targetSetsOverride?: number,
): ProgressionStatus {
  const resolved = resolveExerciseAtLevel(def, exerciseLevels);
  const targetSets = targetSetsOverride ?? resolved.targetSets;
  const hasLadder = Boolean(resolved.progressionLadder && resolved.progressionLadder.length > 0);
  const history = getCompletedEntriesForExercise(
    entries,
    resolved.id,
    hasLadder ? resolved.currentLevel : undefined,
  );
  const latest = history[0] ?? null;
  const prevEntry = history[1] ?? null;
  const unit = resolved.isTimed ? 'sec' : 'reps';
  const workingWeightKg = getWorkingWeightKg(resolved, exerciseWeights, entries);

  if (!latest) {
    const estimated =
      !resolved.isBodyweight && workingWeightKg === null
        ? estimateWeightForUnloggedExercise(resolved, exerciseWeights, entries)
        : null;
    const displayKg = workingWeightKg ?? estimated?.weightKg ?? null;
    const isEst = Boolean(estimated && workingWeightKg === null);

    return {
      exerciseId: resolved.id,
      exerciseName: resolved.name,
      session: resolved.session,
      state: 'new',
      lastDate: null,
      lastWeightKg: null,
      recommendedWeightKg: displayKg,
      isEstimatedWeight: isEst,
      lastSets: [],
      targetSets,
      minReps: resolved.minReps,
      maxReps: resolved.maxReps,
      isTimed: resolved.isTimed,
      isBodyweight: resolved.isBodyweight,
      isSmallMuscle: resolved.isSmallMuscle,
      allowsAddedWeight: resolved.allowsAddedWeight,
      currentLevel: hasLadder ? resolved.currentLevel : undefined,
      maxLevel: hasLadder ? resolved.maxLevel : undefined,
      headline: hasLadder
        ? `Lvl ${resolved.currentLevel} baseline`
        : resolved.isBodyweight
        ? 'Baseline session'
        : isEst && displayKg !== null
        ? `Est. ${formatWeight(displayKg)} kg`
        : workingWeightKg !== null
        ? `Dial ${formatWeight(workingWeightKg)} kg`
        : 'Pick starting weight',
      detail: resolved.isBodyweight
        ? `Target ${targetSets} × ${resolved.repRangeLabel}`
        : isEst && estimated
        ? `Estimated from ${estimated.basedOnCount} logged lift${
            estimated.basedOnCount === 1 ? '' : 's'
          } · ${formatDumbbellSetup(resolved)}`
        : `${formatDumbbellSetup(resolved)} · Target ${targetSets} × ${resolved.repRangeLabel}`,
      progressRatio: 0,
    };
  }

  const activeSets = latest.sets.slice(0, targetSets).filter((v): v is number => v !== null);
  const setsString = activeSets.join('/');

  // Bodyweight ladder exercises (Push-ups, Table Rows, Reverse Crunches)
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
          lastWeightKg: latest.weightKg,
          recommendedWeightKg: latest.weightKg,
          lastSets: activeSets,
          targetSets,
          minReps: resolved.minReps,
          maxReps: resolved.maxReps,
          isTimed: resolved.isTimed,
          isBodyweight: true,
          allowsAddedWeight: resolved.allowsAddedWeight,
          currentLevel: resolved.currentLevel,
          maxLevel: resolved.maxLevel,
          nextLevelName: nextLvl.name,
          headline: `Ready for Lvl ${resolved.currentLevel + 1}`,
          detail: `Hit ${setsString} — move up to ${nextLvl.name}`,
          progressRatio: 1,
        };
      }

      if (
        allHitCeiling &&
        resolved.allowsAddedWeight &&
        latest.weightKg < NUOBELL_MAX_KG
      ) {
        const nextBackpack = clampNuobellWeight((latest.weightKg || 0) + NUOBELL_STEP_KG);
        return {
          exerciseId: resolved.id,
          exerciseName: resolved.name,
          session: resolved.session,
          state: 'level_up',
          lastDate: latest.date,
          lastWeightKg: latest.weightKg,
          recommendedWeightKg: nextBackpack,
          lastSets: activeSets,
          targetSets,
          minReps: resolved.minReps,
          maxReps: resolved.maxReps,
          isTimed: resolved.isTimed,
          isBodyweight: true,
          allowsAddedWeight: true,
          currentLevel: resolved.currentLevel,
          maxLevel: resolved.maxLevel,
          headline: `Go heavier: try +${formatWeight(nextBackpack)} kg backpack`,
          detail: `Hit ${setsString} — add +2 kg to your backpack`,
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
          lastWeightKg: latest.weightKg,
          recommendedWeightKg: latest.weightKg,
          lastSets: activeSets,
          targetSets,
          minReps: resolved.minReps,
          maxReps: resolved.maxReps,
          isTimed: resolved.isTimed,
          isBodyweight: true,
          allowsAddedWeight: resolved.allowsAddedWeight,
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
        lastWeightKg: latest.weightKg,
        recommendedWeightKg: latest.weightKg,
        lastSets: activeSets,
        targetSets,
        minReps: resolved.minReps,
        maxReps: resolved.maxReps,
        isTimed: resolved.isTimed,
        isBodyweight: true,
        allowsAddedWeight: resolved.allowsAddedWeight,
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
        : `Last: ${setsString} (${total} ${unit})`,
      detail: resolved.maxReps
        ? `Aim to beat ${setsString} toward ${targetSets}×${resolved.maxReps}`
        : `Aim to beat ${total} clean ${unit}`,
      progressRatio:
        resolved.maxReps && activeSets.length > 0
          ? Math.min(1, total / (targetSets * resolved.maxReps))
          : 0.65,
    };
  }

  // Weighted exercises (NÜOBELL 232 +2 kg progression & -2 kg deload check)
  const effectiveWeight = workingWeightKg ?? latest.weightKg;

  if (resolved.maxReps !== null) {
    if (latest.weightKg > 0 && workingWeightKg !== null && workingWeightKg !== latest.weightKg) {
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
        isSmallMuscle: resolved.isSmallMuscle,
        headline:
          workingWeightKg > latest.weightKg
            ? `Dial ${formatWeight(workingWeightKg)} kg (new)`
            : `Dial ${formatWeight(workingWeightKg)} kg`,
        detail: `Reset to ${targetSets} × ${resetReps} ${unit} @ ${formatWeight(workingWeightKg)} kg`,
        progressRatio: 0,
      };
    }

    // Check 2 consecutive sessions below bottom of rep range -> suggest -2 kg
    if (
      resolved.minReps !== null &&
      prevEntry &&
      latest.weightKg > NUOBELL_MIN_KG
    ) {
      const latestReps = latest.sets.slice(0, targetSets).filter((v): v is number => v !== null);
      const prevReps = prevEntry.sets.slice(0, targetSets).filter((v): v is number => v !== null);
      const latestBelow = latestReps.length > 0 && latestReps.some((r) => r < resolved.minReps!);
      const prevBelow = prevReps.length > 0 && prevReps.some((r) => r < resolved.minReps!);

      if (latestBelow && prevBelow) {
        const lowerKg = clampNuobellWeight(latest.weightKg - NUOBELL_STEP_KG);
        return {
          exerciseId: resolved.id,
          exerciseName: resolved.name,
          session: resolved.session,
          state: 'deload',
          lastDate: latest.date,
          lastWeightKg: latest.weightKg,
          recommendedWeightKg: lowerKg,
          lastSets: activeSets,
          targetSets,
          minReps: resolved.minReps,
          maxReps: resolved.maxReps,
          isTimed: resolved.isTimed,
          isBodyweight: false,
          isSmallMuscle: resolved.isSmallMuscle,
          headline: `Below ${resolved.minReps} reps 2× · Try ${formatWeight(lowerKg)} kg (−2 kg)`,
          detail: `Reps fell short two sessions in a row — step down to ${formatWeight(lowerKg)} kg`,
          progressRatio: 0.25,
        };
      }
    }

    const allHitCeiling =
      activeSets.length >= targetSets && activeSets.every((r) => r >= resolved.maxReps!);
    const totalTargetCeiling = targetSets * resolved.maxReps;
    const clampedSum = activeSets.reduce((sum, r) => sum + Math.min(r, resolved.maxReps!), 0);
    const missingToCeiling = Math.max(0, totalTargetCeiling - clampedSum);
    const ratio = Math.min(1, clampedSum / totalTargetCeiling);

    if (allHitCeiling) {
      if (effectiveWeight >= NUOBELL_MAX_KG) {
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
          isSmallMuscle: resolved.isSmallMuscle,
          headline: `Max ${NUOBELL_MAX_KG} kg hit (${setsString})`,
          detail: 'NÜOBELL 32 kg ceiling hit — add pauses or slower lowering',
          progressRatio: 1,
        };
      }

      const nextWeight = clampNuobellWeight(effectiveWeight + NUOBELL_STEP_KG);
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
        isSmallMuscle: resolved.isSmallMuscle,
        headline: `Go heavier: try ${formatWeight(nextWeight)} kg`,
        detail: `Hit ${setsString} @ ${formatWeight(effectiveWeight)} kg — advance +2 kg & ${resetNote}`,
        progressRatio: 1,
      };
    }

    if (
      missingToCeiling <= 2 &&
      activeSets.length >= targetSets &&
      effectiveWeight < NUOBELL_MAX_KG
    ) {
      const nextWeight = clampNuobellWeight(effectiveWeight + NUOBELL_STEP_KG);
      return {
        exerciseId: resolved.id,
        exerciseName: resolved.name,
        session: resolved.session,
        state: 'close',
        lastDate: latest.date,
        lastWeightKg: latest.weightKg,
        recommendedWeightKg: effectiveWeight,
        lastSets: activeSets,
        targetSets,
        minReps: resolved.minReps,
        maxReps: resolved.maxReps,
        isTimed: resolved.isTimed,
        isBodyweight: false,
        isSmallMuscle: resolved.isSmallMuscle,
        headline: resolved.isSmallMuscle
          ? `Add reps first · ${missingToCeiling} from ${formatWeight(nextWeight)} kg`
          : `${missingToCeiling} ${missingToCeiling === 1 ? 'rep' : 'reps'} from ${formatWeight(nextWeight)} kg`,
        detail: `Last ${setsString} @ ${formatWeight(effectiveWeight)} kg — hit ${targetSets}×${resolved.maxReps} to unlock ${formatWeight(nextWeight)} kg`,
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
      recommendedWeightKg: effectiveWeight,
      lastSets: activeSets,
      targetSets,
      minReps: resolved.minReps,
      maxReps: resolved.maxReps,
      isTimed: resolved.isTimed,
      isBodyweight: false,
      isSmallMuscle: resolved.isSmallMuscle,
      headline: resolved.isSmallMuscle
        ? `Add reps first · ${formatWeight(effectiveWeight)} kg (${setsString})`
        : `Hold ${formatWeight(effectiveWeight)} kg (${setsString})`,
      detail: `Build toward ${targetSets}×${resolved.maxReps} ${unit} @ ${formatWeight(effectiveWeight)} kg`,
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
    recommendedWeightKg: effectiveWeight,
    lastSets: activeSets,
    targetSets,
    minReps: resolved.minReps,
    maxReps: resolved.maxReps,
    isTimed: resolved.isTimed,
    isBodyweight: resolved.isBodyweight,
    headline: `Last: ${setsString} @ ${formatWeight(effectiveWeight)} kg`,
    detail: `Keep building clean volume`,
    progressRatio: 0.5,
  };
}

export function computeNextSessionSetTargets(
  def: ExerciseDefinition,
  entries: WorkoutLogEntry[],
  targetSets: number,
  exerciseLevels: Record<string, number> = {},
  exerciseWeights: Record<string, number> = {},
): {
  weightKg: number | null;
  targetReps: [number | null, number | null, number | null];
  isLevelUp: boolean;
} {
  const resolved = resolveExerciseAtLevel(def, exerciseLevels);
  const status = computeProgressionForExercise(
    def,
    entries,
    exerciseLevels,
    exerciseWeights,
    targetSets,
  );
  const workingWeightKg = getWorkingWeightKg(resolved, exerciseWeights, entries);
  const floorReps = resolved.minReps ?? 8;

  if (status.state === 'new' || status.lastSets.length === 0) {
    const resolvedWeight =
      resolved.isBodyweight && !resolved.allowsAddedWeight
        ? 0
        : workingWeightKg ?? status.recommendedWeightKg;
    return {
      weightKg: resolvedWeight,
      targetReps: [floorReps, floorReps, targetSets >= 3 ? floorReps : null],
      isLevelUp: false,
    };
  }

  if (
    !resolved.isBodyweight &&
    status.lastWeightKg !== null &&
    workingWeightKg !== null &&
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
      ? resolved.allowsAddedWeight
        ? status.recommendedWeightKg ?? 0
        : 0
      : status.recommendedWeightKg ?? clampNuobellWeight((status.lastWeightKg ?? NUOBELL_MIN_KG) + NUOBELL_STEP_KG);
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
    weightKg: resolved.isBodyweight && !resolved.allowsAddedWeight ? 0 : workingWeightKg,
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

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
