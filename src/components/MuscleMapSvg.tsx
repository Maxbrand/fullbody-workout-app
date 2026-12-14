import React from 'react';
import { getMuscleLabel, MuscleId } from '../utils/muscleMap';

interface MuscleMapSvgProps {
  intensities: Partial<Record<MuscleId, number>>;
  accent?: 'a' | 'b';
  activeMuscle?: MuscleId | null;
  onSelectMuscle?: (id: MuscleId) => void;
  compact?: boolean;
}

const FULL_HEAD: Record<'front' | 'back', string[]> = {
  front: [
    'M 0 11 C 6.8 11 10 15.5 9.8 22 C 9.6 26.5 8.5 31.5 5 35.5 C 3.2 37.2 1.5 38 0 38 C -1.5 38 -3.2 37.2 -5 35.5 C -8.5 31.5 -9.6 26.5 -9.8 22 C -10 15.5 -6.8 11 0 11 Z',
    'M -5.8 34.8 L 0 37.8 L 5.8 34.8 L 7.2 44.5 L 0 47.6 L -7.2 44.5 Z',
  ],
  back: [
    'M 0 11 C 6.8 11 10 15.5 9.8 22 C 9.6 26.5 8.5 31 5.8 34.5 L -5.8 34.5 C -8.5 31 -9.6 26.5 -9.8 22 C -10 15.5 -6.8 11 0 11 Z',
  ],
};

const ANATOMY_HALVES: Record<
  'front' | 'back',
  {
    base: string[];
    muscles: Partial<Record<MuscleId, string[]>>;
  }
> = {
  front: {
    base: [
      'M 9.8 21 C 11.4 21 11.8 24.5 10.6 27.5 L 9.5 27 Z',
      'M 29 124 L 35 124 L 37.5 131.5 C 38 136 36.2 140.5 33.2 141.5 C 30.2 141.8 28.4 139 28.2 135 L 27.4 129 Z',
      'M 0.5 117.5 L 9.2 103 L 17.5 113 L 14.5 121.5 L 3.8 127 L 0.5 127 Z',
      'M 3.8 127 L 8.5 125.5 L 6.8 148 L 4.2 134 Z',
      'M 11.2 173.5 C 14.5 173.5 17.5 176 17.5 181 C 17 185 13.5 187.5 10.5 186.5 C 8 185.5 7.2 181 8.2 176.5 Z',
      'M 8.5 232 L 15.2 232 L 17.2 243.5 C 17.5 247 14 248.5 10.2 248 C 7.5 247.5 6.8 245 7.5 241 Z',
    ],
    muscles: {
      'upper-back': ['M 6 35 L 8.5 41 L 21.5 46 L 14.5 46.5 L 6.8 44 Z'],
      chest: [
        'M 0.9 48.2 C 8.5 47 16.5 46.2 22.8 47.2 L 24 52 C 24 57.5 22.5 62.5 19 65.5 C 13.5 67.5 5.5 67 0.9 65 Z',
      ],
      'front-side-delts': [
        'M 22.8 47.2 C 29.8 48 34.5 53 35 61 C 35 65.5 33.5 69.5 30.8 71.5 C 28 69 25.5 65 24 59.5 Z',
      ],
      biceps: [
        'M 24.5 61.5 C 27.5 66 29.5 69.5 30.8 71.5 C 33 76 33.5 82.5 32.8 89.5 L 28.5 91 C 25.8 84 24.5 74 24.5 61.5 Z',
        'M 34.8 62.5 C 36.2 69 36.5 78.5 35.8 89.5 L 32.8 89.5 C 33.5 82.5 33 76 30.8 71.5 Z',
      ],
      forearms: [
        'M 34 90 L 36.2 91 C 38.5 101 38 112 34.8 124 L 31.2 124 C 31 113 31.2 101 34 90 Z',
        'M 28.5 91 L 34 90 C 31.5 101 31.2 113 31.2 124 L 29 123 C 27.6 112 27.5 101 28.5 91 Z',
      ],
      abs: [
        'M 0.9 67.5 H 8.8 C 9.2 70 9.1 73 8.6 75 H 0.9 Z',
        'M 0.9 76.6 H 8.6 C 8.8 79.2 8.7 82 8.2 84.2 H 0.9 Z',
        'M 0.9 85.8 H 8.2 C 8.3 88.6 8.1 91.5 7.5 93.8 H 0.9 Z',
        'M 0.9 95.5 H 7.4 C 7 104 4.8 112 0.9 117 Z',
        'M 9.6 66 L 21 64.2 L 18 73 L 9.8 74.5 Z',
        'M 9.4 76.2 L 17.4 74.2 L 15.8 86 C 16.4 94 17.5 103 18.2 112 L 9.2 103 L 8.8 92 Z',
      ],
      quads: [
        'M 17.5 114 C 21 125 21.8 139 20.5 154 C 19.6 163 18 170 16.2 174 L 14.2 154 L 15.5 123 Z',
        'M 15.5 122 L 14.2 154 L 12.2 174 C 10.5 162 9.8 145 10.8 124 Z',
        'M 10.6 127 C 9.8 145 10.5 162 12 174.5 L 8.4 174 C 6.6 162 6.2 146 8.2 127 Z',
      ],
      calves: [
        'M 16.5 184 L 18.8 197 C 19.2 207 17.4 218 15.2 232 L 10.2 232 C 11 217 11.8 202 12.2 187 Z',
        'M 8.2 185.5 L 12.2 187 C 11.8 202 11 217 10.2 232 L 8.5 232 C 6.6 216 5.8 202 7.5 190 Z',
      ],
    },
  },
  back: {
    base: [
      'M 9.8 21 C 11.4 21 11.8 24.5 10.6 27.5 L 9.5 27 Z',
      'M 29 124 L 35 124 L 37.5 131.5 C 38 136 36.2 140.5 33.2 141.5 C 30.2 141.8 28.4 139 28.2 135 L 27.4 129 Z',
      'M 8.5 174 L 17.5 174 C 18.2 180 17.5 186 15.8 189 L 7.8 189 C 7 184 7.4 179 8.5 174 Z',
      'M 9.2 218 L 16.2 218 L 15 233 L 9.2 233 Z',
      'M 9.2 233 L 15 233 L 16.5 244 C 16.5 247 13.5 248.5 10.2 248 C 7.8 247.5 7.4 245 8 241 Z',
    ],
    muscles: {
      'upper-back': [
        'M 0.8 34 L 6 34 C 8 39 14.5 44 22.8 47.2 L 10 51.5 L 10 62 L 0.8 73.5 Z',
        'M 10 51.5 L 22.8 47.2 L 23.2 60.5 L 10 62 Z',
      ],
      'rear-delts': [
        'M 22.8 47.2 C 29.8 48 34.5 53 35 61 C 34.8 65 33 69 30 70.5 C 27 67 24.5 62.5 23.2 57.5 Z',
      ],
      lats: [
        'M 10 62 L 23.2 60.5 C 23.8 70 21.8 81 17.5 91.5 L 8.2 91.5 L 0.8 74.5 Z',
        'M 17.5 91.5 L 19 102 L 13 106.5 L 8.2 91.5 Z',
      ],
      'lower-back': ['M 0.8 74.5 L 8.2 91.5 L 13 106.5 L 0.8 106.5 Z'],
      triceps: [
        'M 24.2 61.5 L 29.8 70.5 C 31.2 77 31 83.5 29.5 89.5 L 25.5 88.5 C 24 81 23.8 71 24.2 61.5 Z',
        'M 34.8 62 C 36.4 69.5 36.2 79 34.8 89.5 L 29.5 89.5 C 31 83.5 31.2 77 29.8 70.5 Z',
      ],
      forearms: [
        'M 34 90 L 36.2 91 C 38.5 101 38 112 34.8 124 L 31.2 124 C 31 113 31.2 101 34 90 Z',
        'M 28.5 91 L 34 90 C 31.5 101 31.2 113 31.2 124 L 29 123 C 27.6 112 27.5 101 28.5 91 Z',
      ],
      glutes: [
        'M 13 106.5 L 19 102 L 20.5 111.5 L 13 106.5 Z',
        'M 0.9 106.5 L 13 106.5 L 20.5 111.5 C 21 120 19 127 14 130.5 C 8 132 2 129 0.9 123 Z',
      ],
      hamstrings: [
        'M 14 131 L 20.2 127.5 C 21.4 142 20.5 159 17.8 174 L 13.4 174 C 13.8 159 14.2 144 14 131 Z',
        'M 2.5 130 L 14 131 C 14.2 144 13.8 159 13.4 174 L 8.2 174 C 5.8 160 4.2 145 2.5 130 Z',
      ],
      calves: [
        'M 12.6 189 L 17.8 189 C 19.6 198 19.2 210 16.2 218 L 13 216 Z',
        'M 7.8 189 L 12.6 189 L 13 216 L 9.2 218 C 6.6 209 6.2 198 7.8 189 Z',
      ],
    },
  },
};

function transformPath(d: string, cx: number, sign: 1 | -1 = 1): string {
  return d.replace(/([A-Za-z])([^A-Za-z]*)/g, (_, cmd: string, rawArgs: string) => {
    const trimmed = rawArgs.trim();
    if (!trimmed) return cmd;
    const nums = trimmed.split(/[\s,]+/).map(Number);
    if (cmd === 'H') {
      return `H ${(cx + sign * nums[0]).toFixed(1)}`;
    }
    if (cmd === 'V') {
      return `V ${nums[0].toFixed(1)}`;
    }
    const out: string[] = [];
    for (let i = 0; i < nums.length; i += 2) {
      out.push((cx + sign * nums[i]).toFixed(1), nums[i + 1].toFixed(1));
    }
    return `${cmd} ${out.join(' ')}`;
  });
}

export const MuscleMapSvg: React.FC<MuscleMapSvgProps> = ({
  intensities,
  accent = 'a',
  activeMuscle = null,
  onSelectMuscle,
  compact = false,
}) => {
  const accentColor = accent === 'b' ? 'var(--session-b)' : 'var(--session-a)';
  const interactive = Boolean(onSelectMuscle);

  const renderSide = (sideName: 'front' | 'back', cx: number) => {
    const side = ANATOMY_HALVES[sideName];
    return (
      <g key={sideName}>
        {/* Non-highlighted neutral athletic base */}
        <g
          fill="var(--surface-muted)"
          stroke="var(--bg)"
          strokeWidth={1.15}
          strokeLinejoin="round"
        >
          {FULL_HEAD[sideName].map((d, i) => (
            <path key={`fh-${i}`} d={transformPath(d, cx, 1)} />
          ))}
          {side.base.map((d, i) => (
            <React.Fragment key={`base-${i}`}>
              <path d={transformPath(d, cx, 1)} />
              <path d={transformPath(d, cx, -1)} />
            </React.Fragment>
          ))}
        </g>

        {/* Muscle groups with volume / role intensity */}
        {(Object.entries(side.muscles) as [MuscleId, string[]][]).map(([mId, paths]) => {
          const val = intensities[mId] ?? 0;
          const isSelected = activeMuscle === mId;
          const fill = val > 0 ? accentColor : 'var(--surface-muted)';
          const fillOpacity = val > 0 ? Math.min(1, Math.max(0.22, val)) : 0.72;
          const stroke = isSelected ? 'var(--text)' : 'var(--bg)';
          const strokeWidth = isSelected ? 1.45 : 1.15;

          return (
            <g
              key={mId}
              className={interactive ? 'muscle-svg-group is-interactive' : 'muscle-svg-group'}
              role={interactive ? 'button' : undefined}
              tabIndex={interactive ? 0 : undefined}
              aria-label={interactive ? `Inspect ${getMuscleLabel(mId)}` : undefined}
              fill={fill}
              fillOpacity={fillOpacity}
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinejoin="round"
              onClick={interactive ? () => onSelectMuscle?.(mId) : undefined}
              onKeyDown={
                interactive
                  ? (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectMuscle?.(mId);
                      }
                    }
                  : undefined
              }
            >
              {paths.map((d, i) => (
                <React.Fragment key={`${mId}-${i}`}>
                  <path d={transformPath(d, cx, 1)} />
                  <path d={transformPath(d, cx, -1)} />
                </React.Fragment>
              ))}
            </g>
          );
        })}
      </g>
    );
  };

  return (
    <svg
      viewBox="0 0 320 264"
      className={compact ? 'muscle-map-svg is-compact' : 'muscle-map-svg'}
      role="img"
      aria-label="Front and back anatomical muscle map"
    >
      {renderSide('front', 80)}
      {renderSide('back', 240)}
      <text
        x="80"
        y="260"
        fill="var(--text-muted)"
        fontSize="9.5"
        fontWeight="700"
        letterSpacing="0.1em"
        textAnchor="middle"
      >
        FRONT
      </text>
      <text
        x="240"
        y="260"
        fill="var(--text-muted)"
        fontSize="9.5"
        fontWeight="700"
        letterSpacing="0.1em"
        textAnchor="middle"
      >
        BACK
      </text>
    </svg>
  );
};
