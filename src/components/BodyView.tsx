import { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, CheckCircle2, Image as ImageIcon, Trash2 } from 'lucide-react';
import { USER_PROFILE } from '../data/sheetData';
import { AppSettings, BodyCheckIn, DecimalFormat } from '../types';
import { getCheckInPhotoBlob, saveCheckInPhoto } from '../utils/photoStore';
import { daysBetweenISO, formatDecimal, todayISO } from '../utils/progression';
import { ModalDialog } from './ModalDialog';

interface BodyViewProps {
  checkIns: BodyCheckIn[];
  settings: AppSettings;
  onAddCheckIn: (entry: BodyCheckIn) => void;
  onDeleteCheckIn: (id: string) => void;
  onShowToast: (msg: string) => void;
}

function parseLocaleFloat(raw: string): number | null {
  const cleaned = raw.trim().replace(',', '.');
  if (!cleaned) return null;
  const val = Number(cleaned);
  return Number.isFinite(val) && val > 0 ? Math.round(val * 10) / 10 : null;
}

function evaluateFourWeekTrend(
  sortedAsc: BodyCheckIn[],
  decimalFormat: DecimalFormat,
): {
  headline: string;
  detail: string;
  tone: 'good' | 'warn' | 'neutral';
} {
  if (sortedAsc.length < 2) {
    return {
      headline: 'Log weekly morning check-ins',
      detail: 'Add at least 2 weekly check-ins (same morning light, flexed arm, navel waist) to unlock trend coaching.',
      tone: 'neutral',
    };
  }

  const latest = sortedAsc[sortedAsc.length - 1];
  const targetAnchorTime = Date.parse(`${latest.date}T00:00:00Z`) - 28 * 86_400_000;
  let baseline = sortedAsc[0];
  let bestDist = Infinity;

  for (let i = 0; i < sortedAsc.length - 1; i++) {
    const t = Date.parse(`${sortedAsc[i].date}T00:00:00Z`);
    const dist = Math.abs(t - targetAnchorTime);
    if (dist < bestDist) {
      bestDist = dist;
      baseline = sortedAsc[i];
    }
  }

  const spanDays = daysBetweenISO(baseline.date, latest.date);
  const wDelta =
    latest.weightKg !== null && baseline.weightKg !== null
      ? Math.round((latest.weightKg - baseline.weightKg) * 10) / 10
      : null;
  const waistDelta =
    latest.waistCm !== null && baseline.waistCm !== null
      ? Math.round((latest.waistCm - baseline.waistCm) * 10) / 10
      : null;

  const fmtSigned = (v: number | null, unit: string) =>
    v === null ? '—' : `${v > 0 ? '+' : ''}${formatDecimal(v, decimalFormat, 1)} ${unit}`;

  const summary = `Over ${spanDays}d: Weight ${fmtSigned(wDelta, 'kg')} · Waist ${fmtSigned(waistDelta, 'cm')}`;

  if (wDelta !== null && waistDelta !== null) {
    if (Math.abs(wDelta) <= 1.0 && waistDelta <= -0.5) {
      return {
        headline: 'Perfect, keep going.',
        detail: `${summary} — body recomposition is working (muscle up, waist trimming).`,
        tone: 'good',
      };
    }
    if (wDelta >= 0.5 && waistDelta >= 0.5) {
      return {
        headline: 'Eat a little less.',
        detail: `${summary} — slight surplus is adding waist size.`,
        tone: 'warn',
      };
    }
  }

  if (spanDays >= 21 && waistDelta !== null && Math.abs(waistDelta) < 0.5) {
    return {
      headline: 'Trim snacks a bit; keep running.',
      detail: `${summary} — waist has stayed flat across ~4 weeks.`,
      tone: 'neutral',
    };
  }

  return {
    headline: 'Steady trend — stay consistent',
    detail: summary,
    tone: 'neutral',
  };
}

function TrendSparkChart({
  title,
  unit,
  points,
  color,
  decimalFormat,
}: {
  title: string;
  unit: string;
  points: { date: string; value: number }[];
  color: string;
  decimalFormat: DecimalFormat;
}) {
  if (points.length === 0) {
    return (
      <div className="trend-chart-card">
        <div className="trend-chart-head">
          <span className="kpi-label">{title}</span>
          <span className="quiet-meta">—</span>
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-subtle)', padding: '12px 0' }}>
          No measurements yet
        </div>
      </div>
    );
  }

  const latest = points[points.length - 1];
  const first = points[0];
  const delta = Math.round((latest.value - first.value) * 10) / 10;

  if (points.length === 1) {
    return (
      <div className="trend-chart-card">
        <div className="trend-chart-head">
          <span className="kpi-label">{title}</span>
          <strong className="tabular-nums" style={{ fontSize: 15 }}>
            {formatDecimal(latest.value, decimalFormat, 1)} {unit}
          </strong>
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-subtle)', paddingTop: 6 }}>
          Baseline logged ({latest.date}). Log one more week to draw trend.
        </div>
      </div>
    );
  }

  const values = points.map((p) => p.value);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const pad = Math.max(0.5, (rawMax - rawMin) * 0.25);
  const minV = rawMin - pad;
  const maxV = rawMax + pad;
  const range = maxV - minV || 1;

  const coords = points.map((p, i) => {
    const x = 10 + (i / (points.length - 1)) * 220;
    const y = 52 - ((p.value - minV) / range) * 40;
    return { x, y, ...p };
  });

  const pathD = coords.map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');

  return (
    <div className="trend-chart-card">
      <div className="trend-chart-head">
        <div>
          <span className="kpi-label">{title}</span>
          <div style={{ fontSize: 16, fontWeight: 700 }} className="tabular-nums">
            {formatDecimal(latest.value, decimalFormat, 1)} {unit}
          </div>
        </div>
        <span
          className={`badge tabular-nums ${
            title.includes('Waist')
              ? delta < 0
                ? 'badge-a'
                : delta > 0
                ? 'badge-amber'
                : 'badge-neutral'
              : title.includes('Arm') && delta > 0
              ? 'badge-a'
              : 'badge-neutral'
          }`}
        >
          {delta > 0 ? '+' : ''}
          {formatDecimal(delta, decimalFormat, 1)} {unit}
        </span>
      </div>

      <svg viewBox="0 0 240 62" className="trend-chart-svg" role="img" aria-label={`${title} trend chart`}>
        <path d={pathD} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        {coords.map((c) => (
          <circle key={c.date} cx={c.x} cy={c.y} r="3.2" fill="var(--surface)" stroke={color} strokeWidth="2" />
        ))}
      </svg>
      <div className="trend-chart-dates tabular-nums">
        <span>{first.date}</span>
        <span>{latest.date}</span>
      </div>
    </div>
  );
}

export function BodyView({
  checkIns,
  settings,
  onAddCheckIn,
  onDeleteCheckIn,
  onShowToast,
}: BodyViewProps) {
  const [date, setDate] = useState(todayISO);
  const [weightInput, setWeightInput] = useState('');
  const [waistInput, setWaistInput] = useState('');
  const [armInput, setArmInput] = useState('');
  const [notes, setNotes] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoThumbs, setPhotoThumbs] = useState<Record<string, string>>({});
  const [viewingPhotoId, setViewingPhotoId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const sortedDesc = useMemo(
    () => [...checkIns].sort((a, b) => b.date.localeCompare(a.date)),
    [checkIns],
  );
  const sortedAsc = useMemo(
    () => [...sortedDesc].reverse(),
    [sortedDesc],
  );

  const latest = sortedDesc[0] ?? null;
  const daysSinceCheckIn = latest ? daysBetweenISO(latest.date, todayISO()) : null;
  const checkInDue = daysSinceCheckIn === null || daysSinceCheckIn >= 7;

  const coaching = useMemo(
    () => evaluateFourWeekTrend(sortedAsc, settings.decimalFormat),
    [sortedAsc, settings.decimalFormat],
  );

  useEffect(() => {
    let cancelled = false;
    const urlsToRevoke: string[] = [];

    async function loadThumbs() {
      const next: Record<string, string> = {};
      for (const item of sortedDesc) {
        if (!item.hasPhoto) continue;
        const blob = await getCheckInPhotoBlob(item.id);
        if (blob && !cancelled) {
          const url = URL.createObjectURL(blob);
          urlsToRevoke.push(url);
          next[item.id] = url;
        }
      }
      if (!cancelled) {
        setPhotoThumbs(next);
      }
    }

    void loadThumbs();
    return () => {
      cancelled = true;
      urlsToRevoke.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [sortedDesc]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const weightKg = parseLocaleFloat(weightInput);
    const waistCm = parseLocaleFloat(waistInput);
    const armCm = parseLocaleFloat(armInput);

    if (weightKg === null && waistCm === null && armCm === null && !photoFile) {
      onShowToast('Enter at least one measurement or pick a photo.');
      return;
    }

    const id = `chk-${date}-${Date.now()}`;
    let hasPhoto = false;
    if (photoFile) {
      try {
        await saveCheckInPhoto(id, photoFile);
        hasPhoto = true;
      } catch {
        onShowToast('Could not save photo to IndexedDB.');
      }
    }

    onAddCheckIn({
      id,
      date,
      weightKg,
      waistCm,
      armCm,
      hasPhoto,
      notes: notes.trim() || undefined,
    });

    setWeightInput('');
    setWaistInput('');
    setArmInput('');
    setNotes('');
    setPhotoFile(null);
    onShowToast('Saved weekly body check-in');
  };

  const weightPoints = sortedAsc
    .filter((c): c is BodyCheckIn & { weightKg: number } => c.weightKg !== null)
    .map((c) => ({ date: c.date, value: c.weightKg }));
  const waistPoints = sortedAsc
    .filter((c): c is BodyCheckIn & { waistCm: number } => c.waistCm !== null)
    .map((c) => ({ date: c.date, value: c.waistCm }));
  const armPoints = sortedAsc
    .filter((c): c is BodyCheckIn & { armCm: number } => c.armCm !== null)
    .map((c) => ({ date: c.date, value: c.armCm }));

  const viewingEntry = sortedDesc.find((c) => c.id === viewingPhotoId) ?? null;

  return (
    <div className="stack-gap">
      {/* Daily Protein & Check-in Reminder Card */}
      <section className="card stack-gap-sm">
        <div className="section-header" style={{ alignItems: 'center' }}>
          <div>
            <h2 className="section-title">Body Check-in</h2>
            <p className="section-desc">
              {USER_PROFILE.heightCm} cm · Starting {USER_PROFILE.startingWeightKg} kg · Metric (kg, cm)
            </p>
          </div>
          <span className="badge badge-a">Protein {USER_PROFILE.proteinTargetRange}/day</span>
        </div>

        <div className="protein-reminder-bar">
          <div>
            <strong style={{ fontSize: 13 }}>Daily protein target: {USER_PROFILE.proteinTargetRange}</strong>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
              {checkInDue
                ? daysSinceCheckIn === null
                  ? 'Weekly reminder: log your first morning baseline check-in.'
                  : `Weekly reminder: ${daysSinceCheckIn} days since your last check-in.`
                : `Checked in ${daysSinceCheckIn === 0 ? 'today' : `${daysSinceCheckIn}d ago`} · next in ${Math.max(1, 7 - (daysSinceCheckIn ?? 0))}d`}
            </div>
          </div>
          {checkInDue ? (
            <span className="badge badge-amber">Due</span>
          ) : (
            <CheckCircle2 size={16} style={{ color: 'var(--session-a)', flexShrink: 0 }} />
          )}
        </div>
      </section>

      {/* Morning Measurement Form */}
      <section className="card stack-gap-sm">
        <h3 className="section-title" style={{ fontSize: 16 }}>
          Morning Check-in
        </h3>

        <form onSubmit={(e) => void handleSave(e)} className="stack-gap-sm">
          <div className="body-form-grid">
            <label className="body-field">
              <span>Date</span>
              <input
                type="date"
                className="notes-input tabular-nums"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
            <label className="body-field">
              <span>Weight (kg)</span>
              <input
                type="text"
                inputMode="decimal"
                placeholder="76,0"
                className="notes-input tabular-nums"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
              />
            </label>
            <label className="body-field">
              <span>Waist · navel (cm)</span>
              <input
                type="text"
                inputMode="decimal"
                placeholder="82,5"
                className="notes-input tabular-nums"
                value={waistInput}
                onChange={(e) => setWaistInput(e.target.value)}
              />
            </label>
            <label className="body-field">
              <span>Arm · flexed (cm)</span>
              <input
                type="text"
                inputMode="decimal"
                placeholder="34,0"
                className="notes-input tabular-nums"
                value={armInput}
                onChange={(e) => setArmInput(e.target.value)}
              />
            </label>
          </div>

          <input
            type="text"
            className="notes-input"
            placeholder="Optional note (e.g. fasted after morning run)..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
              />
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fileRef.current?.click()}
              >
                <Camera size={14} />
                <span>{photoFile ? 'Photo selected' : 'Add Photo (Device Only)'}</span>
              </button>
              <div style={{ fontSize: 11.5, color: 'var(--text-subtle)', marginTop: 4 }}>
                Tip: Same spot, same light. Stored only on this device.
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-sm">
              Save Check-in
            </button>
          </div>
        </form>
      </section>

      {/* 4-Week Coaching & Trends */}
      <section className="card stack-gap-sm">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <h3 className="section-title" style={{ fontSize: 16 }}>
            4-Week Trend &amp; Coaching
          </h3>
          <span
            className={`badge ${
              coaching.tone === 'good'
                ? 'badge-a'
                : coaching.tone === 'warn'
                ? 'badge-amber'
                : 'badge-neutral'
            }`}
          >
            {coaching.headline}
          </span>
        </div>
        <p className="section-desc" style={{ margin: 0 }}>
          {coaching.detail}
        </p>

        <div className="trend-charts-grid">
          <TrendSparkChart
            title="Weight"
            unit="kg"
            points={weightPoints}
            color="var(--text)"
            decimalFormat={settings.decimalFormat}
          />
          <TrendSparkChart
            title="Waist (Navel)"
            unit="cm"
            points={waistPoints}
            color="var(--session-a)"
            decimalFormat={settings.decimalFormat}
          />
          <TrendSparkChart
            title="Arm (Flexed)"
            unit="cm"
            points={armPoints}
            color="var(--session-b)"
            decimalFormat={settings.decimalFormat}
          />
        </div>
      </section>

      {/* Check-in History */}
      {sortedDesc.length > 0 && (
        <section className="card stack-gap-sm">
          <h3 className="section-title" style={{ fontSize: 16 }}>
            Check-in Log
          </h3>
          <div className="clean-list">
            {sortedDesc.map((c) => {
              const parts: string[] = [];
              if (c.weightKg !== null) parts.push(`${formatDecimal(c.weightKg, settings.decimalFormat)} kg`);
              if (c.waistCm !== null) parts.push(`Waist ${formatDecimal(c.waistCm, settings.decimalFormat)} cm`);
              if (c.armCm !== null) parts.push(`Arm ${formatDecimal(c.armCm, settings.decimalFormat)} cm`);
              return (
                <div key={c.id} className="clean-list-row is-static">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    {c.hasPhoto && photoThumbs[c.id] && (
                      <button
                        type="button"
                        className="photo-thumb-btn"
                        aria-label={`View photo from ${c.date}`}
                        onClick={() => setViewingPhotoId(c.id)}
                      >
                        <img src={photoThumbs[c.id]} alt={`Progress ${c.date}`} />
                      </button>
                    )}
                    <div className="clean-list-left">
                      <span className="clean-list-title tabular-nums">{c.date}</span>
                      <span className="clean-list-sub tabular-nums">
                        {parts.join(' · ') || 'Photo only'}
                        {c.notes ? ` · ${c.notes}` : ''}
                      </span>
                    </div>
                  </div>
                  <div className="clean-list-right">
                    {c.hasPhoto && photoThumbs[c.id] && (
                      <button
                        type="button"
                        className="subtle-icon-btn"
                        aria-label={`Open photo from ${c.date}`}
                        onClick={() => setViewingPhotoId(c.id)}
                      >
                        <ImageIcon size={14} />
                      </button>
                    )}
                    <button
                      type="button"
                      className="subtle-icon-btn"
                      aria-label={`Delete check-in ${c.date}`}
                      onClick={() => onDeleteCheckIn(c.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <ModalDialog
        open={Boolean(viewingEntry && photoThumbs[viewingEntry.id])}
        onClose={() => setViewingPhotoId(null)}
        title={viewingEntry ? `Progress Photo · ${viewingEntry.date}` : 'Progress Photo'}
        subtitle="Stored locally on this device only"
        maxWidth="md"
      >
        {viewingEntry && photoThumbs[viewingEntry.id] && (
          <img
            src={photoThumbs[viewingEntry.id]}
            alt={`Progress photo from ${viewingEntry.date}`}
            style={{ width: '100%', borderRadius: 12, display: 'block', objectFit: 'contain', maxHeight: '65vh' }}
          />
        )}
      </ModalDialog>
    </div>
  );
}
