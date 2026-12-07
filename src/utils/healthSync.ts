import { HealthActivity, HealthSnapshot, WorkoutLogEntry } from '../types';

const STORAGE_CLIENT_ID_KEY = 'fb_workout_gh_client_id_v1';
const HEALTH_API_BASE = 'https://health.googleapis.com/v4/users/me/dataTypes';
const OAUTH_SCOPES = [
  'https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly',
  'https://www.googleapis.com/auth/googlehealth.activity_and_fitness.writeonly',
  'https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly',
];

interface GisTokenResponse {
  access_token?: string;
  expires_in?: number | string;
  error?: string;
  error_description?: string;
}

interface GisTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

interface GoogleIdentityGlobal {
  accounts?: {
    oauth2?: {
      initTokenClient: (config: {
        client_id: string;
        scope: string;
        include_granted_scopes?: boolean;
        callback: (response: GisTokenResponse) => void;
        error_callback?: (error: { type?: string; message?: string }) => void;
      }) => GisTokenClient;
    };
  };
}

export function loadSavedGoogleClientId(): string {
  try {
    return localStorage.getItem(STORAGE_CLIENT_ID_KEY) || '';
  } catch {
    return '';
  }
}

export function saveGoogleClientId(clientId: string): void {
  try {
    const clean = clientId.trim();
    if (clean) {
      localStorage.setItem(STORAGE_CLIENT_ID_KEY, clean);
    } else {
      localStorage.removeItem(STORAGE_CLIENT_ID_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

let gisLoadPromise: Promise<void> | null = null;

export function preloadGisScript(): void {
  void loadGisScript().catch(() => {});
}

export function loadGisScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject(new Error('Browser only'));
  const g = (window as unknown as { google?: GoogleIdentityGlobal }).google;
  if (g?.accounts?.oauth2?.initTokenClient) {
    return Promise.resolve();
  }
  if (gisLoadPromise) return gisLoadPromise;

  gisLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector('script[data-gis-client="true"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In script.')), {
        once: true,
      });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset.gisClient = 'true';
    script.onload = () => resolve();
    script.onerror = () => {
      gisLoadPromise = null;
      reject(new Error('Could not load Google Identity Services (check network/adblocker).'));
    };
    document.head.appendChild(script);
  });

  return gisLoadPromise;
}

export async function requestGoogleHealthToken(clientId: string): Promise<{
  accessToken: string;
  expiresAt: number;
}> {
  const cleanId = clientId.trim();
  if (!cleanId) {
    throw new Error('Enter your Google Cloud OAuth Client ID first.');
  }

  // Invoke synchronously before any await when GIS is already loaded so Safari/mobile
  // preserves the user-gesture token for the OAuth popup.
  if (!(window as unknown as { google?: GoogleIdentityGlobal }).google?.accounts?.oauth2?.initTokenClient) {
    await loadGisScript();
  }

  const oauth2 = (window as unknown as { google?: GoogleIdentityGlobal }).google?.accounts?.oauth2;
  if (!oauth2?.initTokenClient) {
    throw new Error('Google OAuth client failed to initialize.');
  }

  return new Promise((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: cleanId,
      scope: OAUTH_SCOPES.join(' '),
      include_granted_scopes: false,
      callback: (response) => {
        if (response.error || !response.access_token) {
          reject(
            new Error(response.error_description || response.error || 'Authorization failed.'),
          );
          return;
        }
        const expiresInSec = Number(response.expires_in) || 3600;
        resolve({
          accessToken: response.access_token,
          expiresAt: Date.now() + expiresInSec * 1000,
        });
      },
      error_callback: (err) => {
        reject(new Error(err.message || err.type || 'Google sign-in popup closed or blocked.'));
      },
    });

    client.requestAccessToken({ prompt: 'consent' });
  });
}

async function healthFetch(
  accessToken: string,
  endpoint: string,
  init?: RequestInit,
): Promise<Record<string, unknown>> {
  const res = await fetch(`${HEALTH_API_BASE}/${endpoint}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  const text = await res.text();
  let json: Record<string, unknown> = {};
  try {
    json = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    json = {};
  }

  if (!res.ok) {
    const errObj = json.error as { message?: string } | undefined;
    throw new Error(errObj?.message || `HTTP ${res.status} from ${endpoint}`);
  }
  return json;
}

function toLocalDateKey(isoOrDate: string): string {
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return isoOrDate.slice(0, 10);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function asNumber(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim() !== '') {
    const n = Number(val);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function parseIsoDurationMin(raw: unknown): number | null {
  if (typeof raw !== 'string') return null;
  const match = raw.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?$/i);
  if (match) {
    const h = Number(match[1] || 0);
    const m = Number(match[2] || 0);
    const s = Number(match[3] || 0);
    return Math.round(h * 60 + m + s / 60);
  }
  const secMatch = raw.match(/^(\d+(?:\.\d+)?)s$/i);
  if (secMatch) {
    return Math.round(Number(secMatch[1]) / 60);
  }
  return null;
}

function extractIntervalMinutes(interval: Record<string, unknown> | undefined): number | null {
  if (!interval) return null;
  const start = typeof interval.startTime === 'string' ? Date.parse(interval.startTime) : NaN;
  const end = typeof interval.endTime === 'string' ? Date.parse(interval.endTime) : NaN;
  if (Number.isFinite(start) && Number.isFinite(end) && end > start) {
    return Math.round((end - start) / 60_000);
  }
  return null;
}

function toLocalCivilTimestamp(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${y}-${m}-${day}T${hh}:${mm}:${ss}`;
}

function formatExerciseEnumName(rawType: string): string {
  return rawType
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(' ');
}

export async function fetchGoogleHealthSnapshotBrowser(accessToken: string): Promise<{
  snapshot: HealthSnapshot;
  warnings: string[];
}> {
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 86_400_000);
  const fourteenDaysAgo = new Date(now.getTime() - 14 * 86_400_000);
  const fourteenDaysCivil = toLocalCivilTimestamp(fourteenDaysAgo);
  const todayKey = toLocalDateKey(now.toISOString());
  const warnings: string[] = [];

  const [stepsRes, weightRes, exerciseRes] = await Promise.allSettled([
    healthFetch(accessToken, 'steps/dataPoints:rollUp', {
      method: 'POST',
      body: JSON.stringify({
        range: {
          startTime: sevenDaysAgo.toISOString(),
          endTime: now.toISOString(),
        },
        windowSize: '86400s',
      }),
    }),
    healthFetch(accessToken, 'weight/dataPoints?pageSize=14'),
    healthFetch(
      accessToken,
      `exercise/dataPoints:reconcile?pageSize=25&filter=${encodeURIComponent(
        `exercise.interval.civil_start_time >= "${fourteenDaysCivil}"`,
      )}`,
    ).catch(() => healthFetch(accessToken, 'exercise/dataPoints?pageSize=25')),
  ]);

  let stepsToday: number | null = null;
  let steps7dAvg: number | null = null;
  if (stepsRes.status === 'fulfilled') {
    const pts = (stepsRes.value.rollupDataPoints as Array<Record<string, unknown>> | undefined) ?? [];
    const counts: { date: string; count: number }[] = [];
    for (const pt of pts) {
      const interval = pt.interval as Record<string, unknown> | undefined;
      const stepsObj = pt.steps as Record<string, unknown> | undefined;
      const count = asNumber(stepsObj?.count);
      const startTime = typeof interval?.startTime === 'string' ? interval.startTime : '';
      if (count !== null && startTime) {
        counts.push({ date: toLocalDateKey(startTime), count });
      }
    }
    const todayMatch = counts.find((c) => c.date === todayKey);
    stepsToday = todayMatch ? todayMatch.count : counts.at(-1)?.count ?? null;
    if (counts.length > 0) {
      steps7dAvg = Math.round(counts.reduce((s, c) => s + c.count, 0) / counts.length);
    }
  } else {
    warnings.push(`Steps: ${stepsRes.reason instanceof Error ? stepsRes.reason.message : 'unavailable'}`);
  }

  let weightKg: number | null = null;
  if (weightRes.status === 'fulfilled') {
    const pts = (weightRes.value.dataPoints as Array<Record<string, unknown>> | undefined) ?? [];
    const latest = pts.at(-1);
    if (latest) {
      const wObj = (latest.weight as Record<string, unknown>) ?? latest;
      const kg = asNumber(wObj.kilograms) ?? asNumber(wObj.weightKilograms);
      const grams = asNumber(wObj.grams);
      weightKg =
        kg !== null
          ? Math.round(kg * 10) / 10
          : grams !== null
          ? Math.round((grams / 1000) * 10) / 10
          : null;
    }
  } else {
    warnings.push(`Weight: ${weightRes.reason instanceof Error ? weightRes.reason.message : 'unavailable'}`);
  }

  const recentActivities: HealthActivity[] = [];
  if (exerciseRes.status === 'fulfilled') {
    const pts = (exerciseRes.value.dataPoints as Array<Record<string, unknown>> | undefined) ?? [];
    for (let i = 0; i < pts.length; i++) {
      const pt = pts[i];
      const exObj = (pt.exercise as Record<string, unknown>) ?? pt;
      const interval = exObj.interval as Record<string, unknown> | undefined;
      const startIso = typeof interval?.startTime === 'string' ? interval.startTime : '';
      const durationMin =
        parseIsoDurationMin(exObj.activeDuration) ?? extractIntervalMinutes(interval) ?? 0;
      const metrics = (exObj.metricsSummary as Record<string, unknown>) ?? exObj;
      const distMm = asNumber(metrics.distanceMillimeters) ?? asNumber(exObj.distanceMillimeters);
      const distMeters = asNumber(metrics.distanceMeters) ?? asNumber(exObj.distanceMeters);
      const distKm =
        distMm !== null
          ? Math.round((distMm / 1_000_000) * 10) / 10
          : distMeters !== null
          ? Math.round((distMeters / 1000) * 10) / 10
          : undefined;
      const avgHr =
        asNumber(metrics.averageHeartRateBeatsPerMinute) ??
        asNumber(metrics.averageHeartRateBpm) ??
        asNumber(metrics.averageHeartRate);
      const calories = asNumber(metrics.caloriesKcal) ?? asNumber(metrics.calories);
      const rawType = String(exObj.exerciseType || exObj.type || 'Workout');
      const displayName = String(
        exObj.displayName || exObj.title || formatExerciseEnumName(rawType) || 'Workout',
      );

      if (!startIso) continue;
      recentActivities.push({
        id: String(pt.name || `gh-ex-${i}-${startIso}`),
        date: toLocalDateKey(startIso),
        name: displayName,
        type: rawType,
        durationMin,
        distanceKm: distKm,
        avgHr: avgHr !== null ? Math.round(avgHr) : undefined,
        calories: calories !== null ? Math.round(calories) : undefined,
      });
    }
    recentActivities.sort((a, b) => b.date.localeCompare(a.date));
  } else {
    warnings.push(`Exercises: ${exerciseRes.reason instanceof Error ? exerciseRes.reason.message : 'unavailable'}`);
  }

  return {
    snapshot: {
      source: 'google-health',
      syncedAt: now.toISOString(),
      stepsToday,
      steps7dAvg,
      weightKg,
      recentActivities: recentActivities.slice(0, 8),
    },
    warnings,
  };
}

function parseCSVLine(line: string): string[] {
  const out: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      out.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  out.push(current.trim());
  return out;
}

function parseNum(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(',', '.');
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

export function parseGoogleTakeoutCSV(csvText: string): HealthSnapshot {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    throw new Error('CSV appears empty.');
  }

  const headers = parseCSVLine(lines[0]).map((h) => h.toLowerCase());
  const dateIdx = headers.findIndex((h) => h.includes('date'));
  const stepsIdx = headers.findIndex((h) => h.includes('step'));
  const weightIdx = headers.findIndex((h) => h.includes('weight'));
  const distIdx = headers.findIndex((h) => h.includes('distance'));
  const runIdx = headers.findIndex((h) => h.includes('running'));

  if (dateIdx === -1) {
    throw new Error('Expected a Date column from Google Takeout Daily activity metrics.csv.');
  }

  const stepCounts: number[] = [];
  let stepsToday: number | null = null;
  let weightKg: number | null = null;
  const recentActivities: HealthSnapshot['recentActivities'] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i]);
    const date = cols[dateIdx]?.slice(0, 10);
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;

    const steps = stepsIdx !== -1 ? parseNum(cols[stepsIdx]) : null;
    if (steps !== null) {
      stepCounts.push(Math.round(steps));
      stepsToday = Math.round(steps);
    }

    const w = weightIdx !== -1 ? parseNum(cols[weightIdx]) : null;
    if (w !== null && w > 0) weightKg = Math.round(w * 10) / 10;

    const runMs = runIdx !== -1 ? parseNum(cols[runIdx]) : null;
    const distM = distIdx !== -1 ? parseNum(cols[distIdx]) : null;
    if (runMs !== null && runMs >= 300_000) {
      recentActivities.push({
        id: `takeout-${date}`,
        date,
        name: 'Run',
        type: 'RUNNING',
        durationMin: Math.round(runMs / 60_000),
        distanceKm: distM !== null ? Math.round((distM / 1000) * 10) / 10 : undefined,
      });
    }
  }

  const last7 = stepCounts.slice(-7);
  const steps7dAvg =
    last7.length > 0 ? Math.round(last7.reduce((s, n) => s + n, 0) / last7.length) : null;

  return {
    source: 'takeout-csv',
    syncedAt: new Date().toISOString(),
    stepsToday,
    steps7dAvg,
    weightKg,
    recentActivities: recentActivities.reverse().slice(0, 5),
  };
}

export function createSampleHealthSnapshot(): HealthSnapshot {
  const now = new Date();
  const yesterday = new Date(now.getTime() - 86_400_000);
  const fourDaysAgo = new Date(now.getTime() - 4 * 86_400_000);
  const fmt = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(
      2,
      '0',
    )}`;

  return {
    source: 'sample',
    syncedAt: now.toISOString(),
    stepsToday: 8420,
    steps7dAvg: 9150,
    weightKg: 78.4,
    recentActivities: [
      {
        id: 'sample-run-1',
        date: fmt(yesterday),
        name: 'Easy Morning Run',
        type: 'RUNNING',
        durationMin: 33,
        distanceKm: 6.4,
        avgHr: 148,
      },
      {
        id: 'sample-run-2',
        date: fmt(fourDaysAgo),
        name: 'Tempo Run',
        type: 'RUNNING',
        durationMin: 28,
        distanceKm: 5.8,
        avgHr: 162,
      },
    ],
  };
}

export function getHealthAgeDays(snapshot: HealthSnapshot | null): number | null {
  if (!snapshot?.syncedAt) return null;
  const syncedKey = toLocalDateKey(snapshot.syncedAt);
  const now = new Date();
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate(),
  ).padStart(2, '0')}`;
  const tSynced = Date.parse(`${syncedKey}T00:00:00Z`);
  const tToday = Date.parse(`${todayKey}T00:00:00Z`);
  if (!Number.isFinite(tSynced) || !Number.isFinite(tToday)) return null;
  return Math.max(0, Math.round((tToday - tSynced) / 86_400_000));
}

export function formatHealthSyncAge(snapshot: HealthSnapshot | null): string {
  const days = getHealthAgeDays(snapshot);
  if (days === null) return 'Not synced';
  if (days === 0) return 'Synced today';
  if (days === 1) return 'Synced yesterday';
  return `Synced ${days} days ago`;
}

export function isHealthSnapshotFresh(snapshot: HealthSnapshot | null, maxAgeDays = 2): boolean {
  const days = getHealthAgeDays(snapshot);
  return days !== null && days <= maxAgeDays;
}

export function hasLongRunToday(snapshot: HealthSnapshot | null): {
  durationMin: number;
  distanceKm?: number;
  name: string;
} | null {
  if (!isHealthSnapshotFresh(snapshot, 2) || !snapshot?.recentActivities.length) return null;
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate(),
  ).padStart(2, '0')}`;
  const runToday = snapshot.recentActivities.find(
    (act) => act.date === today && act.durationMin >= 30 && /run|cardio|jog|treadmill/i.test(`${act.type} ${act.name}`),
  );
  if (!runToday) return null;
  return {
    durationMin: runToday.durationMin,
    distanceKm: runToday.distanceKm,
    name: runToday.name,
  };
}

export function getRecentRunHint(snapshot: HealthSnapshot | null): string | null {
  if (!isHealthSnapshotFresh(snapshot, 2) || !snapshot || snapshot.recentActivities.length === 0) {
    return null;
  }
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate(),
  ).padStart(2, '0')}`;
  const y = new Date(now.getTime() - 86_400_000);
  const yesterday = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(
    y.getDate(),
  ).padStart(2, '0')}`;

  const latest = snapshot.recentActivities[0];
  if (latest.date !== today && latest.date !== yesterday) return null;

  const when = latest.date === today ? 'today' : 'yesterday';
  const dist = latest.distanceKm ? `${latest.distanceKm} km ` : `${latest.durationMin}m `;
  return `${latest.name}: ${dist}${when}`.trim();
}

export function getHealthTrainingSuggestion(snapshot: HealthSnapshot | null): string | null {
  if (!isHealthSnapshotFresh(snapshot, 2) || !snapshot) return null;
  const syncAgeLabel = formatHealthSyncAge(snapshot);
  const hint = getRecentRunHint(snapshot);
  if (hint) {
    const longRun = hasLongRunToday(snapshot);
    return longRun
      ? `${hint} · Suggest skipping legs today (${syncAgeLabel.toLowerCase()})`
      : `${hint} (${syncAgeLabel.toLowerCase()})`;
  }
  if (snapshot.stepsToday !== null && snapshot.stepsToday > 0) {
    return `${snapshot.stepsToday.toLocaleString('de-DE')} steps · ${syncAgeLabel}`;
  }
  return null;
}

export async function writeWorkoutToGoogleHealth(
  accessToken: string,
  params: {
    sessionName: string;
    startedAt: number;
    endedAt: number;
    entries: WorkoutLogEntry[];
    expressMode?: boolean;
  },
): Promise<{ summary: string }> {
  const startMs = params.startedAt;
  const endMs = Math.max(params.endedAt, startMs + 60_000);
  const durationSec = Math.max(60, Math.round((endMs - startMs) / 1000));
  const durationMin = Math.max(1, Math.round(durationSec / 60));
  const utcOffsetSec = (ms: number) => `${-new Date(ms).getTimezoneOffset() * 60}s`;

  const exerciseLines = params.entries.map((entry) => {
    const reps = entry.sets.filter((v): v is number => v !== null).join('/');
    const loadLabel = entry.weightKg > 0 ? `${entry.weightKg} kg` : 'BW';
    return `${entry.exercise}: ${reps} @ ${loadLabel}`;
  });

  const totalVolume = params.entries.reduce((sum, entry) => {
    const reps = entry.sets.reduce<number>((s, v) => s + (v ?? 0), 0);
    return sum + reps * entry.weightKg;
  }, 0);

  const sessionTitle = params.expressMode
    ? `Maxload ${params.sessionName} (Express)`
    : `Maxload ${params.sessionName}`;
  const summarySuffix = totalVolume > 0 ? ` | Volume: ${Math.round(totalVolume).toLocaleString('en-US')} kg` : '';
  const notes = `${sessionTitle} — ${exerciseLines.join('; ')}${summarySuffix}`.slice(0, 950);

  const interval = {
    startTime: new Date(startMs).toISOString(),
    startUtcOffset: utcOffsetSec(startMs),
    endTime: new Date(endMs).toISOString(),
    endUtcOffset: utcOffsetSec(endMs),
  };

  const primaryBody = {
    dataSource: {
      recordingMethod: 'MANUAL',
    },
    exercise: {
      interval,
      exerciseType: 'STRENGTH_TRAINING',
      activeDuration: `${durationSec}s`,
      notes,
    },
  };

  let res: Record<string, unknown>;
  try {
    res = await healthFetch(accessToken, 'exercise/dataPoints', {
      method: 'POST',
      body: JSON.stringify(primaryBody),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (!msg.includes('HTTP 400')) {
      throw err;
    }
    const fallbackBody = {
      dataSource: {
        recordingMethod: 'MANUAL',
      },
      exercise: {
        interval,
        exerciseType: 'STRENGTH_TRAINING',
        notes,
      },
    };
    res = await healthFetch(accessToken, 'exercise/dataPoints', {
      method: 'POST',
      body: JSON.stringify(fallbackBody),
    });
  }

  const opErr = res.error as { message?: string } | undefined;
  if (opErr) {
    throw new Error(opErr.message || 'Google Health operation failed');
  }

  return { summary: `Strength Training (${durationMin}m)` };
}
