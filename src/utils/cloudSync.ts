import {
  getRedirectResult,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { DEFAULT_SETTINGS } from '../data/sheetData';
import { AppSettings, GroupingType, TableRowGrip, WorkoutLogEntry } from '../types';
import { auth, db, googleProvider } from './firebase';

const MERGED_UIDS_KEY = 'fb_workout_cloud_merged_uids_v1';
const LOCAL_DIRTY_KEY = 'fb_workout_local_dirty_v1';

export type CloudSyncState = 'idle' | 'syncing' | 'synced' | 'error';

const VALID_GROUPINGS = new Set<GroupingType>(['Superset 1', 'Superset 2', 'Finisher', 'Legs']);

function getMergedUids(): string[] {
  try {
    const raw = localStorage.getItem(MERGED_UIDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

function recordMergedUid(uid: string): void {
  try {
    const current = getMergedUids();
    if (!current.includes(uid)) {
      localStorage.setItem(MERGED_UIDS_KEY, JSON.stringify([...current, uid]));
    }
  } catch {
    // ignore storage quota errors
  }
}

export function markLocalDirty(): void {
  try {
    localStorage.setItem(LOCAL_DIRTY_KEY, '1');
  } catch {
    // ignore
  }
}

export function clearLocalDirty(): void {
  try {
    localStorage.removeItem(LOCAL_DIRTY_KEY);
  } catch {
    // ignore
  }
}

export function isLocalDirty(): boolean {
  try {
    return localStorage.getItem(LOCAL_DIRTY_KEY) === '1';
  } catch {
    return false;
  }
}

export async function signInWithGoogle(): Promise<User | null> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return null;
    }
    throw err;
  }
}

export async function resolveRedirectSignIn(): Promise<User | null> {
  try {
    const result = await getRedirectResult(auth);
    return result?.user ?? null;
  } catch {
    return null;
  }
}

export async function signOutFromCloud(): Promise<void> {
  await signOut(auth);
}

function sanitizeNumberMap(input: Record<string, number> | undefined): Record<string, number> {
  const out: Record<string, number> = {};
  if (!input || typeof input !== 'object') return out;
  for (const [k, v] of Object.entries(input)) {
    if (typeof v === 'number' && Number.isFinite(v)) {
      out[k] = v;
    }
  }
  return out;
}

export function serializeEntryForCloud(entry: WorkoutLogEntry): Record<string, unknown> {
  const targetSets = Math.min(5, Math.max(1, Math.round(entry.targetSets || 2)));
  const sanitizeRep = (v: number | null | undefined): number | null => {
    if (v === null || v === undefined || !Number.isFinite(v)) return null;
    return Math.min(500, Math.max(0, Math.round(v)));
  };
  const sets: [number | null, number | null, number | null] = [
    sanitizeRep(entry.sets?.[0]),
    sanitizeRep(entry.sets?.[1]),
    sanitizeRep(entry.sets?.[2]),
  ];
  const weightKg = Number.isFinite(entry.weightKg)
    ? Math.min(500, Math.max(0, Number(entry.weightKg)))
    : 0;
  const rpe =
    entry.rpe === null || entry.rpe === undefined || !Number.isFinite(entry.rpe)
      ? null
      : Math.min(10, Math.max(1, Number(entry.rpe)));

  const docData: Record<string, unknown> = {
    id: entry.id,
    date: entry.date.slice(0, 10),
    session: entry.session === 'Session B' ? 'Session B' : 'Session A',
    grouping: VALID_GROUPINGS.has(entry.grouping) ? entry.grouping : 'Superset 1',
    exerciseId: (entry.exerciseId || 'exercise').slice(0, 80),
    exercise: (entry.exercise || 'Exercise').slice(0, 120),
    targetSets,
    sets,
    weightKg,
    rpe,
    notes: (entry.notes ?? '').slice(0, 1000),
    updatedAt: Date.now(),
  };

  if (typeof entry.level === 'number' && Number.isFinite(entry.level)) {
    docData.level = Math.min(10, Math.max(1, Math.round(entry.level)));
  }
  if (entry.grip === 'palms-away' || entry.grip === 'palms-toward') {
    docData.grip = entry.grip;
  }
  if (typeof entry.isPlanned === 'boolean') {
    docData.isPlanned = entry.isPlanned;
  }

  return docData;
}

export function deserializeEntryFromCloud(
  raw: Record<string, unknown>,
  docId: string,
): WorkoutLogEntry {
  const rawSets = Array.isArray(raw.sets) ? raw.sets : [null, null, null];
  const parseRep = (v: unknown): number | null =>
    typeof v === 'number' && Number.isFinite(v) ? v : null;

  const entry: WorkoutLogEntry = {
    id: typeof raw.id === 'string' && raw.id ? raw.id : docId,
    date: typeof raw.date === 'string' ? raw.date : '',
    session: raw.session === 'Session B' ? 'Session B' : 'Session A',
    grouping:
      typeof raw.grouping === 'string' && VALID_GROUPINGS.has(raw.grouping as GroupingType)
        ? (raw.grouping as GroupingType)
        : 'Superset 1',
    exerciseId: typeof raw.exerciseId === 'string' ? raw.exerciseId : '',
    exercise: typeof raw.exercise === 'string' ? raw.exercise : '',
    targetSets: typeof raw.targetSets === 'number' ? raw.targetSets : 2,
    sets: [parseRep(rawSets[0]), parseRep(rawSets[1]), parseRep(rawSets[2])],
    weightKg: typeof raw.weightKg === 'number' && Number.isFinite(raw.weightKg) ? raw.weightKg : 0,
    rpe: typeof raw.rpe === 'number' && Number.isFinite(raw.rpe) ? raw.rpe : null,
    notes: typeof raw.notes === 'string' ? raw.notes : '',
  };

  if (typeof raw.level === 'number' && Number.isFinite(raw.level)) {
    entry.level = raw.level;
  }
  if (raw.grip === 'palms-away' || raw.grip === 'palms-toward') {
    entry.grip = raw.grip;
  }
  if (typeof raw.isPlanned === 'boolean') {
    entry.isPlanned = raw.isPlanned;
  }

  return entry;
}

export function serializeSettingsForCloud(settings: AppSettings): Record<string, unknown> {
  const docData: Record<string, unknown> = {
    theme:
      settings.theme === 'light' || settings.theme === 'dark' || settings.theme === 'system'
        ? settings.theme
        : DEFAULT_SETTINGS.theme,
    soundEnabled: Boolean(settings.soundEnabled),
    defaultRestSeconds: Math.min(
      600,
      Math.max(10, Math.round(settings.defaultRestSeconds || DEFAULT_SETTINGS.defaultRestSeconds)),
    ),
    wakeLockEnabled: Boolean(settings.wakeLockEnabled),
    decimalFormat: settings.decimalFormat === 'dot' ? 'dot' : 'comma',
    scheduleMode: settings.scheduleMode === '2x' ? '2x' : '3x',
    mainSetCount: settings.mainSetCount === 3 ? 3 : 2,
    exerciseLevels: sanitizeNumberMap(settings.exerciseLevels),
    exerciseWeights: sanitizeNumberMap(settings.exerciseWeights),
    updatedAt: Date.now(),
  };

  if (typeof settings.beginnerStartedAt === 'string' && settings.beginnerStartedAt.length === 10) {
    docData.beginnerStartedAt = settings.beginnerStartedAt;
  }
  if (typeof settings.tableSafetyAcknowledged === 'boolean') {
    docData.tableSafetyAcknowledged = settings.tableSafetyAcknowledged;
  }
  if (settings.tableRowGrip === 'palms-away' || settings.tableRowGrip === 'palms-toward') {
    docData.tableRowGrip = settings.tableRowGrip;
  }

  return docData;
}

export function deserializeSettingsFromCloud(
  raw: Record<string, unknown>,
  fallback: AppSettings,
): AppSettings {
  const next: AppSettings = {
    ...DEFAULT_SETTINGS,
    ...fallback,
    theme:
      raw.theme === 'light' || raw.theme === 'dark' || raw.theme === 'system'
        ? raw.theme
        : fallback.theme,
    soundEnabled:
      typeof raw.soundEnabled === 'boolean' ? raw.soundEnabled : fallback.soundEnabled,
    defaultRestSeconds:
      typeof raw.defaultRestSeconds === 'number'
        ? raw.defaultRestSeconds
        : fallback.defaultRestSeconds,
    wakeLockEnabled:
      typeof raw.wakeLockEnabled === 'boolean' ? raw.wakeLockEnabled : fallback.wakeLockEnabled,
    decimalFormat:
      raw.decimalFormat === 'dot' || raw.decimalFormat === 'comma'
        ? raw.decimalFormat
        : fallback.decimalFormat,
    scheduleMode: '3x',
    mainSetCount: raw.mainSetCount === 3 ? 3 : raw.mainSetCount === 2 ? 2 : fallback.mainSetCount,
    exerciseLevels:
      raw.exerciseLevels && typeof raw.exerciseLevels === 'object'
        ? sanitizeNumberMap(raw.exerciseLevels as Record<string, number>)
        : fallback.exerciseLevels,
    exerciseWeights:
      raw.exerciseWeights && typeof raw.exerciseWeights === 'object'
        ? sanitizeNumberMap(raw.exerciseWeights as Record<string, number>)
        : fallback.exerciseWeights,
  };

  if (typeof raw.beginnerStartedAt === 'string' && raw.beginnerStartedAt.length === 10) {
    next.beginnerStartedAt = raw.beginnerStartedAt;
  }
  if (typeof raw.tableSafetyAcknowledged === 'boolean') {
    next.tableSafetyAcknowledged = raw.tableSafetyAcknowledged;
  }
  if (raw.tableRowGrip === 'palms-away' || raw.tableRowGrip === 'palms-toward') {
    next.tableRowGrip = raw.tableRowGrip as TableRowGrip;
  }

  return next;
}

type BatchOp =
  | { type: 'set'; path: [string, string, string, string]; data: Record<string, unknown> }
  | { type: 'delete'; path: [string, string, string, string] };

async function commitBatchedOps(ops: BatchOp[]): Promise<void> {
  const CHUNK_SIZE = 450;
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const batch = writeBatch(db);
    const slice = ops.slice(i, i + CHUNK_SIZE);
    for (const op of slice) {
      const ref = doc(db, ...op.path);
      if (op.type === 'set') {
        batch.set(ref, op.data);
      } else {
        batch.delete(ref);
      }
    }
    await batch.commit();
  }
}

export async function pushEntriesToCloud(
  uid: string,
  entriesToWrite: WorkoutLogEntry[],
  idsToDelete: string[] = [],
): Promise<void> {
  const ops: BatchOp[] = [];
  for (const entry of entriesToWrite) {
    if (!entry.id || entry.id.startsWith('seed-')) continue;
    ops.push({
      type: 'set',
      path: ['users', uid, 'entries', entry.id],
      data: serializeEntryForCloud(entry),
    });
  }
  for (const id of idsToDelete) {
    if (!id) continue;
    ops.push({
      type: 'delete',
      path: ['users', uid, 'entries', id],
    });
  }
  if (ops.length > 0) {
    await commitBatchedOps(ops);
  }
}

export async function upsertEntryToCloud(uid: string, entry: WorkoutLogEntry): Promise<void> {
  await pushEntriesToCloud(uid, [entry]);
}

export async function deleteEntryFromCloud(uid: string, entryId: string): Promise<void> {
  await pushEntriesToCloud(uid, [], [entryId]);
}

export async function replaceAllEntriesInCloud(
  uid: string,
  nextEntries: WorkoutLogEntry[],
  previousIds: string[],
): Promise<void> {
  const nextIds = new Set(nextEntries.map((e) => e.id));
  const idsToDelete = previousIds.filter((id) => !nextIds.has(id));
  await pushEntriesToCloud(uid, nextEntries, idsToDelete);
}

export async function saveSettingsToCloud(uid: string, settings: AppSettings): Promise<void> {
  await setDoc(doc(db, 'users', uid, 'meta', 'settings'), serializeSettingsForCloud(settings));
}

export interface CloudSyncCallbacks {
  onEntriesSnapshot: (entries: WorkoutLogEntry[]) => void;
  onSettingsSnapshot: (settings: AppSettings) => void;
  onSyncStateChange: (state: CloudSyncState, errorMsg?: string) => void;
  onMergedLocalEntries: (count: number) => void;
}

export function connectUserCloudSync(
  uid: string,
  getLocalEntries: () => WorkoutLogEntry[],
  getLocalSettings: () => AppSettings,
  callbacks: CloudSyncCallbacks,
): () => void {
  let active = true;
  let unsubEntries: (() => void) | null = null;
  let unsubSettings: (() => void) | null = null;

  const start = async () => {
    callbacks.onSyncStateChange('syncing');
    try {
      const entriesCol = collection(db, 'users', uid, 'entries');
      const settingsDocRef = doc(db, 'users', uid, 'meta', 'settings');

      const [cloudEntriesSnap, cloudSettingsSnap] = await Promise.all([
        getDocs(entriesCol),
        getDoc(settingsDocRef),
      ]);

      if (!active) return;

      const needsMerge = !getMergedUids().includes(uid) || isLocalDirty();
      if (needsMerge) {
        const cloudIds = new Set(cloudEntriesSnap.docs.map((d) => d.id));
        const localEntries = getLocalEntries().filter(
          (e) => e.id && !e.id.startsWith('seed-') && !cloudIds.has(e.id),
        );

        if (localEntries.length > 0) {
          await pushEntriesToCloud(uid, localEntries);
          if (!active) return;
          callbacks.onMergedLocalEntries(localEntries.length);
        }

        const localSettings = getLocalSettings();
        if (!cloudSettingsSnap.exists()) {
          await saveSettingsToCloud(uid, localSettings);
        } else {
          const cloudSettings = deserializeSettingsFromCloud(
            cloudSettingsSnap.data() as Record<string, unknown>,
            localSettings,
          );
          let settingsChanged = false;
          const mergedLevels: Record<string, number> = { ...cloudSettings.exerciseLevels };
          for (const [k, lvl] of Object.entries(localSettings.exerciseLevels)) {
            if ((mergedLevels[k] ?? 0) < lvl) {
              mergedLevels[k] = lvl;
              settingsChanged = true;
            }
          }
          const mergedWeights: Record<string, number> = { ...cloudSettings.exerciseWeights };
          for (const [k, wt] of Object.entries(localSettings.exerciseWeights)) {
            if (mergedWeights[k] === undefined && wt > 0) {
              mergedWeights[k] = wt;
              settingsChanged = true;
            }
          }
          if (settingsChanged) {
            await saveSettingsToCloud(uid, {
              ...cloudSettings,
              exerciseLevels: mergedLevels,
              exerciseWeights: mergedWeights,
            });
          }
        }

        if (!active) return;
        recordMergedUid(uid);
        clearLocalDirty();
      }

      unsubEntries = onSnapshot(
        entriesCol,
        (snap) => {
          if (!active) return;
          const nextEntries = snap.docs
            .map((d) => deserializeEntryFromCloud(d.data() as Record<string, unknown>, d.id))
            .filter((e) => !e.id.startsWith('seed-'))
            .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
          callbacks.onEntriesSnapshot(nextEntries);
          callbacks.onSyncStateChange('synced');
        },
        (err) => {
          if (!active) return;
          callbacks.onSyncStateChange('error', err.message || 'Cloud sync listener failed');
        },
      );

      unsubSettings = onSnapshot(
        settingsDocRef,
        (snap) => {
          if (!active || !snap.exists()) return;
          const merged = deserializeSettingsFromCloud(
            snap.data() as Record<string, unknown>,
            getLocalSettings(),
          );
          callbacks.onSettingsSnapshot(merged);
        },
        (err) => {
          if (!active) return;
          callbacks.onSyncStateChange('error', err.message || 'Settings sync failed');
        },
      );
    } catch (err: unknown) {
      if (!active) return;
      const msg = err instanceof Error ? err.message : 'Cloud sync failed';
      callbacks.onSyncStateChange('error', msg);
    }
  };

  void start();

  return () => {
    active = false;
    unsubEntries?.();
    unsubSettings?.();
  };
}
