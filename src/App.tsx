import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { BookOpen, Cloud, Dumbbell, History } from 'lucide-react';
import {
  ALL_UNIQUE_EXERCISES,
  DEFAULT_SETTINGS,
  INITIAL_LOG_ENTRIES,
  SESSIONS,
} from './data/sheetData';
import { CloudSyncDialog } from './components/CloudSyncDialog';
import { HealthSyncDialog } from './components/HealthSyncDialog';
import { HistoryView } from './components/HistoryView';
import { PlanView } from './components/PlanView';
import { RestTimerBar } from './components/RestTimerBar';
import { WorkoutView } from './components/WorkoutView';
import {
  ActiveExerciseDraft,
  ActiveWorkoutDraft,
  AppSettings,
  GoogleHealthStatus,
  HealthSnapshot,
  NavTab,
  SessionId,
  WorkoutLogEntry,
} from './types';
import { playTimerChime, triggerHapticFeedback } from './utils/audio';
import {
  CloudSyncState,
  connectUserCloudSync,
  deleteEntryFromCloud,
  markLocalDirty,
  pushEntriesToCloud,
  replaceAllEntriesInCloud,
  resolveRedirectSignIn,
  saveSettingsToCloud,
  signInWithGoogle,
  signOutFromCloud,
  upsertEntryToCloud,
} from './utils/cloudSync';
import { auth } from './utils/firebase';
import {
  fetchGoogleHealthSnapshotBrowser,
  loadSavedGoogleClientId,
  preloadGisScript,
  requestGoogleHealthToken,
  saveGoogleClientId,
  writeWorkoutToGoogleHealth,
} from './utils/healthSync';
import {
  checkLiveSetCeilingReached,
  clampNuobellWeight,
  computeNextSessionSetTargets,
  estimateWeightForUnloggedExercise,
  getEffectiveTargetSets,
  getExerciseDefinition,
  getWorkingOrEstimatedWeight,
  isPlannedEntry,
  resolveExerciseAtLevel,
  todayISO,
} from './utils/progression';

const STORAGE_ENTRIES_KEY = 'fb_workout_entries_v1';
const STORAGE_SETTINGS_KEY = 'fb_workout_settings_v1';
const STORAGE_DRAFT_KEY = 'fb_workout_active_draft_v1';
const STORAGE_HEALTH_KEY = 'fb_workout_health_v1';

function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function loadInitialEntries(): WorkoutLogEntry[] {
  const loaded = loadJSON<WorkoutLogEntry[]>(STORAGE_ENTRIES_KEY, INITIAL_LOG_ENTRIES);
  return loaded.filter((e) => !e.id.startsWith('seed-'));
}

function loadInitialSettings(entries: WorkoutLogEntry[]): AppSettings {
  const loaded = loadJSON<Partial<AppSettings>>(STORAGE_SETTINGS_KEY, DEFAULT_SETTINGS);
  const completedDates = entries
    .filter((e) => !isPlannedEntry(e) && e.date)
    .map((e) => e.date)
    .sort();
  return {
    ...DEFAULT_SETTINGS,
    ...loaded,
    scheduleMode: '3x',
    decimalFormat: loaded.decimalFormat ?? 'comma',
    mainSetCount: loaded.mainSetCount ?? 2,
    exerciseLevels: loaded.exerciseLevels ?? {},
    exerciseWeights: loaded.exerciseWeights ?? {},
    beginnerStartedAt: loaded.beginnerStartedAt ?? completedDates[0] ?? todayISO(),
  };
}

function loadInitialHealth(): HealthSnapshot | null {
  const raw = loadJSON<Record<string, unknown> | null>(STORAGE_HEALTH_KEY, null);
  if (!raw || typeof raw !== 'object') return null;
  return {
    source:
      raw.source === 'google-health' || raw.source === 'takeout-csv' || raw.source === 'sample'
        ? raw.source
        : 'google-health',
    syncedAt: typeof raw.syncedAt === 'string' ? raw.syncedAt : new Date(0).toISOString(),
    stepsToday: typeof raw.stepsToday === 'number' ? raw.stepsToday : null,
    steps7dAvg: typeof raw.steps7dAvg === 'number' ? raw.steps7dAvg : null,
    weightKg: typeof raw.weightKg === 'number' ? raw.weightKg : null,
    recentActivities: Array.isArray(raw.recentActivities)
      ? (raw.recentActivities as HealthSnapshot['recentActivities'])
      : [],
  };
}

function hydrateActiveDraft(
  rawDraft: ActiveWorkoutDraft | null,
  settings: AppSettings,
  entries: WorkoutLogEntry[],
): ActiveWorkoutDraft | null {
  if (!rawDraft) return null;
  let changed = false;
  const nextExercises: Record<string, ActiveExerciseDraft> = {};
  for (const [id, exDraft] of Object.entries(rawDraft.exercises)) {
    const def = getExerciseDefinition(exDraft.exerciseId || id, rawDraft.sessionId);
    if (def && !def.isBodyweight && (exDraft.weightKg === 0 || exDraft.weightKg === null || exDraft.weightKg === undefined)) {
      nextExercises[id] = {
        ...exDraft,
        weightKg: getWorkingOrEstimatedWeight(def, settings.exerciseWeights, entries).weightKg,
      };
      changed = true;
    } else {
      nextExercises[id] = exDraft;
    }
  }
  const sessionExercises = SESSIONS[rawDraft.sessionId]?.exercises ?? [];
  for (const ex of sessionExercises) {
    if (!nextExercises[ex.id]) {
      const resolved = resolveExerciseAtLevel(ex, settings.exerciseLevels);
      const effectiveSets = Math.max(
        1,
        getEffectiveTargetSets(
          resolved,
          rawDraft.mainSetCount ?? settings.mainSetCount,
          rawDraft.expressMode,
          Boolean(rawDraft.skipLegs),
        ),
      );
      const targets = computeNextSessionSetTargets(
        ex,
        entries,
        effectiveSets,
        settings.exerciseLevels,
        settings.exerciseWeights,
      );
      nextExercises[resolved.id] = {
        exerciseId: resolved.id,
        name: resolved.name,
        grouping: resolved.grouping,
        targetSets: effectiveSets,
        sets: targets.targetReps,
        completedSets: [false, false, false],
        weightKg: resolved.isBodyweight && !resolved.allowsAddedWeight ? 0 : targets.weightKg,
        rpe: null,
        notes: '',
        grip: resolved.id === 'table-inverted-rows' ? settings.tableRowGrip ?? 'palms-away' : undefined,
        skipped:
          resolved.grouping === 'Legs' &&
          (rawDraft.expressMode || Boolean(rawDraft.skipLegs)),
      };
      changed = true;
    }
  }
  return changed ? { ...rawDraft, exercises: nextExercises } : rawDraft;
}

export function App() {
  const [tab, setTab] = useState<NavTab>('workout');
  const [entries, setEntries] = useState<WorkoutLogEntry[]>(loadInitialEntries);
  const [settings, setSettings] = useState<AppSettings>(() =>
    loadInitialSettings(loadInitialEntries()),
  );
  const [activeDraft, setActiveDraft] = useState<ActiveWorkoutDraft | null>(() => {
    const initialEntries = loadInitialEntries();
    return hydrateActiveDraft(
      loadJSON<ActiveWorkoutDraft | null>(STORAGE_DRAFT_KEY, null),
      loadInitialSettings(initialEntries),
      initialEntries,
    );
  });
  const [healthData, setHealthData] = useState<HealthSnapshot | null>(loadInitialHealth);
  const [healthClientId, setHealthClientId] = useState<string>(() => loadSavedGoogleClientId());
  const [healthToken, setHealthToken] = useState<{ accessToken: string; expiresAt: number } | null>(
    null,
  );
  const [showHealthDialog, setShowHealthDialog] = useState(false);
  const [isSyncingHealth, setIsSyncingHealth] = useState(false);
  const [lastHealthWrite, setLastHealthWrite] = useState<{
    ok: boolean;
    message: string;
    at: string;
  } | null>(null);

  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [cloudSyncState, setCloudSyncState] = useState<CloudSyncState>('idle');
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);
  const [isSigningInCloud, setIsSigningInCloud] = useState(false);
  const [showCloudDialog, setShowCloudDialog] = useState(false);

  const entriesRef = useRef(entries);
  entriesRef.current = entries;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const [restTimer, setRestTimer] = useState<{
    active: boolean;
    isRunning: boolean;
    secondsLeft: number;
    totalSeconds: number;
    label: string;
  }>({
    active: false,
    isRunning: false,
    secondsLeft: 50,
    totalSeconds: 50,
    label: '',
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_ENTRIES_KEY, JSON.stringify(entries));
  }, [entries]);

  useEffect(() => {
    localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    if (activeDraft) {
      localStorage.setItem(STORAGE_DRAFT_KEY, JSON.stringify(activeDraft));
    } else {
      localStorage.removeItem(STORAGE_DRAFT_KEY);
    }
  }, [activeDraft]);

  useEffect(() => {
    if (healthData) {
      localStorage.setItem(STORAGE_HEALTH_KEY, JSON.stringify(healthData));
    } else {
      localStorage.removeItem(STORAGE_HEALTH_KEY);
    }
  }, [healthData]);

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'system') {
      root.removeAttribute('data-theme');
    } else {
      root.setAttribute('data-theme', settings.theme);
    }
  }, [settings.theme]);

  useEffect(() => {
    if (!activeDraft) {
      setElapsedSeconds(0);
      return;
    }
    const updateElapsed = () => {
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - activeDraft.startedAt) / 1000)));
    };
    updateElapsed();
    const id = window.setInterval(updateElapsed, 1000);
    return () => window.clearInterval(id);
  }, [activeDraft]);

  useEffect(() => {
    if (!activeDraft || !settings.wakeLockEnabled || !('wakeLock' in navigator)) return;
    let sentinel: WakeLockSentinel | null = null;
    navigator.wakeLock
      .request('screen')
      .then((s) => {
        sentinel = s;
      })
      .catch(() => {});
    return () => {
      sentinel?.release().catch(() => {});
    };
  }, [activeDraft, settings.wakeLockEnabled]);

  useEffect(() => {
    if (!restTimer.active || !restTimer.isRunning) return;
    const id = window.setInterval(() => {
      setRestTimer((prev) => {
        if (!prev.active || !prev.isRunning) return prev;
        if (prev.secondsLeft <= 1) {
          if (settings.soundEnabled) playTimerChime();
          triggerHapticFeedback();
          return { ...prev, secondsLeft: 0, isRunning: false, active: false };
        }
        return { ...prev, secondsLeft: prev.secondsLeft - 1 };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [restTimer.active, restTimer.isRunning, settings.soundEnabled]);

  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((msg: string, durationMs = 3400) => {
    setToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
      toastTimerRef.current = null;
    }, durationMs);
  }, []);

  useEffect(() => {
    if (healthClientId) {
      preloadGisScript();
    }
  }, [healthClientId]);

  useEffect(() => {
    void resolveRedirectSignIn();
  }, []);

  useEffect(() => {
    let disconnectCloud: (() => void) | null = null;
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      disconnectCloud?.();
      disconnectCloud = null;
      setCloudUser(user);
      if (!user) {
        setCloudSyncState('idle');
        setCloudSyncError(null);
        return;
      }
      disconnectCloud = connectUserCloudSync(
        user.uid,
        () => entriesRef.current,
        () => settingsRef.current,
        {
          onEntriesSnapshot: (cloudEntries) => {
            setEntries(cloudEntries);
          },
          onSettingsSnapshot: (cloudSettings) => {
            setSettings(cloudSettings);
          },
          onSyncStateChange: (state, errorMsg) => {
            setCloudSyncState(state);
            setCloudSyncError(errorMsg ?? null);
          },
          onMergedLocalEntries: (count) => {
            showToast(`Synced ${count} existing workout(s) to cloud`);
          },
        },
      );
    });

    return () => {
      disconnectCloud?.();
      unsubAuth();
    };
  }, [showToast]);

  const commitSettings = useCallback(
    (updater: Partial<AppSettings> | ((prev: AppSettings) => AppSettings)) => {
      const prev = settingsRef.current;
      const next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
      settingsRef.current = next;
      setSettings(next);
      if (cloudUser) {
        void saveSettingsToCloud(cloudUser.uid, next).catch((err) => {
          showToast(err instanceof Error ? `Cloud settings sync failed: ${err.message}` : 'Cloud settings sync failed');
        });
      }
    },
    [cloudUser, showToast],
  );

  const handleCloudSignIn = useCallback(async () => {
    setIsSigningInCloud(true);
    try {
      const user = await signInWithGoogle();
      if (user) {
        showToast(`Signed in as ${user.email || user.displayName || 'Google user'}`);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Google sign-in failed');
    } finally {
      setIsSigningInCloud(false);
    }
  }, [showToast]);

  const handleCloudSignOut = useCallback(async () => {
    try {
      await signOutFromCloud();
      setShowCloudDialog(false);
      showToast('Signed out of Cloud Sync');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Sign out failed');
    }
  }, [showToast]);

  const syncWithAccessToken = useCallback(
    async (accessToken: string) => {
      const { snapshot, warnings } = await fetchGoogleHealthSnapshotBrowser(accessToken);
      setHealthData(snapshot);
      if (warnings.length > 0) {
        showToast(`Synced with ${warnings.length} partial warning(s)`);
      } else {
        showToast('Synced Google Health metrics!');
      }
    },
    [showToast],
  );

  const handleConnectAndSync = useCallback(
    async (clientIdInput: string) => {
      const cleanId = clientIdInput.trim();
      saveGoogleClientId(cleanId);
      setHealthClientId(cleanId);
      setIsSyncingHealth(true);
      try {
        const token = await requestGoogleHealthToken(cleanId);
        setHealthToken(token);
        await syncWithAccessToken(token.accessToken);
      } finally {
        setIsSyncingHealth(false);
      }
    },
    [syncWithAccessToken],
  );

  const ensureHealthAccessToken = useCallback(async (): Promise<string> => {
    if (healthToken && healthToken.expiresAt - Date.now() > 60_000) {
      return healthToken.accessToken;
    }
    const token = await requestGoogleHealthToken(healthClientId);
    setHealthToken(token);
    return token.accessToken;
  }, [healthToken, healthClientId]);

  const handleSyncNow = useCallback(async () => {
    setIsSyncingHealth(true);
    try {
      const token = await ensureHealthAccessToken();
      await syncWithAccessToken(token);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Google Health sync failed');
    } finally {
      setIsSyncingHealth(false);
    }
  }, [ensureHealthAccessToken, syncWithAccessToken, showToast]);

  const handleWriteWorkoutToHealth = useCallback(
    async (params: {
      sessionName: string;
      startedAt: number;
      endedAt: number;
      entries: WorkoutLogEntry[];
      expressMode?: boolean;
    }) => {
      setIsSyncingHealth(true);
      try {
        const token = await ensureHealthAccessToken();
        const res = await writeWorkoutToGoogleHealth(token, params);
        setLastHealthWrite({
          ok: true,
          message: `Logged ${res.summary} to Google Health`,
          at: new Date().toISOString(),
        });
        showToast('Logged workout to Google Health!');
        try {
          const { snapshot } = await fetchGoogleHealthSnapshotBrowser(token);
          setHealthData(snapshot);
        } catch {
          // Write succeeded; ignore follow-up snapshot refresh warning
        }
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : 'Google Health write failed';
        setLastHealthWrite({
          ok: false,
          message: errMsg,
          at: new Date().toISOString(),
        });
        showToast(`Google Health write failed: ${errMsg}`, 6500);
      } finally {
        setIsSyncingHealth(false);
      }
    },
    [ensureHealthAccessToken, showToast],
  );

  const handleDisconnectHealth = useCallback(() => {
    setHealthToken(null);
    if (healthData?.source === 'google-health') {
      setHealthData(null);
    }
    showToast('Disconnected Google Health');
  }, [healthData, showToast]);

  const tokenValid = Boolean(healthToken && healthToken.expiresAt > Date.now());
  const healthStatus: GoogleHealthStatus = {
    clientId: healthClientId,
    connected: tokenValid,
    hasCachedData: Boolean(healthData),
    expiresAt: healthToken?.expiresAt ?? null,
    lastSyncedAt: healthData?.syncedAt ?? null,
  };

  const handleSetExerciseLevel = useCallback(
    (exerciseId: string, nextLevel: number) => {
      const def = getExerciseDefinition(exerciseId);
      const maxLvl = def?.progressionLadder?.length ?? 1;
      const clamped = Math.max(1, Math.min(maxLvl, nextLevel));
      commitSettings((prev) => ({
        ...prev,
        exerciseLevels: {
          ...prev.exerciseLevels,
          [exerciseId]: clamped,
        },
      }));
      if (def) {
        const resolved = resolveExerciseAtLevel(def, { [exerciseId]: clamped });
        setActiveDraft((prev) => {
          if (!prev) return prev;
          const nextExercises = { ...prev.exercises };
          let updated = false;
          for (const [slotId, exDraft] of Object.entries(nextExercises)) {
            if (exDraft.exerciseId === exerciseId) {
              nextExercises[slotId] = {
                ...exDraft,
                name: resolved.name,
              };
              updated = true;
            }
          }
          return updated ? { ...prev, exercises: nextExercises } : prev;
        });
      }
      showToast(`Updated progression to Lvl ${clamped}`);
    },
    [commitSettings, showToast],
  );

  const handleSetExerciseWeight = useCallback(
    (exerciseId: string, nextKg: number, options?: { syncActiveDraft?: boolean }) => {
      const clamped = clampNuobellWeight(nextKg);
      commitSettings((prev) => ({
        ...prev,
        exerciseWeights: {
          ...prev.exerciseWeights,
          [exerciseId]: clamped,
        },
      }));
      if (options?.syncActiveDraft !== false) {
        setActiveDraft((prev) => {
          if (!prev) return prev;
          const nextExercises = { ...prev.exercises };
          let updated = false;
          for (const [slotId, exDraft] of Object.entries(nextExercises)) {
            if (exDraft.exerciseId === exerciseId) {
              nextExercises[slotId] = {
                ...exDraft,
                weightKg: clamped,
              };
              updated = true;
            }
          }
          return updated ? { ...prev, exercises: nextExercises } : prev;
        });
      }
      showToast(`Dial set to ${clamped} kg`);
    },
    [commitSettings, showToast],
  );

  const handleApplyEstimatedWeights = useCallback(() => {
    const currentWeights = settingsRef.current.exerciseWeights;
    const currentEntries = entriesRef.current;
    const additions: Record<string, number> = {};

    for (const ex of ALL_UNIQUE_EXERCISES) {
      if (ex.isBodyweight) continue;
      if ((currentWeights[ex.id] ?? 0) > 0) continue;
      const hasLogged = currentEntries.some(
        (e) => e.exerciseId === ex.id && !isPlannedEntry(e) && e.weightKg > 0,
      );
      if (hasLogged) continue;
      const est = estimateWeightForUnloggedExercise(ex, currentWeights, currentEntries);
      if (est) {
        additions[ex.id] = est.weightKg;
      }
    }

    const count = Object.keys(additions).length;
    if (count === 0) {
      showToast('All weighted exercises already have logged or saved weights');
      return;
    }

    commitSettings((prev) => ({
      ...prev,
      exerciseWeights: {
        ...prev.exerciseWeights,
        ...additions,
      },
    }));

    setActiveDraft((prev) => {
      if (!prev) return prev;
      const nextExercises = { ...prev.exercises };
      let updated = false;
      for (const [slotId, exDraft] of Object.entries(nextExercises)) {
        const addedKg = additions[exDraft.exerciseId];
        if (addedKg !== undefined && (!exDraft.weightKg || exDraft.weightKg <= 0)) {
          nextExercises[slotId] = { ...exDraft, weightKg: addedKg };
          updated = true;
        }
      }
      return updated ? { ...prev, exercises: nextExercises } : prev;
    });

    showToast(`Saved ${count} estimated starting weight${count === 1 ? '' : 's'}`);
  }, [commitSettings, showToast]);

  const handleStartWorkout = (
    sessionId: SessionId,
    options: { expressMode: boolean; skipLegs: boolean; resumePlannedDate?: string },
  ) => {
    const { expressMode, skipLegs, resumePlannedDate } = options;
    const session = SESSIONS[sessionId];
    const exerciseDrafts: Record<string, ActiveExerciseDraft> = {};

    for (const ex of session.exercises) {
      const resolved = resolveExerciseAtLevel(ex, settings.exerciseLevels);
      const isLegsSkipped = resolved.grouping === 'Legs' && (expressMode || skipLegs);
      const effectiveSets = isLegsSkipped
        ? resolved.targetSets
        : getEffectiveTargetSets(resolved, settings.mainSetCount, expressMode, skipLegs);
      const targets = computeNextSessionSetTargets(
        ex,
        entries,
        effectiveSets,
        settings.exerciseLevels,
        settings.exerciseWeights,
      );
      const plannedMatch = resumePlannedDate
        ? entries.find(
            (e) =>
              e.date === resumePlannedDate &&
              e.exerciseId === resolved.id &&
              Boolean(e.isPlanned || e.sets.every((s) => s === null)),
          )
        : undefined;

      const startWeight: number | null =
        plannedMatch && plannedMatch.weightKg > 0
          ? clampNuobellWeight(plannedMatch.weightKg)
          : targets.weightKg;

      exerciseDrafts[resolved.id] = {
        exerciseId: resolved.id,
        name: resolved.name,
        grouping: resolved.grouping,
        targetSets: effectiveSets,
        sets: targets.targetReps,
        completedSets: [false, false, false],
        weightKg:
          resolved.isBodyweight && !resolved.allowsAddedWeight ? 0 : startWeight,
        rpe: null,
        notes: plannedMatch?.notes ?? '',
        grip:
          resolved.id === 'table-inverted-rows'
            ? settings.tableRowGrip ?? 'palms-away'
            : undefined,
        skipped: isLegsSkipped,
      };
    }

    setActiveDraft({
      sessionId,
      date: resumePlannedDate ?? todayISO(),
      startedAt: Date.now(),
      expressMode,
      skipLegs,
      mainSetCount: expressMode ? 2 : settings.mainSetCount,
      resumedPlannedDate: resumePlannedDate,
      exercises: exerciseDrafts,
    });
  };

  const handleCompleteWorkout = (savedEntries: WorkoutLogEntry[], resumedPlannedDate?: string) => {
    const removedPlannedIds = resumedPlannedDate
      ? entriesRef.current
          .filter(
            (e) =>
              e.date === resumedPlannedDate && (e.isPlanned || e.sets.every((s) => s === null)),
          )
          .map((e) => e.id)
      : [];

    setEntries((prev) => {
      const filtered = resumedPlannedDate
        ? prev.filter(
            (e) =>
              !(e.date === resumedPlannedDate && (e.isPlanned || e.sets.every((s) => s === null))),
          )
        : prev;
      return [...filtered, ...savedEntries];
    });

    commitSettings((prev) => {
      const nextWeights = { ...prev.exerciseWeights };
      for (const entry of savedEntries) {
        if (entry.weightKg <= 0) continue;
        const def = getExerciseDefinition(entry.exerciseId);
        const hitCeiling = def ? checkLiveSetCeilingReached(def, entry.sets, entry.targetSets) : false;
        if (hitCeiling && (prev.exerciseWeights[entry.exerciseId] ?? 0) > entry.weightKg) {
          continue;
        }
        nextWeights[entry.exerciseId] = clampNuobellWeight(entry.weightKg);
      }
      return {
        ...prev,
        exerciseWeights: nextWeights,
      };
    });

    if (cloudUser) {
      void pushEntriesToCloud(cloudUser.uid, savedEntries, removedPlannedIds).catch((err) => {
        showToast(
          err instanceof Error ? `Cloud sync failed: ${err.message}` : 'Cloud sync failed',
        );
      });
    } else {
      markLocalDirty();
    }

    setActiveDraft(null);
    setRestTimer((prev) => ({ ...prev, active: false, isRunning: false }));
    setTab('history');
    showToast(`Saved ${savedEntries.length} exercise(s) to your log!`);
  };

  const handleImportEntries = (imported: WorkoutLogEntry[], replaceAll: boolean) => {
    const prevList = entriesRef.current;
    if (replaceAll) {
      const prevIds = prevList.map((e) => e.id);
      setEntries(imported);
      if (cloudUser) {
        void replaceAllEntriesInCloud(cloudUser.uid, imported, prevIds).catch((err) => {
          showToast(
            err instanceof Error ? `Cloud sync failed: ${err.message}` : 'Cloud sync failed',
          );
        });
      } else {
        markLocalDirty();
      }
      return;
    }

    const existingKeys = new Set(prevList.map((e) => `${e.date}|${e.session}|${e.exerciseId}`));
    const fresh = imported.filter(
      (e) => !existingKeys.has(`${e.date}|${e.session}|${e.exerciseId}`),
    );
    setEntries((prev) => [...prev, ...fresh]);
    if (cloudUser) {
      if (fresh.length > 0) {
        void pushEntriesToCloud(cloudUser.uid, fresh).catch((err) => {
          showToast(
            err instanceof Error ? `Cloud sync failed: ${err.message}` : 'Cloud sync failed',
          );
        });
      }
    } else {
      markLocalDirty();
    }
  };

  const navItems: { id: NavTab; label: string; icon: typeof Dumbbell }[] = [
    { id: 'workout', label: activeDraft ? 'Active' : 'Train', icon: Dumbbell },
    { id: 'history', label: 'History', icon: History },
    { id: 'plan', label: 'Guide', icon: BookOpen },
  ];

  return (
    <div className={`app-shell ${restTimer.active ? 'has-rest-timer' : ''}`}>
      <header className="app-header">
        <div className="app-header-inner">
          <div className="brand-group">
            <div className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 64 64" width="20" height="20" aria-hidden="true">
                <rect x="10" y="21" width="4" height="22" rx="1.6" fill="currentColor" fillOpacity={0.62} />
                <rect x="50" y="21" width="4" height="22" rx="1.6" fill="currentColor" fillOpacity={0.62} />
                <rect x="16.5" y="16" width="5.5" height="32" rx="1.8" fill="currentColor" />
                <rect x="42" y="16" width="5.5" height="32" rx="1.8" fill="currentColor" />
                <path
                  d="M22 20 L32 34 L42 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={4.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <h1 className="brand-title">Maxload</h1>
          </div>

          <nav className="desktop-nav" aria-label="Primary navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-pill ${tab === item.id ? 'is-active' : ''}`}
                  onClick={() => setTab(item.id)}
                >
                  <Icon size={15} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="header-actions">
            {activeDraft && tab !== 'workout' && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setTab('workout')}
              >
                Resume
              </button>
            )}
            <button
              type="button"
              className="cloud-pill"
              onClick={() => setShowCloudDialog(true)}
              aria-label={cloudUser ? 'Cloud sync status' : 'Sign in for cloud sync'}
            >
              {cloudUser ? (
                <>
                  <span
                    className={`status-dot ${cloudSyncState === 'error' ? 'is-error' : ''}`}
                    aria-hidden="true"
                  />
                  <span>
                    {cloudSyncState === 'syncing'
                      ? 'Syncing'
                      : cloudSyncState === 'error'
                      ? 'Sync error'
                      : 'Synced'}
                  </span>
                </>
              ) : (
                <>
                  <Cloud size={14} />
                  <span>Sign in</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {toast && (
        <div className="toast-pill" role="status" aria-live="polite">
          {toast}
        </div>
      )}

      <main className="main-content">
        {tab === 'workout' && (
          <WorkoutView
            entries={entries}
            activeDraft={activeDraft}
            settings={settings}
            elapsedSeconds={elapsedSeconds}
            healthData={healthData}
            healthConfigured={Boolean(healthClientId)}
            onOpenHealthSync={() => setShowHealthDialog(true)}
            onSyncWorkoutToHealth={handleWriteWorkoutToHealth}
            onUpdateSettings={(patch) => commitSettings(patch)}
            onSetExerciseLevel={handleSetExerciseLevel}
            onSetExerciseWeight={handleSetExerciseWeight}
            onStartWorkout={handleStartWorkout}
            onUpdateDraft={(updater) =>
              setActiveDraft((prev) => (prev ? updater(prev) : prev))
            }
            onDiscardDraft={() => {
              setActiveDraft(null);
              setRestTimer((prev) => ({ ...prev, active: false, isRunning: false }));
              showToast('Active workout cancelled');
            }}
            onCompleteWorkout={handleCompleteWorkout}
            onStartRestTimer={(seconds, label) =>
              setRestTimer({
                active: true,
                isRunning: true,
                secondsLeft: seconds,
                totalSeconds: seconds,
                label,
              })
            }
            onShowToast={showToast}
          />
        )}

        {tab === 'history' && (
          <HistoryView
            entries={entries}
            settings={settings}
            healthData={healthData}
            healthConnected={tokenValid}
            healthConfigured={Boolean(healthClientId)}
            cloudSignedIn={Boolean(cloudUser)}
            onOpenHealthSync={() => setShowHealthDialog(true)}
            onOpenCloudSync={() => setShowCloudDialog(true)}
            onSetExerciseLevel={handleSetExerciseLevel}
            onSetExerciseWeight={handleSetExerciseWeight}
            onPushSessionToHealth={async (date, sessionName, items) => {
              const startMs = Date.parse(`${date}T12:00:00`);
              const safeStart = Number.isFinite(startMs) ? startMs : Date.now() - 30 * 60_000;
              await handleWriteWorkoutToHealth({
                sessionName,
                startedAt: safeStart,
                endedAt: safeStart + 35 * 60_000,
                entries: items,
              });
            }}
            onUpdateEntry={(updated) => {
              setEntries((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
              if (cloudUser) {
                void upsertEntryToCloud(cloudUser.uid, updated).catch((err) => {
                  showToast(
                    err instanceof Error ? `Cloud sync failed: ${err.message}` : 'Cloud sync failed',
                  );
                });
              } else {
                markLocalDirty();
              }
            }}
            onDeleteEntry={(id) => {
              setEntries((prev) => prev.filter((e) => e.id !== id));
              if (cloudUser) {
                void deleteEntryFromCloud(cloudUser.uid, id).catch((err) => {
                  showToast(
                    err instanceof Error ? `Cloud sync failed: ${err.message}` : 'Cloud sync failed',
                  );
                });
              }
            }}
            onImportEntries={handleImportEntries}
            onResetToSeed={() => {
              const prevIds = entriesRef.current.map((e) => e.id);
              setEntries(INITIAL_LOG_ENTRIES);
              if (cloudUser) {
                void replaceAllEntriesInCloud(cloudUser.uid, [], prevIds).catch((err) => {
                  showToast(
                    err instanceof Error ? `Cloud sync failed: ${err.message}` : 'Cloud sync failed',
                  );
                });
              }
            }}
            onUpdateSettings={(patch) => commitSettings(patch)}
            onShowToast={showToast}
          />
        )}

        {tab === 'plan' && (
          <PlanView
            entries={entries}
            settings={settings}
            healthData={healthData}
            healthConnected={tokenValid}
            cloudUserEmail={cloudUser?.email ?? null}
            cloudSyncState={cloudSyncState}
            onOpenHealthSync={() => setShowHealthDialog(true)}
            onOpenCloudSync={() => setShowCloudDialog(true)}
            onSetExerciseWeight={handleSetExerciseWeight}
            onApplyEstimatedWeights={handleApplyEstimatedWeights}
            onUpdateSettings={(patch) => commitSettings(patch)}
          />
        )}
      </main>

      {restTimer.active && (
        <RestTimerBar
          secondsLeft={restTimer.secondsLeft}
          totalSeconds={restTimer.totalSeconds}
          isRunning={restTimer.isRunning}
          label={restTimer.label}
          onTogglePause={() =>
            setRestTimer((prev) => ({ ...prev, isRunning: !prev.isRunning }))
          }
          onAdjust={(delta) =>
            setRestTimer((prev) => {
              const next = Math.max(0, prev.secondsLeft + delta);
              return {
                ...prev,
                secondsLeft: next,
                totalSeconds: Math.max(prev.totalSeconds, next),
                active: next > 0,
              };
            })
          }
          onSkip={() =>
            setRestTimer((prev) => ({ ...prev, active: false, isRunning: false }))
          }
        />
      )}

      <nav className="mobile-nav" aria-label="Mobile navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={`mobile-nav-btn ${tab === item.id ? 'is-active' : ''}`}
              onClick={() => setTab(item.id)}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <HealthSyncDialog
        open={showHealthDialog}
        onClose={() => setShowHealthDialog(false)}
        status={healthStatus}
        healthData={healthData}
        isSyncing={isSyncingHealth}
        lastWriteStatus={lastHealthWrite}
        onConnectAndSync={handleConnectAndSync}
        onSyncNow={handleSyncNow}
        onDisconnect={handleDisconnectHealth}
        onSetHealthData={setHealthData}
        onShowToast={showToast}
      />

      <CloudSyncDialog
        open={showCloudDialog}
        onClose={() => setShowCloudDialog(false)}
        user={cloudUser ? { email: cloudUser.email, displayName: cloudUser.displayName } : null}
        syncState={cloudSyncState}
        syncError={cloudSyncError}
        entriesCount={entries.length}
        isSigningIn={isSigningInCloud}
        onSignIn={handleCloudSignIn}
        onSignOut={handleCloudSignOut}
      />
    </div>
  );
}

export default App;
