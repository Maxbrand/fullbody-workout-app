export type SessionId = 'A' | 'B';
export type GroupingType = 'Superset 1' | 'Superset 2' | 'Finisher' | 'Legs';
export type NavTab = 'workout' | 'history' | 'plan';
export type ThemePreference = 'system' | 'light' | 'dark';
export type DecimalFormat = 'comma' | 'dot';
export type ScheduleMode = '2x' | '3x';
export type TableRowGrip = 'palms-away' | 'palms-toward';

export interface ProgressionLevel {
  level: number;
  name: string;
  repRangeLabel: string;
  minReps: number;
  maxReps: number;
  cue: string;
  allowsAddedWeight?: boolean;
}

export interface ExerciseDefinition {
  id: string;
  session: SessionId;
  grouping: GroupingType;
  name: string;
  targetMuscles: string;
  targetSets: number;
  repRangeLabel: string;
  minReps: number | null;
  maxReps: number | null;
  perSide: boolean;
  isBodyweight: boolean;
  isMaxReps: boolean;
  isTimed: boolean;
  isSmallMuscle?: boolean;
  allowsAddedWeight?: boolean;
  defaultWeightKg: number;
  dumbbellCount?: 1 | 2;
  restSeconds: number;
  restLabel: string;
  cue: string;
  progressionLadder?: ProgressionLevel[];
}

export interface SessionDefinition {
  id: SessionId;
  name: string;
  title: string;
  focus: string;
  duration: string;
  exercises: ExerciseDefinition[];
}

export interface ProgramPillar {
  label: string;
  headline: string;
  detail: string;
}

export interface ProgramProtocol {
  title: string;
  coreRule: string;
  details: string;
  cue: string;
}

export interface WorkoutLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  session: 'Session A' | 'Session B';
  grouping: GroupingType;
  exerciseId: string;
  exercise: string;
  targetSets: number;
  sets: [number | null, number | null, number | null];
  weightKg: number;
  rpe: number | null;
  notes: string;
  level?: number;
  grip?: TableRowGrip;
  isPlanned?: boolean;
}

export type ProgressionState =
  | 'level_up'
  | 'close'
  | 'building'
  | 'deload'
  | 'bodyweight'
  | 'new';

export interface ProgressionStatus {
  exerciseId: string;
  exerciseName: string;
  session: SessionId;
  state: ProgressionState;
  lastDate: string | null;
  lastWeightKg: number | null;
  recommendedWeightKg: number | null;
  isEstimatedWeight?: boolean;
  lastSets: (number | null)[];
  targetSets: number;
  minReps: number | null;
  maxReps: number | null;
  isTimed: boolean;
  isBodyweight: boolean;
  isSmallMuscle?: boolean;
  allowsAddedWeight?: boolean;
  currentLevel?: number;
  maxLevel?: number;
  nextLevelName?: string;
  headline: string;
  detail: string;
  progressRatio: number; // 0 to 1
}

export interface ActiveExerciseDraft {
  exerciseId: string;
  name: string;
  grouping: GroupingType;
  targetSets: number;
  sets: [number | null, number | null, number | null];
  completedSets: [boolean, boolean, boolean];
  weightKg: number | null;
  rpe: number | null;
  notes: string;
  grip?: TableRowGrip;
  skipped: boolean;
}

export interface ActiveWorkoutDraft {
  sessionId: SessionId;
  date: string;
  startedAt: number;
  expressMode: boolean;
  skipLegs?: boolean;
  mainSetCount: 2 | 3;
  resumedPlannedDate?: string;
  exercises: Record<string, ActiveExerciseDraft>;
}

export interface AppSettings {
  theme: ThemePreference;
  soundEnabled: boolean;
  defaultRestSeconds: number;
  wakeLockEnabled: boolean;
  decimalFormat: DecimalFormat;
  scheduleMode: ScheduleMode;
  mainSetCount: 2 | 3;
  exerciseLevels: Record<string, number>;
  exerciseWeights: Record<string, number>;
  beginnerStartedAt?: string;
  tableSafetyAcknowledged?: boolean;
  tableRowGrip?: TableRowGrip;
}

export interface WorkoutKPIs {
  workoutsLogged: number;
  completedWorkouts: number;
  setsCompleted: number;
  totalReps: number;
  totalVolumeKg: number;
  latestSessionDate: string;
}

export interface HealthActivity {
  id: string;
  date: string;
  name: string;
  type: string;
  durationMin: number;
  distanceKm?: number;
  avgHr?: number;
  calories?: number;
}

export interface HealthSnapshot {
  source: 'google-health' | 'takeout-csv' | 'sample';
  syncedAt: string;
  stepsToday: number | null;
  steps7dAvg: number | null;
  weightKg: number | null;
  recentActivities: HealthActivity[];
}

export interface GoogleHealthStatus {
  clientId: string;
  connected: boolean;
  hasCachedData?: boolean;
  lastSyncedAt: string | null;
  expiresAt: number | null;
}
