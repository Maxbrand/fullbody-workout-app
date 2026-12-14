import { TableRowGrip, WorkoutLogEntry } from '../types';
import { getEntryCompletedSetsCount, isPlannedEntry, todayISO } from './progression';

export type MuscleId =
  | 'chest'
  | 'front-side-delts'
  | 'rear-delts'
  | 'upper-back'
  | 'lats'
  | 'lower-back'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'abs'
  | 'quads'
  | 'glutes'
  | 'hamstrings'
  | 'calves';

export const MUSCLE_METADATA: { id: MuscleId; label: string; shortLabel: string }[] = [
  { id: 'chest', label: 'Chest', shortLabel: 'Chest' },
  { id: 'upper-back', label: 'Upper Back & Traps', shortLabel: 'Upper Back' },
  { id: 'lats', label: 'Lats', shortLabel: 'Lats' },
  { id: 'lower-back', label: 'Lower Back', shortLabel: 'Lower Back' },
  { id: 'front-side-delts', label: 'Front & Side Delts', shortLabel: 'Front/Side Delts' },
  { id: 'rear-delts', label: 'Rear Delts', shortLabel: 'Rear Delts' },
  { id: 'biceps', label: 'Biceps', shortLabel: 'Biceps' },
  { id: 'triceps', label: 'Triceps', shortLabel: 'Triceps' },
  { id: 'forearms', label: 'Forearms & Grip', shortLabel: 'Forearms' },
  { id: 'abs', label: 'Abs & Core', shortLabel: 'Abs' },
  { id: 'quads', label: 'Quads', shortLabel: 'Quads' },
  { id: 'glutes', label: 'Glutes', shortLabel: 'Glutes' },
  { id: 'hamstrings', label: 'Hamstrings', shortLabel: 'Hamstrings' },
  { id: 'calves', label: 'Calves', shortLabel: 'Calves' },
];

export function getMuscleLabel(id: MuscleId): string {
  return MUSCLE_METADATA.find((m) => m.id === id)?.label ?? id;
}

export function getExerciseMuscleMap(
  exerciseId: string,
  level?: number,
  grip?: TableRowGrip,
): Partial<Record<MuscleId, 1 | 0.5>> {
  switch (exerciseId) {
    case 'feet-elevated-push-ups':
      if ((level ?? 1) >= 5) {
        return { 'front-side-delts': 1, triceps: 1, chest: 0.5 };
      }
      return { chest: 1, triceps: 0.5, 'front-side-delts': 0.5 };

    case 'single-arm-db-row':
      return { lats: 1, 'upper-back': 0.5, 'rear-delts': 0.5, biceps: 0.5, forearms: 0.5 };

    case 'db-bicep-curls':
      return { biceps: 1, forearms: 0.5 };

    case 'overhead-triceps-ext':
      return { triceps: 1 };

    case 'lateral-raises':
    case 'leaning-lateral-raise':
      return { 'front-side-delts': 1 };

    case 'weighted-db-crunches':
    case 'reverse-crunches':
      return { abs: 1 };

    case 'bulgarian-split-squats':
      return { quads: 1, glutes: 1, hamstrings: 0.5 };

    case 'close-grip-floor-press':
      return { chest: 1, triceps: 1, 'front-side-delts': 0.5 };

    case 'table-inverted-rows':
      return {
        'upper-back': 1,
        lats: 1,
        'rear-delts': 0.5,
        biceps: grip === 'palms-toward' ? 1 : 0.5,
        forearms: 0.5,
      };

    case 'half-kneeling-ohp':
      return { 'front-side-delts': 1, triceps: 0.5 };

    case 'hammer-curls':
      return { biceps: 1, forearms: 1 };

    case 'dumbbell-rdls':
      return { hamstrings: 1, glutes: 1, 'lower-back': 1, 'upper-back': 0.5, forearms: 0.5 };

    case 'close-grip-push-ups':
      return { triceps: 1, chest: 1, 'front-side-delts': 0.5 };

    case 'rear-delt-flies':
      return { 'rear-delts': 1, 'upper-back': 0.5 };

    default:
      return {};
  }
}

export function getExerciseMuscleBreakdown(
  exerciseId: string,
  level?: number,
  grip?: TableRowGrip,
): {
  primary: MuscleId[];
  secondary: MuscleId[];
  map: Partial<Record<MuscleId, 1 | 0.5>>;
} {
  const map = getExerciseMuscleMap(exerciseId, level, grip);
  const primary: MuscleId[] = [];
  const secondary: MuscleId[] = [];
  for (const m of MUSCLE_METADATA) {
    const factor = map[m.id];
    if (factor === 1) primary.push(m.id);
    else if (factor === 0.5) secondary.push(m.id);
  }
  return { primary, secondary, map };
}

export function getVolumeTier(sets: number): 0 | 1 | 2 | 3 {
  if (sets <= 0) return 0;
  if (sets < 3) return 1;
  if (sets < 6) return 2;
  return 3;
}

export function tierToIntensity(tier: 0 | 1 | 2 | 3): number {
  if (tier === 0) return 0;
  if (tier === 1) return 0.34;
  if (tier === 2) return 0.64;
  return 0.94;
}

export function computeRecentMuscleVolume(
  entries: WorkoutLogEntry[],
  days = 7,
): {
  sessionsCount: number;
  setsByMuscle: Record<MuscleId, number>;
  sourcesByMuscle: Record<
    MuscleId,
    { exercise: string; sets: number; role: 'primary' | 'secondary' }[]
  >;
} {
  const todayStr = todayISO();
  const todayMs = Date.parse(`${todayStr}T00:00:00Z`);
  const windowStartMs = todayMs - (days - 1) * 86_400_000;

  const setsByMuscle = {} as Record<MuscleId, number>;
  const sourcesByMuscle = {} as Record<
    MuscleId,
    { exercise: string; sets: number; role: 'primary' | 'secondary' }[]
  >;

  for (const m of MUSCLE_METADATA) {
    setsByMuscle[m.id] = 0;
    sourcesByMuscle[m.id] = [];
  }

  const sessionDates = new Set<string>();

  for (const entry of entries) {
    if (isPlannedEntry(entry) || !entry.date) continue;
    const entryMs = Date.parse(`${entry.date}T00:00:00Z`);
    if (!Number.isFinite(entryMs) || entryMs < windowStartMs || entryMs > todayMs) continue;

    const completedSets = getEntryCompletedSetsCount(entry);
    if (completedSets <= 0) continue;

    sessionDates.add(entry.date);
    const map = getExerciseMuscleMap(entry.exerciseId, entry.level, entry.grip);

    for (const [mKey, factor] of Object.entries(map) as [MuscleId, 1 | 0.5][]) {
      const contribution = completedSets * factor;
      setsByMuscle[mKey] += contribution;
      const role: 'primary' | 'secondary' = factor >= 1 ? 'primary' : 'secondary';
      const existing = sourcesByMuscle[mKey].find(
        (s) => s.exercise === entry.exercise && s.role === role,
      );
      if (existing) {
        existing.sets += contribution;
      } else {
        sourcesByMuscle[mKey].push({ exercise: entry.exercise, sets: contribution, role });
      }
    }
  }

  for (const m of MUSCLE_METADATA) {
    sourcesByMuscle[m.id].sort((a, b) => b.sets - a.sets);
  }

  return {
    sessionsCount: sessionDates.size,
    setsByMuscle,
    sourcesByMuscle,
  };
}
