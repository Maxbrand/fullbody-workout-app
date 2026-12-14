import { useMemo, useState } from 'react';
import {
  Activity,
  ChevronDown,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  FileSpreadsheet,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { ALL_UNIQUE_EXERCISES, SPREADSHEET_URL } from '../data/sheetData';
import { AppSettings, HealthSnapshot, WorkoutLogEntry } from '../types';
import { formatHealthSyncAge, isHealthSnapshotFresh } from '../utils/healthSync';
import {
  computeKPIs,
  computeProgressionForExercise,
  formatDecimal,
  formatWeight,
  getEffectiveTargetSets,
  getEntryTotalLoad,
  isPlannedEntry,
} from '../utils/progression';
import { entriesToCSV, entriesToTSV, parseSheetText } from '../utils/sheetsSync';
import {
  computeRecentMuscleVolume,
  getVolumeTier,
  MUSCLE_METADATA,
  MuscleId,
  tierToIntensity,
} from '../utils/muscleMap';
import { ModalDialog } from './ModalDialog';
import { MuscleMapSvg } from './MuscleMapSvg';

interface HistoryViewProps {
  entries: WorkoutLogEntry[];
  settings: AppSettings;
  healthData: HealthSnapshot | null;
  healthConnected: boolean;
  healthConfigured?: boolean;
  cloudSignedIn?: boolean;
  onOpenHealthSync: () => void;
  onOpenCloudSync?: () => void;
  onSetExerciseLevel?: (exerciseId: string, level: number) => void;
  onSetExerciseWeight?: (exerciseId: string, weightKg: number) => void;
  onPushSessionToHealth?: (
    date: string,
    sessionName: string,
    items: WorkoutLogEntry[],
  ) => Promise<void>;
  onUpdateEntry: (updated: WorkoutLogEntry) => void;
  onDeleteEntry: (entryId: string) => void;
  onImportEntries: (imported: WorkoutLogEntry[], replaceAll: boolean) => void;
  onResetToSeed: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onShowToast: (msg: string) => void;
}

export function HistoryView({
  entries,
  settings,
  healthData,
  healthConnected,
  healthConfigured = false,
  cloudSignedIn = false,
  onOpenHealthSync,
  onOpenCloudSync,
  onSetExerciseLevel,
  onSetExerciseWeight,
  onPushSessionToHealth,
  onUpdateEntry,
  onDeleteEntry,
  onImportEntries,
  onResetToSeed,
  onUpdateSettings,
  onShowToast,
}: HistoryViewProps) {
  const [showSyncDialog, setShowSyncDialog] = useState(false);
  const [editingEntry, setEditingEntry] = useState<WorkoutLogEntry | null>(null);
  const [deletingEntry, setDeletingEntry] = useState<WorkoutLogEntry | null>(null);
  const [pasteInput, setPasteInput] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleId | null>(null);

  const kpis = useMemo(() => computeKPIs(entries), [entries]);
  const weeklyMuscles = useMemo(() => computeRecentMuscleVolume(entries, 7), [entries]);
  const muscleIntensities = useMemo(() => {
    const out: Partial<Record<MuscleId, number>> = {};
    for (const m of MUSCLE_METADATA) {
      out[m.id] = tierToIntensity(getVolumeTier(weeklyMuscles.setsByMuscle[m.id]));
    }
    return out;
  }, [weeklyMuscles]);
  const activeMuscleId = useMemo<MuscleId>(() => {
    if (selectedMuscle) return selectedMuscle;
    let best: MuscleId = 'chest';
    let bestVal = -1;
    for (const m of MUSCLE_METADATA) {
      const val = weeklyMuscles.setsByMuscle[m.id];
      if (val > bestVal) {
        bestVal = val;
        best = m.id;
      }
    }
    return best;
  }, [selectedMuscle, weeklyMuscles]);
  const progressions = useMemo(
    () =>
      ALL_UNIQUE_EXERCISES.map((ex) =>
        computeProgressionForExercise(
          ex,
          entries,
          settings.exerciseLevels,
          settings.exerciseWeights,
          getEffectiveTargetSets(ex, settings.mainSetCount),
        ),
      ),
    [entries, settings.mainSetCount, settings.exerciseLevels, settings.exerciseWeights],
  );
  const readyOrClose = useMemo(
    () =>
      progressions.filter(
        (p) => p.state === 'level_up' || p.state === 'close' || p.state === 'deload',
      ),
    [progressions],
  );

  const groupedSessions = useMemo(() => {
    const groups = new Map<
      string,
      { date: string; session: 'Session A' | 'Session B'; items: WorkoutLogEntry[] }
    >();
    const sorted = [...entries].sort((a, b) => b.date.localeCompare(a.date));
    for (const entry of sorted) {
      const key = `${entry.date}__${entry.session}`;
      const existing = groups.get(key) ?? {
        date: entry.date,
        session: entry.session,
        items: [],
      };
      existing.items.push(entry);
      groups.set(key, existing);
    }
    return Array.from(groups.values());
  }, [entries]);

  const handleCopyTSV = async (includeHeader: boolean) => {
    const tsv = entriesToTSV(entries, settings.decimalFormat, includeHeader);
    try {
      await navigator.clipboard.writeText(tsv);
      onShowToast(
        includeHeader
          ? 'Copied full log with headers (TSV)!'
          : 'Copied log rows (TSV) for Google Sheets!',
      );
    } catch {
      onShowToast('Clipboard blocked — use Download CSV instead.');
    }
  };

  const handleDownloadCSV = () => {
    const csv = entriesToCSV(entries, settings.decimalFormat);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'workout-log-export.csv';
    a.click();
    URL.revokeObjectURL(url);
    onShowToast('Downloaded workout-log-export.csv');
  };

  const handleParsePaste = (replaceAll: boolean) => {
    const { entries: parsed, skippedRows } = parseSheetText(pasteInput);
    if (parsed.length === 0) {
      onShowToast('No valid YYYY-MM-DD rows found in pasted data.');
      return;
    }
    onImportEntries(parsed, replaceAll);
    setPasteInput('');
    setShowSyncDialog(false);
    onShowToast(
      `Imported ${parsed.length} row(s)${skippedRows ? ` (${skippedRows} skipped)` : ''}.`,
    );
  };

  const syncAge = formatHealthSyncAge(healthData);
  const healthIsFresh = isHealthSnapshotFresh(healthData, 2);

  return (
    <div className="stack-gap">
      {/* Compact Stats + Sync Controls */}
      <section className="card stack-gap-sm">
        <div className="section-header" style={{ alignItems: 'center' }}>
          <h2 className="section-title">Progress &amp; Log</h2>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onOpenHealthSync}
            >
              {healthConnected ? <span className="status-dot" aria-hidden="true" /> : <Activity size={14} />}
              <span>Google Health</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowSyncDialog(true)}
            >
              <FileSpreadsheet size={14} />
              <span>Sheets Sync</span>
            </button>
          </div>
        </div>

        <div className="compact-stat-strip">
          <div>
            <span className="kpi-label">Workouts</span>
            <strong className="kpi-value-sm tabular-nums">{kpis.workoutsLogged}</strong>
          </div>
          <div>
            <span className="kpi-label">Sets</span>
            <strong className="kpi-value-sm tabular-nums">{kpis.setsCompleted}</strong>
          </div>
          <div>
            <span className="kpi-label">Volume</span>
            <strong className="kpi-value-sm tabular-nums">
              {kpis.totalVolumeKg.toLocaleString('de-DE')} kg
            </strong>
          </div>
        </div>
      </section>

      {/* Weekly 7-Day Muscle Volume Heat Map */}
      <section className="card stack-gap-sm">
        <div className="section-header" style={{ alignItems: 'center' }}>
          <div>
            <h3 className="section-title" style={{ fontSize: 16 }}>
              Muscles Trained
            </h3>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {weeklyMuscles.sessionsCount > 0
                ? `Last 7 days · ${weeklyMuscles.sessionsCount} session${
                    weeklyMuscles.sessionsCount === 1 ? '' : 's'
                  }`
                : 'Complete a session to track 7-day volume'}
            </span>
          </div>

          <div className="muscle-legend" aria-label="Weekly set intensity legend">
            <span>
              <i className="muscle-legend-dot is-t0" />0
            </span>
            <span>
              <i className="muscle-legend-dot is-t1" />1–2
            </span>
            <span>
              <i className="muscle-legend-dot is-t2" />3–5
            </span>
            <span>
              <i className="muscle-legend-dot is-t3" />6+ sets
            </span>
          </div>
        </div>

        <div className="muscle-map-layout">
          <div className="muscle-map-panel">
            <MuscleMapSvg
              intensities={muscleIntensities}
              activeMuscle={activeMuscleId}
              onSelectMuscle={setSelectedMuscle}
            />
          </div>

          <div className="stack-gap-sm" style={{ minWidth: 0 }}>
            <div className="muscle-chip-grid">
              {MUSCLE_METADATA.map((m) => {
                const setsVal = weeklyMuscles.setsByMuscle[m.id];
                const tier = getVolumeTier(setsVal);
                const isSelected = m.id === activeMuscleId;
                return (
                  <button
                    key={m.id}
                    type="button"
                    className={`muscle-chip ${isSelected ? 'is-selected' : ''} ${
                      tier === 0 ? 'is-zero' : ''
                    }`}
                    onClick={() => setSelectedMuscle(m.id)}
                  >
                    <span className="muscle-chip-left">
                      <span
                        className={`muscle-chip-dot is-t${tier}`}
                        aria-hidden="true"
                      />
                      <span className="muscle-chip-name">{m.shortLabel}</span>
                    </span>
                    <span className="muscle-chip-sets tabular-nums">
                      {setsVal > 0 ? formatDecimal(setsVal, settings.decimalFormat) : '0'}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="muscle-detail-bar">
              {(() => {
                const activeMeta = MUSCLE_METADATA.find((m) => m.id === activeMuscleId);
                const hits = weeklyMuscles.sourcesByMuscle[activeMuscleId] ?? [];
                if (hits.length === 0) {
                  return (
                    <span>
                      <strong>{activeMeta?.label}:</strong> No sets logged in the last 7 days.
                    </span>
                  );
                }
                return (
                  <span>
                    <strong>{activeMeta?.label}:</strong>{' '}
                    {hits
                      .map(
                        (h) =>
                          `${h.exercise} (${formatDecimal(h.sets, settings.decimalFormat)} ${
                            h.role
                          })`,
                      )
                      .join(' · ')}
                  </span>
                );
              })()}
            </div>
          </div>
        </div>
      </section>

      {/* Health & Runs (shows honest sync age & cached state) */}
      {healthData && (
        <section className="card stack-gap-sm">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <div>
              <h3 className="section-title" style={{ fontSize: 16 }}>
                Health &amp; Runs
              </h3>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {syncAge}
                {!healthIsFresh ? ' · Hidden from home (>2 days old)' : ''}
              </span>
            </div>
            {healthConnected ? (
              <span className="badge badge-a">Connected</span>
            ) : healthData.source === 'sample' ? (
              <span className="badge badge-amber">Sample</span>
            ) : healthData.source === 'takeout-csv' ? (
              <span className="badge badge-b">Takeout CSV</span>
            ) : (
              <span className="badge badge-amber">Cached</span>
            )}
          </div>

          <div className="health-metrics-grid">
            <div>
              <span className="kpi-label">Steps</span>
              <strong className="tabular-nums" style={{ fontSize: 15 }}>
                {healthData.stepsToday !== null
                  ? healthData.stepsToday.toLocaleString('de-DE')
                  : '—'}
              </strong>
            </div>
            <div>
              <span className="kpi-label">7d Avg</span>
              <strong className="tabular-nums" style={{ fontSize: 15 }}>
                {healthData.steps7dAvg !== null
                  ? healthData.steps7dAvg.toLocaleString('de-DE')
                  : '—'}
              </strong>
            </div>
            <div>
              <span className="kpi-label">Weight</span>
              <strong className="tabular-nums" style={{ fontSize: 15 }}>
                {healthData.weightKg !== null
                  ? `${formatDecimal(healthData.weightKg, settings.decimalFormat)} kg`
                  : '—'}
              </strong>
            </div>
          </div>

          {healthData.recentActivities.length > 0 && (
            <div className="clean-list">
              {healthData.recentActivities.slice(0, 4).map((act) => (
                <div key={act.id} className="clean-list-row is-static">
                  <div className="clean-list-left">
                    <span className="clean-list-title">{act.name}</span>
                    <span className="clean-list-sub tabular-nums">{act.date}</span>
                  </div>
                  <span className="clean-list-meta tabular-nums">
                    {[
                      act.distanceKm ? `${formatDecimal(act.distanceKm, settings.decimalFormat)} km` : null,
                      act.durationMin ? `${act.durationMin}m` : null,
                      act.avgHr ? `${act.avgHr} bpm` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Weight & Level Jumps */}
      <section className="card stack-gap-sm">
        <h3 className="section-title" style={{ fontSize: 16 }}>
          Next Up — Weight &amp; Level Jumps
        </h3>

        {readyOrClose.length === 0 ? (
          <p className="section-desc" style={{ margin: 0 }}>
            Add reps cleanly toward your ceiling on each exercise.
          </p>
        ) : (
          <div className="clean-list">
            {readyOrClose.map((item) => {
              const canLevelUp = Boolean(
                item.state === 'level_up' &&
                  item.isBodyweight &&
                  item.currentLevel &&
                  item.maxLevel &&
                  item.currentLevel < item.maxLevel &&
                  onSetExerciseLevel,
              );
              const canDialWeight = Boolean(
                (item.state === 'level_up' || item.state === 'deload') &&
                  (!item.isBodyweight || item.allowsAddedWeight) &&
                  item.recommendedWeightKg !== null &&
                  onSetExerciseWeight,
              );
              return (
                <div key={item.exerciseId} className="clean-list-row is-static">
                  <div className="clean-list-left" style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span className="clean-list-title">{item.exerciseName}</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span
                          className={`badge ${
                            item.state === 'level_up' ? 'badge-a' : 'badge-amber'
                          }`}
                        >
                          {item.headline}
                        </span>
                        {canLevelUp && (
                          <button
                            type="button"
                            className="chip-btn is-active"
                            onClick={() =>
                              onSetExerciseLevel!(item.exerciseId, (item.currentLevel ?? 1) + 1)
                            }
                          >
                            Level Up
                          </button>
                        )}
                        {canDialWeight && item.recommendedWeightKg !== null && (
                          <button
                            type="button"
                            className="chip-btn is-active"
                            onClick={() =>
                              onSetExerciseWeight!(item.exerciseId, item.recommendedWeightKg!)
                            }
                          >
                            Set {formatWeight(item.recommendedWeightKg, settings.decimalFormat)} kg
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="progress-bar-track" style={{ marginTop: 6 }} aria-hidden="true">
                      <div
                        className={`progress-bar-fill ${
                          item.state === 'level_up' ? 'is-level-up' : 'is-close'
                        }`}
                        style={{ width: `${Math.round(item.progressRatio * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <details className="cue-details">
          <summary>
            <ChevronDown size={14} />
            <span>Show all {progressions.length} exercises</span>
          </summary>
          <div className="clean-list" style={{ marginTop: 10 }}>
            {progressions.map((item) => (
              <div key={item.exerciseId} className="clean-list-row is-static">
                <span className="clean-list-title">{item.exerciseName}</span>
                <span className="clean-list-meta tabular-nums">{item.headline}</span>
              </div>
            ))}
          </div>
        </details>
      </section>

      {/* Clean Mobile-Friendly Session Cards */}
      {groupedSessions.length === 0 ? (
        <section className="card stack-gap-sm">
          <p className="section-desc" style={{ margin: 0 }}>
            No workouts logged yet — finish a session on the Train tab to see your log and progression here.
          </p>
          {!cloudSignedIn && onOpenCloudSync && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', paddingTop: 6, borderTop: '1px solid var(--border)' }}>
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                Logged workouts on another device? Sign in with Google to sync them here.
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onOpenCloudSync}
              >
                Sign in to sync
              </button>
            </div>
          )}
        </section>
      ) : (
        groupedSessions.map((group) => {
          const isPlannedGroup = group.items.every(isPlannedEntry);
          const totalVol = group.items.reduce(
            (sum, item) => sum + (isPlannedEntry(item) ? 0 : getEntryTotalLoad(item)),
            0,
          );

          return (
            <section key={`${group.date}-${group.session}`} className="card stack-gap-sm">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <strong className="tabular-nums" style={{ fontSize: 15 }}>
                    {group.date}
                  </strong>
                  <span
                    className={`badge ${group.session === 'Session A' ? 'badge-a' : 'badge-b'}`}
                  >
                    {group.session}
                  </span>
                  {isPlannedGroup && <span className="badge badge-amber">Planned</span>}
                </div>

                {!isPlannedGroup && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {healthConfigured && onPushSessionToHealth && (
                      <button
                        type="button"
                        className="chip-btn"
                        onClick={() =>
                          void onPushSessionToHealth(group.date, group.session, group.items)
                        }
                      >
                        <Activity size={11} />
                        <span>Sync to Health</span>
                      </button>
                    )}
                    <span className="quiet-meta tabular-nums">
                      {Math.round(totalVol).toLocaleString('de-DE')} kg
                    </span>
                  </div>
                )}
              </div>

              <div className="clean-list">
                {group.items.map((item) => {
                  const planned = isPlannedEntry(item);
                  const setsStr = planned
                    ? 'Planned'
                    : item.sets
                        .slice(0, item.targetSets)
                        .map((v) => (v === null ? '—' : String(v)))
                        .join('/');
                  const gripNote =
                    item.grip === 'palms-toward'
                      ? 'Palms toward you'
                      : item.grip === 'palms-away'
                      ? 'Palms away'
                      : null;
                  const subParts = [gripNote, item.notes].filter(Boolean);

                  return (
                    <div key={item.id} className="clean-list-row is-static">
                      <div className="clean-list-left">
                        <span className="clean-list-title">{item.exercise}</span>
                        {subParts.length > 0 && (
                          <span className="clean-list-sub">{subParts.join(' · ')}</span>
                        )}
                      </div>
                      <div className="clean-list-right">
                        <span className="clean-list-meta tabular-nums">
                          {setsStr} ·{' '}
                          {item.weightKg > 0
                            ? `${formatWeight(item.weightKg, settings.decimalFormat)} kg`
                            : 'BW'}
                        </span>
                        <button
                          type="button"
                          className="subtle-icon-btn"
                          aria-label={`Edit ${item.exercise}`}
                          onClick={() => setEditingEntry({ ...item })}
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          type="button"
                          className="subtle-icon-btn"
                          aria-label={`Delete ${item.exercise}`}
                          onClick={() => setDeletingEntry(item)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })
      )}

      {/* Google Sheets Sync Dialog */}
      <ModalDialog
        open={showSyncDialog}
        onClose={() => setShowSyncDialog(false)}
        title="Google Sheets Sync"
        subtitle="Copy rows into your Workout Log tab or paste updates back."
        maxWidth="lg"
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <a
            href={SPREADSHEET_URL}
            target="_blank"
            rel="noreferrer"
            className="btn btn-secondary btn-sm"
          >
            <ExternalLink size={14} />
            <span>Open Google Sheet</span>
          </a>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>
              Decimals:
            </span>
            <button
              type="button"
              className={`chip-btn ${settings.decimalFormat === 'comma' ? 'is-active' : ''}`}
              onClick={() => onUpdateSettings({ decimalFormat: 'comma' })}
            >
              14,0
            </button>
            <button
              type="button"
              className={`chip-btn ${settings.decimalFormat === 'dot' ? 'is-active' : ''}`}
              onClick={() => onUpdateSettings({ decimalFormat: 'dot' })}
            >
              14.0
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => handleCopyTSV(false)}
          >
            <Copy size={14} />
            <span>Copy Rows (TSV)</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => handleCopyTSV(true)}
          >
            <Copy size={14} />
            <span>Copy With Headers</span>
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleDownloadCSV}>
            <Download size={14} />
            <span>Download CSV</span>
          </button>
        </div>

        <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label htmlFor="sheet-import-paste" style={{ fontSize: 13, fontWeight: 700 }}>
            Import Rows from Google Sheets (Paste TSV/CSV)
          </label>
          <textarea
            id="sheet-import-paste"
            className="textarea-code"
            placeholder="Paste copied rows starting with YYYY-MM-DD..."
            value={pasteInput}
            onChange={(e) => setPasteInput(e.target.value)}
          />
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={!pasteInput.trim()}
                onClick={() => handleParsePaste(false)}
              >
                <Upload size={14} />
                <span>Append</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={!pasteInput.trim()}
                onClick={() => handleParsePaste(true)}
              >
                <span>Replace All</span>
              </button>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                onResetToSeed();
                setShowSyncDialog(false);
                onShowToast('Cleared local workout log.');
              }}
            >
              <RotateCcw size={14} />
              <span>Clear Local Log</span>
            </button>
          </div>
        </div>
      </ModalDialog>

      {/* Edit Log Entry Dialog */}
      <ModalDialog
        open={Boolean(editingEntry)}
        onClose={() => setEditingEntry(null)}
        title={editingEntry ? `Edit ${editingEntry.exercise}` : 'Edit Entry'}
        subtitle={editingEntry ? `${editingEntry.date} · ${editingEntry.session}` : undefined}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setEditingEntry(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                if (!editingEntry) return;
                const allNull = editingEntry.sets.every((v) => v === null);
                onUpdateEntry({ ...editingEntry, isPlanned: allNull });
                setEditingEntry(null);
                onShowToast('Entry updated');
              }}
            >
              Save
            </button>
          </>
        }
      >
        {editingEntry && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {[0, 1, 2].map((idx) => (
                <label key={idx} style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, fontWeight: 700 }}>
                  Set {idx + 1}
                  <input
                    type="number"
                    min={0}
                    className="notes-input tabular-nums"
                    value={editingEntry.sets[idx] ?? ''}
                    onChange={(e) => {
                      const val = e.target.value === '' ? null : Number(e.target.value);
                      const nextSets = [...editingEntry.sets] as [
                        number | null,
                        number | null,
                        number | null,
                      ];
                      nextSets[idx] = val;
                      setEditingEntry({ ...editingEntry, sets: nextSets });
                    }}
                  />
                </label>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, fontWeight: 700 }}>
                Weight (kg)
                <input
                  type="number"
                  min={0}
                  step={2}
                  className="notes-input tabular-nums"
                  value={editingEntry.weightKg}
                  onChange={(e) =>
                    setEditingEntry({ ...editingEntry, weightKg: Number(e.target.value) || 0 })
                  }
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, fontWeight: 700 }}>
                RPE
                <input
                  type="number"
                  min={1}
                  max={10}
                  step={0.5}
                  className="notes-input tabular-nums"
                  value={editingEntry.rpe ?? ''}
                  onChange={(e) =>
                    setEditingEntry({
                      ...editingEntry,
                      rpe: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                />
              </label>
            </div>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, fontWeight: 700 }}>
              Notes
              <input
                type="text"
                className="notes-input"
                value={editingEntry.notes}
                onChange={(e) => setEditingEntry({ ...editingEntry, notes: e.target.value })}
              />
            </label>
          </div>
        )}
      </ModalDialog>

      {/* Delete Confirmation Dialog */}
      <ModalDialog
        open={Boolean(deletingEntry)}
        onClose={() => setDeletingEntry(null)}
        title="Delete Entry?"
        maxWidth="sm"
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setDeletingEntry(null)}
            >
              Keep
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                if (deletingEntry) {
                  onDeleteEntry(deletingEntry.id);
                  setDeletingEntry(null);
                  onShowToast('Entry deleted');
                }
              }}
            >
              Delete
            </button>
          </>
        }
      >
        <p style={{ margin: 0, fontSize: 14, color: 'var(--text-muted)' }}>
          Remove <strong>{deletingEntry?.exercise}</strong> from {deletingEntry?.date}?
        </p>
      </ModalDialog>
    </div>
  );
}
