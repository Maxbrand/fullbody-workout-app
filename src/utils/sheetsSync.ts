import { DecimalFormat, GroupingType, WorkoutLogEntry } from '../types';
import {
  getEntryTotalLoad,
  getEntryTotalReps,
  isPlannedEntry,
  resolveExerciseId,
} from './progression';

const SHEET_HEADERS = [
  'Date',
  'Session',
  'Grouping',
  'Exercise',
  'Target Sets',
  'Set 1 Reps',
  'Set 2 Reps',
  'Set 3 Reps',
  'Weight (kg)',
  'RPE (1-10)',
  'Total Reps',
  'Total Load (kg)',
  'Notes & Double Progression Cues',
];

function formatNumber(num: number, format: DecimalFormat): string {
  const str = Number.isInteger(num) ? `${num}` : num.toFixed(1);
  return format === 'comma' ? str.replace('.', ',') : str;
}

function formatWeightForSheet(kg: number, format: DecimalFormat): string {
  const str = kg.toFixed(1);
  return format === 'comma' ? str.replace('.', ',') : str;
}

export function entriesToTSV(
  entries: WorkoutLogEntry[],
  decimalFormat: DecimalFormat,
  includeHeader = false,
): string {
  const rows: string[] = [];
  if (includeHeader) {
    rows.push(SHEET_HEADERS.join('\t'));
  }

  for (const entry of entries) {
    const planned = isPlannedEntry(entry);
    const totalReps = planned ? '' : String(getEntryTotalReps(entry));
    const totalLoad = planned ? '' : String(Math.round(getEntryTotalLoad(entry)));
    const safeNotes = (entry.notes || '').replace(/[\r\n\t]+/g, ' ').trim();

    const cols = [
      entry.date,
      entry.session,
      entry.grouping,
      entry.exercise,
      String(entry.targetSets),
      entry.sets[0] !== null ? String(entry.sets[0]) : '',
      entry.sets[1] !== null ? String(entry.sets[1]) : '',
      entry.sets[2] !== null ? String(entry.sets[2]) : '',
      formatWeightForSheet(entry.weightKg, decimalFormat),
      entry.rpe !== null ? formatNumber(entry.rpe, decimalFormat) : '',
      totalReps,
      totalLoad,
      safeNotes,
    ];
    rows.push(cols.join('\t'));
  }

  return rows.join('\n');
}

function escapeCSVCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function entriesToCSV(entries: WorkoutLogEntry[], decimalFormat: DecimalFormat): string {
  const lines = [SHEET_HEADERS.map(escapeCSVCell).join(',')];

  for (const entry of entries) {
    const planned = isPlannedEntry(entry);
    const cols = [
      entry.date,
      entry.session,
      entry.grouping,
      entry.exercise,
      String(entry.targetSets),
      entry.sets[0] !== null ? String(entry.sets[0]) : '',
      entry.sets[1] !== null ? String(entry.sets[1]) : '',
      entry.sets[2] !== null ? String(entry.sets[2]) : '',
      formatWeightForSheet(entry.weightKg, decimalFormat),
      entry.rpe !== null ? formatNumber(entry.rpe, decimalFormat) : '',
      planned ? '' : String(getEntryTotalReps(entry)),
      planned ? '' : String(Math.round(getEntryTotalLoad(entry))),
      entry.notes || '',
    ];
    lines.push(cols.map(escapeCSVCell).join(','));
  }

  return lines.join('\n');
}

function parseLocaleNumber(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/\u00a0/g, '').replace(/\s+/g, '').replace(',', '.');
  if (!cleaned) return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseDelimitedLine(line: string, delimiter: '\t' | ','): string[] {
  if (delimiter === '\t') {
    return line.split('\t').map((cell) => cell.trim());
  }
  const result: string[] = [];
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
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseSheetText(rawText: string): {
  entries: WorkoutLogEntry[];
  skippedRows: number;
} {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0);

  const entries: WorkoutLogEntry[] = [];
  let skippedRows = 0;

  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
    const delimiter: '\t' | ',' = line.includes('\t') ? '\t' : ',';
    const cols = parseDelimitedLine(line, delimiter);

    if (cols.length < 4) {
      skippedRows++;
      continue;
    }

    const first = cols[0].trim();
    // Skip header or summary rows
    if (!/^\d{4}-\d{2}-\d{2}$/.test(first)) {
      continue;
    }

    const sessionRaw = cols[1]?.trim() || 'Session A';
    const session: 'Session A' | 'Session B' = /b/i.test(sessionRaw) ? 'Session B' : 'Session A';
    const groupingRaw = cols[2]?.trim() || 'Superset 1';
    const validGroupings: GroupingType[] = [
      'Superset 1',
      'Superset 2',
      'Superset 3',
      'Giant Set',
      'Legs',
      'Finisher',
    ];
    const grouping: GroupingType = validGroupings.includes(groupingRaw as GroupingType)
      ? (groupingRaw as GroupingType)
      : 'Superset 1';
    const exercise = cols[3]?.trim() || '';
    if (!exercise) {
      skippedRows++;
      continue;
    }

    const targetSets = parseLocaleNumber(cols[4]) ?? (grouping === 'Finisher' ? 2 : 3);
    const s1 = parseLocaleNumber(cols[5]);
    const s2 = parseLocaleNumber(cols[6]);
    const s3 = parseLocaleNumber(cols[7]);
    const weightKg = parseLocaleNumber(cols[8]) ?? 0;
    const rpe = parseLocaleNumber(cols[9]);
    const notes = cols[12]?.trim() || '';
    const exerciseId = resolveExerciseId(exercise);
    const planned = s1 === null && s2 === null && s3 === null;

    entries.push({
      id: `imp-${first}-${session === 'Session A' ? 'A' : 'B'}-${exerciseId}-${idx}`,
      date: first,
      session,
      grouping,
      exerciseId,
      exercise,
      targetSets,
      sets: [s1, s2, s3],
      weightKg,
      rpe,
      notes,
      isPlanned: planned,
    });
  }

  return { entries, skippedRows };
}
