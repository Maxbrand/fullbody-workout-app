import React from 'react';

interface ExerciseIllustrationProps {
  exerciseId: string;
  level?: number;
  compact?: boolean;
}

interface DiagramMeta {
  title: string;
  caption: string;
  accent: 'a' | 'b';
  startLabel: string;
  endLabel: string;
}

type Pt = [number, number];

function getDiagramMeta(exerciseId: string, level: number): DiagramMeta {
  switch (exerciseId) {
    case 'feet-elevated-push-ups':
      if (level >= 5) {
        return {
          title: 'Feet-Elevated Pike Push-up Form',
          caption: 'Hips stacked high over shoulders · press nose forward & up',
          accent: 'a',
          startLabel: '1 · PIKE TOP',
          endLabel: '2 · LOWER',
        };
      }
      if (level === 2) {
        return {
          title: 'Deficit Feet-Elevated Push-up Form',
          caption: 'Hands on DBs for extra depth · 45° elbows · straight plank',
          accent: 'a',
          startLabel: '1 · TOP PLANK',
          endLabel: '2 · DEEP STRETCH',
        };
      }
      if (level === 3) {
        return {
          title: 'Paused Feet-Elevated Push-up Form',
          caption: '2s pause at chest bottom · straight plank · drive through palms',
          accent: 'a',
          startLabel: '1 · TOP PLANK',
          endLabel: '2 · 2s PAUSE',
        };
      }
      if (level === 4) {
        return {
          title: 'Weighted Feet-Elevated Push-up Form',
          caption: 'Loaded backpack · feet elevated · brace core throughout',
          accent: 'a',
          startLabel: '1 · TOP PLANK',
          endLabel: '2 · BOTTOM',
        };
      }
      return {
        title: 'Feet-Elevated Push-up Form',
        caption: 'Feet on chair · elbows 45° · lower chest cleanly toward floor',
        accent: 'a',
        startLabel: '1 · TOP PLANK',
        endLabel: '2 · BOTTOM',
      };

    case 'single-arm-db-row':
      return {
        title: 'Lat-Style Single-Arm Dumbbell Row Form',
        caption: 'Flat back · pull elbow back toward hip, not straight up to chest',
        accent: 'a',
        startLabel: '1 · STRETCH',
        endLabel: '2 · TO HIP',
      };

    case 'overhead-triceps-ext':
      return {
        title: 'Overhead Dumbbell Triceps Extension Form',
        caption: '1 DB both hands · elbows pointed up & close · deep behind-head stretch',
        accent: 'a',
        startLabel: '1 · STRETCH',
        endLabel: '2 · LOCKOUT',
      };

    case 'close-grip-floor-press':
      return {
        title: 'Close-Grip Dumbbell Floor Press Form',
        caption: 'On floor · DBs touching, palms inward · triceps stop softly on floor',
        accent: 'b',
        startLabel: '1 · ELBOWS FLOOR',
        endLabel: '2 · PRESS UP',
      };

    case 'rear-delt-flies':
      return {
        title: 'Bent-Over Rear-Delt Fly Form',
        caption: 'Hinge 45° · soft elbows · sweep DBs wide out to rear shoulder height',
        accent: 'b',
        startLabel: '1 · HANG',
        endLabel: '2 · SWEEP WIDE',
      };

    case 'leaning-lateral-raise':
      return {
        title: 'Leaning Single-Arm Lateral Raise Form',
        caption: 'Brace doorframe · lean ~20° away · sweep DB out to shoulder line',
        accent: 'a',
        startLabel: '1 · HANG',
        endLabel: '2 · SHOULDER LINE',
      };

    case 'bulgarian-split-squats':
      return {
        title: 'Bulgarian Split Squat Form',
        caption: 'Rear laces on chair · drop hips down & back · front shin vertical',
        accent: 'a',
        startLabel: '1 · STAND',
        endLabel: '2 · SPLIT BOTTOM',
      };

    case 'db-bicep-curls':
      return {
        title: 'Supinated Dumbbell Curl Form',
        caption: 'Elbows pinned at ribs · curl up with palms up · 3s slow lower',
        accent: 'a',
        startLabel: '1 · EXTEND',
        endLabel: '2 · CURL UP',
      };

    case 'lateral-raises':
      return {
        title: 'Dumbbell Lateral Raise Form',
        caption: 'Soft elbows · sweep bells out in Y-arc to shoulder height, no shrug',
        accent: 'b',
        startLabel: '1 · START',
        endLabel: '2 · RAISE OUT',
      };

    case 'weighted-db-crunches':
      return {
        title: 'Weighted Dumbbell Crunch Form',
        caption: 'DB at upper chest · curl ribs toward pelvis · 1s peak squeeze',
        accent: 'a',
        startLabel: '1 · BRACED',
        endLabel: '2 · CRUNCH',
      };

    case 'table-inverted-rows':
      if (level >= 5) {
        return {
          title: 'Table Rows (Feet Up + Backpack) Form',
          caption: 'Feet on chair + loaded backpack · pull sternum cleanly to table edge',
          accent: 'b',
          startLabel: '1 · DEADHANG',
          endLabel: '2 · CHEST TO EDGE',
        };
      }
      if (level === 4) {
        return {
          title: 'Table Rows (Feet Up + 2s Hold) Form',
          caption: 'Feet on chair · pull sternum to edge · pause 2s at top',
          accent: 'b',
          startLabel: '1 · DEADHANG',
          endLabel: '2 · 2s HOLD',
        };
      }
      if (level === 3) {
        return {
          title: 'Table Rows (Feet on Chair) Form',
          caption: 'Body horizontal under sturdy table · pull chest cleanly to edge',
          accent: 'b',
          startLabel: '1 · DEADHANG',
          endLabel: '2 · CHEST TO EDGE',
        };
      }
      if (level === 2) {
        return {
          title: 'Table Rows (Legs Straight) Form',
          caption: 'Heels out straight · squeeze glutes · pull chest to table edge',
          accent: 'b',
          startLabel: '1 · DEADHANG',
          endLabel: '2 · CHEST TO EDGE',
        };
      }
      return {
        title: 'Table Rows (Knees Bent) Form',
        caption: 'Grip sturdy table edge · knees bent 90° · pull chest cleanly to edge',
        accent: 'b',
        startLabel: '1 · DEADHANG',
        endLabel: '2 · CHEST TO EDGE',
      };

    case 'close-grip-push-ups':
      if (level === 2) {
        return {
          title: 'Feet-Elevated Close-Grip Push-up Form',
          caption: 'Feet on chair · narrow hands · elbows tucked close to ribs',
          accent: 'b',
          startLabel: '1 · TOP PLANK',
          endLabel: '2 · ELBOWS TUCKED',
        };
      }
      if (level === 3) {
        return {
          title: 'Deficit Close-Grip Push-up Form',
          caption: 'Narrow handles + feet up · deep triceps stretch, elbows tucked',
          accent: 'b',
          startLabel: '1 · TOP PLANK',
          endLabel: '2 · DEEP PRESS',
        };
      }
      if (level === 4) {
        return {
          title: 'Paused Feet-Elevated Close-Grip Push-up Form',
          caption: '2s bottom pause · narrow grip · elbows tucked tight',
          accent: 'b',
          startLabel: '1 · TOP PLANK',
          endLabel: '2 · 2s PAUSE',
        };
      }
      if (level >= 5) {
        return {
          title: 'Weighted Close-Grip Push-up Form',
          caption: 'Loaded backpack · feet elevated · narrow triceps press',
          accent: 'b',
          startLabel: '1 · TOP PLANK',
          endLabel: '2 · BOTTOM',
        };
      }
      return {
        title: 'Close-Grip Push-up Form',
        caption: 'Hands inside shoulder width · elbows tucked tight to ribs',
        accent: 'b',
        startLabel: '1 · TOP PLANK',
        endLabel: '2 · ELBOWS TUCKED',
      };

    case 'half-kneeling-ohp':
      return {
        title: 'Half-Kneeling Overhead Press Form',
        caption: 'Squeeze rear glute · stack ribcage · press DB straight overhead',
        accent: 'b',
        startLabel: '1 · RACK',
        endLabel: '2 · LOCKOUT',
      };

    case 'dumbbell-rdls':
      return {
        title: 'Dumbbell Romanian Deadlift Form',
        caption: 'Soft knees · push hips straight back · DBs graze shins',
        accent: 'b',
        startLabel: '1 · STAND TALL',
        endLabel: '2 · HINGE',
      };

    case 'hammer-curls':
      return {
        title: 'Standing Hammer Curl Form',
        caption: 'Neutral thumbs-up grip · elbows pinned · smooth 3s lower',
        accent: 'b',
        startLabel: '1 · EXTEND',
        endLabel: '2 · NEUTRAL CURL',
      };

    case 'reverse-crunches':
      if (level >= 4) {
        return {
          title: level === 5 ? 'Full Dragon Flag Negative Form' : 'Tucked Dragon Flag Negative Form',
          caption: 'Grip table leg overhead · lower rigid hips slowly (4–5s)',
          accent: 'b',
          startLabel: '1 · STACK HIGH',
          endLabel: '2 · 4–5s LOWER',
        };
      }
      if (level === 3) {
        return {
          title: 'Slow-Eccentric Leg Lowering Form',
          caption: 'Grip table leg · curl pelvis up · 4s slow lower, low back flat',
          accent: 'b',
          startLabel: '1 · LOWERED',
          endLabel: '2 · CURL + 4s',
        };
      }
      return {
        title: 'Table-Anchor Reverse Crunch Form',
        caption:
          level === 2
            ? 'Grip table leg · lift straight legs & curl tailbone off floor'
            : 'Grip table leg · curl knees & tailbone cleanly off floor',
        accent: 'b',
        startLabel: '1 · START',
        endLabel: '2 · CURL PELVIS',
      };

    default:
      return {
        title: 'Exercise Form Diagram',
        caption: 'Controlled range of motion with braced core',
        accent: 'a',
        startLabel: '1 · START',
        endLabel: '2 · PEAK',
      };
  }
}

export const ExerciseIllustration: React.FC<ExerciseIllustrationProps> = ({
  exerciseId,
  level = 1,
  compact = false,
}) => {
  const uid = React.useId().replace(/:/g, '');
  const meta = getDiagramMeta(exerciseId, level);
  const accentColor = meta.accent === 'b' ? 'var(--session-b)' : 'var(--session-a)';
  const markerUrl = `url(#arrow-${meta.accent}-${uid})`;

  return (
    <div className={`illustration-frame${compact ? ' is-compact' : ''}`}>
      <svg
        viewBox="0 0 360 156"
        role="img"
        aria-label={meta.title}
        className="illustration-svg"
      >
        <defs>
          <marker
            id={`arrow-a-${uid}`}
            viewBox="0 0 10 10"
            refX="7.5"
            refY="5"
            markerWidth="5"
            markerHeight="5"
            orient="auto-start-reverse"
          >
            <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="var(--session-a)" />
          </marker>
          <marker
            id={`arrow-b-${uid}`}
            viewBox="0 0 10 10"
            refX="7.5"
            refY="5"
            markerWidth="5"
            markerHeight="5"
            orient="auto-start-reverse"
          >
            <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="var(--session-b)" />
          </marker>
          <marker
            id={`arrow-amber-${uid}`}
            viewBox="0 0 10 10"
            refX="7.5"
            refY="5"
            markerWidth="5"
            markerHeight="5"
            orient="auto-start-reverse"
          >
            <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="var(--amber)" />
          </marker>
        </defs>

        {/* Two-phase stage baselines */}
        <line
          x1="12"
          y1="136"
          x2="164"
          y2="136"
          stroke="var(--border)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <line
          x1="196"
          y1="136"
          x2="348"
          y2="136"
          stroke="var(--border)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        {/* Center phase divider & transition pill */}
        <line
          x1="180"
          y1="22"
          x2="180"
          y2="134"
          stroke="var(--border)"
          strokeWidth="1"
          strokeDasharray="3 3"
        />
        <circle
          cx="180"
          cy="78"
          r="9"
          fill="var(--surface)"
          stroke="var(--border)"
          strokeWidth="1.2"
        />
        <path
          d="M 176.5 78 H 183 M 180.5 75.2 L 183.5 78 L 180.5 80.8"
          fill="none"
          stroke="var(--text-muted)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Top-left phase labels */}
        <PhaseTag x={12} y={7} label={meta.startLabel} />
        <PhaseTag x={196} y={7} label={meta.endLabel} accent={accentColor} highlight />

        {renderTwoPhaseScene(exerciseId, level, accentColor, markerUrl)}
      </svg>
      <div className="illustration-caption">{meta.caption}</div>
    </div>
  );
};

/* ---------- Articulated Athletic Primitives ---------- */

function PhaseTag({
  x,
  y,
  label,
  accent,
  highlight = false,
}: {
  x: number;
  y: number;
  label: string;
  accent?: string;
  highlight?: boolean;
}) {
  return (
    <text
      x={x}
      y={y + 8}
      fontSize="8.5"
      fontWeight="700"
      letterSpacing="0.04em"
      fill={highlight && accent ? accent : 'var(--text-muted)'}
    >
      {label}
    </text>
  );
}

function GroundShadow({ cx, rx }: { cx: number; rx: number }) {
  return <ellipse cx={cx} cy={136} rx={rx} ry={2.2} fill="var(--text)" opacity={0.1} />;
}

function TaperedTorso({
  hip,
  shoulder,
  hipW = 6.5,
  shoulderW = 10.5,
}: {
  hip: Pt;
  shoulder: Pt;
  hipW?: number;
  shoulderW?: number;
}) {
  const dx = shoulder[0] - hip[0];
  const dy = shoulder[1] - hip[1];
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  const p1: Pt = [hip[0] + nx * (hipW / 2), hip[1] + ny * (hipW / 2)];
  const p2: Pt = [shoulder[0] + nx * (shoulderW / 2), shoulder[1] + ny * (shoulderW / 2)];
  const p3: Pt = [shoulder[0] - nx * (shoulderW / 2), shoulder[1] - ny * (shoulderW / 2)];
  const p4: Pt = [hip[0] - nx * (hipW / 2), hip[1] - ny * (hipW / 2)];

  const d = `M ${p1[0].toFixed(1)} ${p1[1].toFixed(1)} L ${p2[0].toFixed(1)} ${p2[1].toFixed(
    1,
  )} L ${p3[0].toFixed(1)} ${p3[1].toFixed(1)} L ${p4[0].toFixed(1)} ${p4[1].toFixed(1)} Z`;

  return (
    <path
      d={d}
      fill="var(--text)"
      stroke="var(--text)"
      strokeWidth={3.5}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
  );
}

function FrontTorso({
  cx,
  shoulderY,
  hipY,
  shoulderW = 24,
  waistW = 14,
}: {
  cx: number;
  shoulderY: number;
  hipY: number;
  shoulderW?: number;
  waistW?: number;
}) {
  const sx = shoulderW / 2;
  const wx = waistW / 2;
  const d = `M ${cx - sx} ${shoulderY} L ${cx + sx} ${shoulderY} L ${cx + wx} ${hipY} L ${
    cx - wx
  } ${hipY} Z`;
  return (
    <path
      d={d}
      fill="var(--text)"
      stroke="var(--text)"
      strokeWidth={4}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
  );
}

function Head({ x, y, r = 6.5, neckTo }: { x: number; y: number; r?: number; neckTo?: Pt }) {
  return (
    <g>
      {neckTo && (
        <line
          x1={x}
          y1={y}
          x2={neckTo[0]}
          y2={neckTo[1]}
          stroke="var(--text)"
          strokeWidth={4}
          strokeLinecap="round"
        />
      )}
      <circle cx={x} cy={y} r={r} fill="var(--text)" />
    </g>
  );
}

function Arm({
  shoulder,
  elbow,
  hand,
  far = false,
}: {
  shoulder: Pt;
  elbow: Pt;
  hand: Pt;
  far?: boolean;
}) {
  return (
    <g
      stroke={far ? 'var(--text-muted)' : 'var(--text)'}
      opacity={far ? 0.36 : 1}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1={shoulder[0]} y1={shoulder[1]} x2={elbow[0]} y2={elbow[1]} strokeWidth={5.2} />
      <line x1={elbow[0]} y1={elbow[1]} x2={hand[0]} y2={hand[1]} strokeWidth={4.2} />
      {!far && <circle cx={hand[0]} cy={hand[1]} r={2.3} fill="var(--text)" stroke="none" />}
    </g>
  );
}

function Leg({
  hip,
  knee,
  ankle,
  footDir = 1,
  footPt,
  far = false,
}: {
  hip: Pt;
  knee: Pt;
  ankle: Pt;
  footDir?: 1 | -1;
  footPt?: Pt;
  far?: boolean;
}) {
  const foot: Pt = footPt ?? [ankle[0] + footDir * 9, ankle[1] + 2];
  return (
    <g
      stroke={far ? 'var(--text-muted)' : 'var(--text)'}
      opacity={far ? 0.36 : 1}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1={hip[0]} y1={hip[1]} x2={knee[0]} y2={knee[1]} strokeWidth={6.5} />
      <line x1={knee[0]} y1={knee[1]} x2={ankle[0]} y2={ankle[1]} strokeWidth={5} />
      <line x1={ankle[0]} y1={ankle[1]} x2={foot[0]} y2={foot[1]} strokeWidth={4.4} />
    </g>
  );
}

function Nuobell({
  x,
  y,
  rotate = 0,
  view = 'side',
}: {
  x: number;
  y: number;
  rotate?: number;
  view?: 'side' | 'vertical' | 'end';
}) {
  if (view === 'end') {
    return (
      <g transform={`translate(${x} ${y})`}>
        <rect
          x="-6.5"
          y="-6.5"
          width="13"
          height="13"
          rx="3"
          fill="var(--text)"
          stroke="var(--surface-elevated)"
          strokeWidth="1.5"
        />
        <circle cx="0" cy="0" r="2.2" fill="var(--surface-elevated)" />
      </g>
    );
  }

  const angle = view === 'vertical' ? rotate + 90 : rotate;
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <line
        x1="-9"
        y1="0"
        x2="9"
        y2="0"
        stroke="var(--surface-elevated)"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <line x1="-9" y1="0" x2="9" y2="0" stroke="var(--text)" strokeWidth="2.4" strokeLinecap="round" />
      <rect
        x="-12.5"
        y="-5.5"
        width="5.5"
        height="11"
        rx="1.6"
        fill="var(--text)"
        stroke="var(--surface-elevated)"
        strokeWidth="1.1"
      />
      <rect
        x="7"
        y="-5.5"
        width="5.5"
        height="11"
        rx="1.6"
        fill="var(--text)"
        stroke="var(--surface-elevated)"
        strokeWidth="1.1"
      />
    </g>
  );
}

function MuscleAccent({
  p1,
  p2,
  color,
  width = 8,
}: {
  p1: Pt;
  p2: Pt;
  color: string;
  width?: number;
}) {
  return (
    <line
      x1={p1[0]}
      y1={p1[1]}
      x2={p2[0]}
      y2={p2[1]}
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      opacity={0.34}
    />
  );
}

function ChairProp({ x, y, w }: { x: number; y: number; w: number }) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={5.5}
        rx={2}
        fill="var(--surface-muted)"
        stroke="var(--border)"
        strokeWidth={1.2}
      />
      <line x1={x + 5} y1={y + 6} x2={x + 5} y2={136} stroke="var(--text-muted)" strokeWidth={2.2} strokeLinecap="round" />
      <line x1={x + w - 5} y1={y + 6} x2={x + w - 5} y2={136} stroke="var(--text-muted)" strokeWidth={2.2} strokeLinecap="round" />
    </g>
  );
}

function FloorMat({ x, w }: { x: number; w: number }) {
  return (
    <rect
      x={x}
      y={132.5}
      width={w}
      height={3.5}
      rx={1.5}
      fill="var(--surface-muted)"
      stroke="var(--border)"
      strokeWidth={1}
    />
  );
}

function TableProp({ x, y, w, legX }: { x: number; y: number; w: number; legX: number }) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={6.5}
        rx={2}
        fill="var(--surface-muted)"
        stroke="var(--border)"
        strokeWidth={1.2}
      />
      <line x1={legX} y1={y + 6.5} x2={legX} y2={136} stroke="var(--text-muted)" strokeWidth={2.8} strokeLinecap="round" />
    </g>
  );
}

function BackpackProp({ x, y, rotate = 0 }: { x: number; y: number; rotate?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <rect
        x="-11"
        y="-5"
        width="22"
        height="9"
        rx="3.5"
        fill="var(--amber)"
        stroke="var(--surface-elevated)"
        strokeWidth="1.2"
      />
    </g>
  );
}

/* ---------- 16 Two-Phase Exercise Scenes ---------- */

function renderTwoPhaseScene(
  exerciseId: string,
  level: number,
  accentColor: string,
  markerUrl: string,
) {
  switch (exerciseId) {
    case 'feet-elevated-push-ups': {
      if (level >= 5) {
        // Pike Push-up: Left = inverted-V pike top; Right = head lowered forward/down
        const renderPike = (tx: number, lowered: boolean) => {
          const hip: Pt = lowered ? [86, 46] : [82, 42];
          const shoulder: Pt = lowered ? [116, 86] : [112, 72];
          const headPt: Pt = lowered ? [129, 102] : [122, 85];
          const hand: Pt = [120, 132];
          const elbow: Pt = lowered ? [107, 108] : [118, 102];
          return (
            <g transform={`translate(${tx} 0)`}>
              <ChairProp x={22} y={92} w={38} />
              <Leg hip={hip} knee={[60, 68]} ankle={[44, 90]} footPt={[40, 91]} far />
              <Leg hip={hip} knee={[58, 69]} ankle={[46, 90]} footPt={[42, 91]} />
              <Arm shoulder={shoulder} elbow={[elbow[0] - 4, elbow[1] - 2]} hand={[hand[0] - 5, hand[1]]} far />
              <TaperedTorso hip={hip} shoulder={shoulder} hipW={6.5} shoulderW={10} />
              <Head x={headPt[0]} y={headPt[1]} r={6} neckTo={shoulder} />
              <Arm shoulder={shoulder} elbow={elbow} hand={hand} />
              {lowered && (
                <>
                  <path
                    d="M 136 80 L 148 112"
                    fill="none"
                    stroke={accentColor}
                    strokeWidth={2.2}
                    strokeLinecap="round"
                    markerEnd={markerUrl}
                  />
                  <text x="142" y="72" fontSize="8" fill={accentColor} textAnchor="middle" fontWeight="700">
                    NOSE FWD
                  </text>
                </>
              )}
            </g>
          );
        };
        return (
          <g>
            {renderPike(0, false)}
            {renderPike(184, true)}
          </g>
        );
      }

      const deficit = level === 2;
      const paused = level === 3;
      const weighted = level >= 4;
      const handY = deficit ? 123 : 132;

      const renderPlank = (tx: number, bottom: boolean) => {
        const ankle: Pt = [46, 90];
        const knee: Pt = bottom ? [73, 98] : [73, 87];
        const hip: Pt = bottom ? [92, 104] : [90, 85];
        const shoulder: Pt = bottom ? [126, 114] : [126, 82];
        const hand: Pt = [128, handY];
        const elbow: Pt = bottom ? [107, 106] : [128, 106];
        const headPt: Pt = bottom ? [142, 112] : [142, 78];
        return (
          <g transform={`translate(${tx} 0)`}>
            <ChairProp x={22} y={92} w={36} />
            {deficit && (
              <rect
                x={120}
                y={124}
                width={16}
                height={11.5}
                rx={2.5}
                fill="var(--surface-muted)"
                stroke="var(--text-muted)"
                strokeWidth={1.3}
              />
            )}
            <Leg hip={hip} knee={knee} ankle={ankle} footPt={[44, 92]} far />
            <Leg hip={hip} knee={knee} ankle={ankle} footPt={[44, 92]} />
            <Arm shoulder={shoulder} elbow={[elbow[0] - 4, elbow[1]]} hand={[hand[0] - 5, hand[1]]} far />
            {bottom && <MuscleAccent p1={[114, 112]} p2={[130, 115]} color={accentColor} width={9} />}
            <TaperedTorso hip={hip} shoulder={shoulder} hipW={6.5} shoulderW={10} />
            {weighted && (
              <BackpackProp x={(hip[0] + shoulder[0]) / 2 - 2} y={(hip[1] + shoulder[1]) / 2 - 7} rotate={bottom ? 24 : -4} />
            )}
            <Head x={headPt[0]} y={headPt[1]} r={6} neckTo={shoulder} />
            <Arm shoulder={shoulder} elbow={elbow} hand={hand} />
            {bottom && (
              <>
                <path
                  d="M 149 82 L 149 114"
                  fill="none"
                  stroke={accentColor}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  markerEnd={markerUrl}
                />
                {paused && (
                  <text x="155" y="102" fontSize="8.5" fill="var(--amber)" fontWeight="700">
                    2s
                  </text>
                )}
              </>
            )}
          </g>
        );
      };

      return (
        <g>
          {renderPlank(0, false)}
          {renderPlank(184, true)}
        </g>
      );
    }

    case 'single-arm-db-row': {
      const renderRow = (tx: number, pulled: boolean) => {
        const hip: Pt = [62, 68];
        const shoulder: Pt = [108, 54];
        const headPt: Pt = [123, 49];
        const farHand: Pt = [126, 91];
        const farElbow: Pt = [118, 72];
        const nearElbow: Pt = pulled ? [84, 52] : [108, 82];
        const nearHand: Pt = pulled ? [76, 76] : [108, 108];

        return (
          <g transform={`translate(${tx} 0)`}>
            <ChairProp x={112} y={92} w={36} />
            <GroundShadow cx={56} rx={18} />
            {/* Far bracing arm & leg */}
            <Leg hip={hip} knee={[72, 98]} ankle={[72, 132]} footDir={1} far />
            <Arm shoulder={shoulder} elbow={farElbow} hand={farHand} far />
            {/* Near standing leg */}
            <Leg hip={hip} knee={[50, 100]} ankle={[44, 132]} footDir={1} />
            {pulled && <MuscleAccent p1={[78, 63]} p2={[104, 57]} color={accentColor} width={9} />}
            <TaperedTorso hip={hip} shoulder={shoulder} hipW={7} shoulderW={11} />
            <Head x={headPt[0]} y={headPt[1]} r={6.2} neckTo={shoulder} />
            <Arm shoulder={shoulder} elbow={nearElbow} hand={nearHand} />
            <Nuobell x={nearHand[0]} y={nearHand[1] + 3} rotate={pulled ? -10 : 0} />
            {pulled && (
              <>
                <path
                  d="M 112 108 Q 108 82 86 78"
                  fill="none"
                  stroke={accentColor}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  markerEnd={markerUrl}
                />
                <text x="88" y="34" fontSize="8" fill={accentColor} textAnchor="middle" fontWeight="700">
                  ELBOW → HIP
                </text>
              </>
            )}
          </g>
        );
      };
      return (
        <g>
          {renderRow(0, false)}
          {renderRow(184, true)}
        </g>
      );
    }

    case 'db-bicep-curls': {
      const renderCurl = (tx: number, peak: boolean) => {
        const hip: Pt = [82, 82];
        const shoulder: Pt = [82, 44];
        const headPt: Pt = [83, 29];
        const elbow: Pt = [82, 74];
        const hand: Pt = peak ? [107, 50] : [86, 102];

        return (
          <g transform={`translate(${tx} 0)`}>
            <GroundShadow cx={82} rx={16} />
            <Leg hip={[80, 82]} knee={[78, 108]} ankle={[78, 132]} footDir={1} far />
            <Leg hip={hip} knee={[84, 108]} ankle={[84, 132]} footDir={1} />
            <Arm shoulder={shoulder} elbow={[77, 74]} hand={peak ? [96, 54] : [78, 102]} far />
            <TaperedTorso hip={hip} shoulder={shoulder} hipW={7} shoulderW={10.5} />
            <Head x={headPt[0]} y={headPt[1]} r={6.5} neckTo={shoulder} />
            {peak && <MuscleAccent p1={[86, 62]} p2={[96, 57]} color={accentColor} width={8} />}
            <Arm shoulder={shoulder} elbow={elbow} hand={hand} />
            <Nuobell x={hand[0] + (peak ? 2 : 0)} y={hand[1] + (peak ? -2 : 2)} rotate={peak ? -25 : 0} />
            {/* Amber elbow pin */}
            <circle cx={elbow[0]} cy={elbow[1]} r={3.2} fill="var(--amber)" />
            {!peak ? (
              <text x="64" y="77" fontSize="7.5" fill="var(--amber)" textAnchor="end" fontWeight="700">
                PINNED
              </text>
            ) : (
              <>
                <path
                  d="M 104 102 A 34 34 0 0 0 116 58"
                  fill="none"
                  stroke={accentColor}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  markerEnd={markerUrl}
                />
                <text x="122" y="88" fontSize="8" fill={accentColor} fontWeight="700">
                  PALMS UP
                </text>
              </>
            )}
          </g>
        );
      };
      return (
        <g>
          {renderCurl(0, false)}
          {renderCurl(184, true)}
        </g>
      );
    }

    case 'overhead-triceps-ext': {
      const renderOte = (tx: number, lockedOut: boolean) => {
        const hip: Pt = [86, 94];
        const shoulder: Pt = [86, 62];
        const headPt: Pt = [89, 48];
        const elbow: Pt = [81, 40];
        const hand: Pt = lockedOut ? [81, 22] : [64, 54];

        return (
          <g transform={`translate(${tx} 0)`}>
            <ChairProp x={66} y={96} w={34} />
            <Leg hip={hip} knee={[112, 98]} ankle={[114, 132]} footDir={1} far />
            <Leg hip={hip} knee={[110, 100]} ankle={[110, 132]} footDir={1} />
            <Arm shoulder={[90, 62]} elbow={[87, 41]} hand={lockedOut ? [86, 22] : [68, 54]} far />
            <TaperedTorso hip={hip} shoulder={shoulder} hipW={7} shoulderW={10} />
            <Head x={headPt[0]} y={headPt[1]} r={6} neckTo={shoulder} />
            {lockedOut && <MuscleAccent p1={[81, 52]} p2={[81, 41]} color={accentColor} width={7} />}
            <Arm shoulder={shoulder} elbow={elbow} hand={hand} />
            <Nuobell x={hand[0]} y={hand[1]} rotate={lockedOut ? 0 : 40} />
            {lockedOut ? (
              <>
                <path
                  d="M 55 48 A 28 28 0 0 1 70 22"
                  fill="none"
                  stroke={accentColor}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  markerEnd={markerUrl}
                />
                <text x="116" y="42" fontSize="8" fill={accentColor} fontWeight="700">
                  ELBOWS UP
                </text>
              </>
            ) : (
              <text x="48" y="40" fontSize="7.5" fill="var(--text-muted)" textAnchor="middle" fontWeight="700">
                STRETCH
              </text>
            )}
          </g>
        );
      };
      return (
        <g>
          {renderOte(0, false)}
          {renderOte(184, true)}
        </g>
      );
    }

    case 'lateral-raises': {
      const renderLat = (tx: number, raised: boolean) => {
        const cx = 88;
        const hipY = 82;
        const shoulderY = 46;
        const lShoulder: Pt = [cx - 11, shoulderY + 2];
        const rShoulder: Pt = [cx + 11, shoulderY + 2];
        const lElbow: Pt = raised ? [cx - 32, 48] : [cx - 16, 66];
        const lHand: Pt = raised ? [cx - 50, 48] : [cx - 18, 88];
        const rElbow: Pt = raised ? [cx + 32, 48] : [cx + 16, 66];
        const rHand: Pt = raised ? [cx + 50, 48] : [cx + 18, 88];

        return (
          <g transform={`translate(${tx} 0)`}>
            <GroundShadow cx={cx} rx={20} />
            <Leg hip={[cx - 6, hipY]} knee={[cx - 9, 108]} ankle={[cx - 12, 132]} footDir={-1} />
            <Leg hip={[cx + 6, hipY]} knee={[cx + 9, 108]} ankle={[cx + 12, 132]} footDir={1} />
            <FrontTorso cx={cx} shoulderY={shoulderY} hipY={hipY} shoulderW={22} waistW={13} />
            <Head x={cx} y={31} r={6.5} neckTo={[cx, shoulderY]} />
            {raised && (
              <>
                <MuscleAccent p1={[cx - 15, 48]} p2={[cx - 11, 56]} color={accentColor} width={7} />
                <MuscleAccent p1={[cx + 15, 48]} p2={[cx + 11, 56]} color={accentColor} width={7} />
              </>
            )}
            <Arm shoulder={lShoulder} elbow={lElbow} hand={lHand} />
            <Arm shoulder={rShoulder} elbow={rElbow} hand={rHand} />
            <Nuobell x={lHand[0] - (raised ? 3 : 0)} y={lHand[1]} view={raised ? 'vertical' : 'side'} />
            <Nuobell x={rHand[0] + (raised ? 3 : 0)} y={rHand[1]} view={raised ? 'vertical' : 'side'} />
            {raised && (
              <>
                <path
                  d="M 58 84 A 34 34 0 0 1 40 58"
                  fill="none"
                  stroke={accentColor}
                  strokeWidth={2}
                  strokeLinecap="round"
                  markerEnd={markerUrl}
                />
                <path
                  d="M 118 84 A 34 34 0 0 0 136 58"
                  fill="none"
                  stroke={accentColor}
                  strokeWidth={2}
                  strokeLinecap="round"
                  markerEnd={markerUrl}
                />
                <text x={cx} y={149} fontSize="7.5" fill={accentColor} textAnchor="middle" fontWeight="700">
                  NO SHRUG
                </text>
              </>
            )}
          </g>
        );
      };
      return (
        <g>
          {renderLat(0, false)}
          {renderLat(184, true)}
        </g>
      );
    }

    case 'weighted-db-crunches': {
      const renderCrunch = (tx: number, crunched: boolean) => {
        const hip: Pt = [90, 127];
        const knee: Pt = [122, 95];
        const ankle: Pt = [142, 130];
        const shoulder: Pt = crunched ? [60, 92] : [44, 124];
        const headPt: Pt = crunched ? [52, 76] : [29, 121];
        const elbow: Pt = crunched ? [70, 102] : [54, 114];
        const hand: Pt = crunched ? [68, 86] : [48, 106];

        return (
          <g transform={`translate(${tx} 0)`}>
            <FloorMat x={18} w={136} />
            <Leg hip={hip} knee={knee} ankle={ankle} footDir={1} far />
            <Leg hip={hip} knee={[124, 97]} ankle={[144, 130]} footDir={1} />
            {crunched ? (
              <>
                <MuscleAccent p1={[74, 118]} p2={[66, 104]} color={accentColor} width={8} />
                <path
                  d="M 90 127 Q 70 124 60 92"
                  fill="none"
                  stroke="var(--text)"
                  strokeWidth={11}
                  strokeLinecap="round"
                />
              </>
            ) : (
              <TaperedTorso hip={hip} shoulder={shoulder} hipW={7} shoulderW={9.5} />
            )}
            <Head x={headPt[0]} y={headPt[1]} r={6} neckTo={shoulder} />
            <Arm shoulder={shoulder} elbow={elbow} hand={hand} />
            <Nuobell x={hand[0]} y={hand[1]} rotate={crunched ? -25 : 0} />
            {crunched && (
              <>
                <path
                  d="M 42 114 A 34 34 0 0 1 56 64"
                  fill="none"
                  stroke={accentColor}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  markerEnd={markerUrl}
                />
                <text x="104" y="64" fontSize="8" fill={accentColor} fontWeight="700">
                  RIBS → PELVIS
                </text>
              </>
            )}
          </g>
        );
      };
      return (
        <g>
          {renderCrunch(0, false)}
          {renderCrunch(184, true)}
        </g>
      );
    }

    case 'bulgarian-split-squats': {
      const renderSplit = (tx: number, bottom: boolean) => {
        const hip: Pt = bottom ? [90, 96] : [92, 74];
        const shoulder: Pt = bottom ? [98, 62] : [94, 40];
        const headPt: Pt = bottom ? [100, 48] : [95, 26];
        const fKnee: Pt = bottom ? [124, 96] : [116, 104];
        const fAnkle: Pt = [122, 132];
        const rKnee: Pt = bottom ? [78, 122] : [70, 98];
        const rAnkle: Pt = [46, 91];
        const hand: Pt = [shoulder[0] + 4, shoulder[1] + 40];

        return (
          <g transform={`translate(${tx} 0)`}>
            <ChairProp x={22} y={92} w={36} />
            <GroundShadow cx={124} rx={14} />
            {/* Rear leg elevated on chair */}
            <Leg hip={hip} knee={rKnee} ankle={rAnkle} footPt={[42, 92]} far />
            <Arm shoulder={shoulder} elbow={[shoulder[0] + 2, shoulder[1] + 20]} hand={hand} far />
            {/* Front working leg */}
            {bottom && <MuscleAccent p1={hip} p2={fKnee} color={accentColor} width={9.5} />}
            <Leg hip={hip} knee={fKnee} ankle={fAnkle} footDir={1} />
            <TaperedTorso hip={hip} shoulder={shoulder} hipW={7} shoulderW={10} />
            <Head x={headPt[0]} y={headPt[1]} r={6} neckTo={shoulder} />
            <Arm shoulder={shoulder} elbow={[shoulder[0] + 1, shoulder[1] + 20]} hand={hand} />
            <Nuobell x={hand[0]} y={hand[1] + 2} />
            {bottom && (
              <>
                <path
                  d="M 142 62 L 138 104"
                  fill="none"
                  stroke={accentColor}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  markerEnd={markerUrl}
                />
                <text x="148" y="84" fontSize="8" fill={accentColor} fontWeight="700">
                  DOWN
                </text>
              </>
            )}
          </g>
        );
      };
      return (
        <g>
          {renderSplit(0, false)}
          {renderSplit(184, true)}
        </g>
      );
    }

    case 'close-grip-floor-press': {
      const renderPress = (tx: number, pressed: boolean) => {
        const hip: Pt = [90, 127];
        const shoulder: Pt = [44, 124];
        const headPt: Pt = [29, 120];
        const knee: Pt = [122, 95];
        const ankle: Pt = [142, 130];
        const elbow: Pt = pressed ? [54, 98] : [55, 128];
        const hand: Pt = pressed ? [54, 70] : [55, 102];

        return (
          <g transform={`translate(${tx} 0)`}>
            <FloorMat x={18} w={136} />
            <Leg hip={hip} knee={knee} ankle={ankle} footDir={1} far />
            <Leg hip={hip} knee={[124, 97]} ankle={[144, 130]} footDir={1} />
            <Arm shoulder={[42, 122]} elbow={[48, elbow[1]]} hand={[48, hand[1]]} far />
            <TaperedTorso hip={hip} shoulder={shoulder} hipW={7} shoulderW={9.5} />
            <Head x={headPt[0]} y={headPt[1]} r={6} neckTo={shoulder} />
            {pressed && <MuscleAccent p1={[48, 121]} p2={[54, 102]} color={accentColor} width={8} />}
            <Arm shoulder={shoulder} elbow={elbow} hand={hand} />
            <Nuobell x={hand[0]} y={hand[1] - 2} view="vertical" />
            {pressed && (
              <>
                <path
                  d="M 74 104 L 74 68"
                  fill="none"
                  stroke={accentColor}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  markerEnd={markerUrl}
                />
                <text x="84" y="82" fontSize="8" fill={accentColor} fontWeight="700">
                  DBs TOUCHING
                </text>
              </>
            )}
          </g>
        );
      };
      return (
        <g>
          {renderPress(0, false)}
          {renderPress(184, true)}
        </g>
      );
    }

    case 'table-inverted-rows': {
      const elevated = level >= 3;
      const straight = level >= 2;
      const paused = level === 4;
      const weighted = level >= 5;

      const renderTableRow = (tx: number, pulled: boolean) => {
        const shoulder: Pt = pulled ? [116, 70] : [116, 102];
        const headPt: Pt = pulled ? [132, 66] : [132, 98];
        const gripPt: Pt = [110, 54];
        const elbow: Pt = pulled ? [120, 88] : [112, 78];

        const hip: Pt = elevated
          ? pulled
            ? [72, 82]
            : [76, 96]
          : straight
          ? pulled
            ? [76, 98]
            : [76, 114]
          : pulled
          ? [78, 100]
          : [78, 116];

        const ankle: Pt = elevated ? [38, 90] : straight ? [34, 132] : [42, 132];
        const knee: Pt = elevated
          ? pulled
            ? [55, 86]
            : [57, 93]
          : straight
          ? [55, 118]
          : [54, 96];

        return (
          <g transform={`translate(${tx} 0)`}>
            <TableProp x={102} y={48} w={54} legX={148} />
            {elevated && <ChairProp x={18} y={92} w={34} />}
            <Leg hip={hip} knee={knee} ankle={ankle} footPt={elevated ? [34, 92] : undefined} footDir={-1} far />
            <Arm shoulder={shoulder} elbow={[elbow[0] - 5, elbow[1]]} hand={[gripPt[0] - 4, gripPt[1]]} far />
            <Leg hip={hip} knee={knee} ankle={ankle} footPt={elevated ? [34, 92] : undefined} footDir={-1} />
            {pulled && <MuscleAccent p1={hip} p2={shoulder} color={accentColor} width={9.5} />}
            <TaperedTorso hip={hip} shoulder={shoulder} hipW={6.5} shoulderW={10} />
            {weighted && (
              <BackpackProp
                x={(hip[0] + shoulder[0]) / 2}
                y={(hip[1] + shoulder[1]) / 2 - 7}
                rotate={pulled ? -14 : -4}
              />
            )}
            <Head x={headPt[0]} y={headPt[1]} r={6} neckTo={shoulder} />
            <Arm shoulder={shoulder} elbow={elbow} hand={gripPt} />
            {pulled && (
              <>
                <path
                  d="M 134 108 L 122 80"
                  fill="none"
                  stroke={accentColor}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  markerEnd={markerUrl}
                />
                <text x="112" y="122" fontSize="8" fill={paused ? 'var(--amber)' : accentColor} textAnchor="middle" fontWeight="700">
                  {paused ? '2s HOLD' : 'CHEST UP'}
                </text>
              </>
            )}
          </g>
        );
      };
      return (
        <g>
          {renderTableRow(0, false)}
          {renderTableRow(184, true)}
        </g>
      );
    }

    case 'half-kneeling-ohp': {
      const renderOhp = (tx: number, locked: boolean) => {
        const hip: Pt = [84, 96];
        const shoulder: Pt = [84, 62];
        const headPt: Pt = [85, 47];
        const elbow: Pt = locked ? [84, 40] : [100, 74];
        const hand: Pt = locked ? [84, 22] : [103, 57];

        return (
          <g transform={`translate(${tx} 0)`}>
            <FloorMat x={44} w={84} />
            {/* Front leg planted 90° */}
            <Leg hip={hip} knee={[114, 98]} ankle={[114, 132]} footDir={1} />
            {/* Rear leg kneeling */}
            <Leg hip={hip} knee={[78, 129]} ankle={[56, 130]} footPt={[52, 132]} far />
            <Arm shoulder={[82, 64]} elbow={[74, 82]} hand={[76, 98]} far />
            {!locked && <MuscleAccent p1={[80, 96]} p2={[88, 96]} color="var(--amber)" width={8} />}
            <TaperedTorso hip={hip} shoulder={shoulder} hipW={7} shoulderW={10} />
            <Head x={headPt[0]} y={headPt[1]} r={6} neckTo={shoulder} />
            {locked && <MuscleAccent p1={[86, 60]} p2={[86, 44]} color={accentColor} width={7} />}
            <Arm shoulder={shoulder} elbow={elbow} hand={hand} />
            <Nuobell x={hand[0]} y={hand[1] - 2} />
            {!locked ? (
              <text x="58" y="100" fontSize="7.5" fill="var(--amber)" textAnchor="end" fontWeight="700">
                GLUTE TIGHT
              </text>
            ) : (
              <>
                <path
                  d="M 108 56 L 104 22"
                  fill="none"
                  stroke={accentColor}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  markerEnd={markerUrl}
                />
                <text x="114" y="42" fontSize="8" fill={accentColor} fontWeight="700">
                  LOCKOUT
                </text>
              </>
            )}
          </g>
        );
      };
      return (
        <g>
          {renderOhp(0, false)}
          {renderOhp(184, true)}
        </g>
      );
    }

    case 'hammer-curls': {
      const renderHammer = (tx: number, peak: boolean) => {
        const hip: Pt = [82, 82];
        const shoulder: Pt = [82, 44];
        const headPt: Pt = [83, 29];
        const elbow: Pt = [82, 74];
        const hand: Pt = peak ? [107, 50] : [86, 102];

        return (
          <g transform={`translate(${tx} 0)`}>
            <GroundShadow cx={82} rx={16} />
            <Leg hip={[80, 82]} knee={[78, 108]} ankle={[78, 132]} footDir={1} far />
            <Leg hip={hip} knee={[84, 108]} ankle={[84, 132]} footDir={1} />
            <Arm shoulder={shoulder} elbow={[77, 74]} hand={peak ? [96, 54] : [78, 102]} far />
            <TaperedTorso hip={hip} shoulder={shoulder} hipW={7} shoulderW={10.5} />
            <Head x={headPt[0]} y={headPt[1]} r={6.5} neckTo={shoulder} />
            {peak && <MuscleAccent p1={[86, 64]} p2={[98, 56]} color={accentColor} width={8} />}
            <Arm shoulder={shoulder} elbow={elbow} hand={hand} />
            <Nuobell x={hand[0] + (peak ? 2 : 0)} y={hand[1]} view="vertical" rotate={peak ? -22 : 0} />
            <circle cx={elbow[0]} cy={elbow[1]} r={3.2} fill="var(--amber)" />
            {peak && (
              <>
                <path
                  d="M 104 102 A 34 34 0 0 0 116 58"
                  fill="none"
                  stroke={accentColor}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  markerEnd={markerUrl}
                />
                <text x="122" y="88" fontSize="8" fill={accentColor} fontWeight="700">
                  THUMBS UP
                </text>
              </>
            )}
          </g>
        );
      };
      return (
        <g>
          {renderHammer(0, false)}
          {renderHammer(184, true)}
        </g>
      );
    }

    case 'reverse-crunches': {
      const dragonFlag = level >= 4;
      const straight = level >= 2;

      const renderReverse = (tx: number, secondPhase: boolean) => {
        return (
          <g transform={`translate(${tx} 0)`}>
            <FloorMat x={32} w={128} />
            <TableProp x={16} y={42} w={30} legX={40} />
            <Head x={62} y={122} r={5.8} />
            <Arm shoulder={[68, 126]} elbow={[56, 114]} hand={[40, 114]} />

            {dragonFlag ? (
              <>
                {/* Dragon Flag: Left = stacked high, Right = 4-5s rigid lower */}
                {(() => {
                  const shoulder: Pt = [70, 126];
                  const hip: Pt = secondPhase ? [112, 110] : [96, 86];
                  const knee: Pt =
                    level === 4
                      ? secondPhase
                        ? [128, 98]
                        : [110, 74]
                      : secondPhase
                      ? [132, 102]
                      : [110, 62];
                  const ankle: Pt =
                    level === 4
                      ? secondPhase
                        ? [134, 114]
                        : [118, 90]
                      : secondPhase
                      ? [148, 94]
                      : [122, 42];
                  return (
                    <>
                      <MuscleAccent p1={shoulder} p2={hip} color={accentColor} width={8.5} />
                      <TaperedTorso hip={hip} shoulder={shoulder} hipW={6.5} shoulderW={9} />
                      <Leg hip={hip} knee={knee} ankle={ankle} footDir={1} far />
                      <Leg hip={hip} knee={knee} ankle={ankle} footDir={1} />
                      {secondPhase && (
                        <>
                          <path
                            d="M 134 54 A 52 52 0 0 1 152 88"
                            fill="none"
                            stroke={accentColor}
                            strokeWidth={2.2}
                            strokeLinecap="round"
                            markerEnd={markerUrl}
                          />
                          <text x="142" y="46" fontSize="8" fill={accentColor} textAnchor="middle" fontWeight="700">
                            4–5s LOWER
                          </text>
                        </>
                      )}
                    </>
                  );
                })()}
              </>
            ) : (
              <>
                {/* Standard / Straight / Eccentric Reverse Crunch */}
                {(() => {
                  const shoulder: Pt = [70, 126];
                  const hip: Pt = secondPhase ? [110, 116] : [108, 127];
                  const knee: Pt = secondPhase
                    ? straight
                      ? [102, 86]
                      : [92, 92]
                    : straight
                    ? [132, 121]
                    : [128, 104];
                  const ankle: Pt = secondPhase
                    ? straight
                      ? [94, 58]
                      : [108, 86]
                    : straight
                    ? [154, 115]
                    : [148, 112];
                  return (
                    <>
                      {secondPhase && <MuscleAccent p1={[94, 124]} p2={hip} color={accentColor} width={8} />}
                      <TaperedTorso hip={hip} shoulder={shoulder} hipW={6.5} shoulderW={9} />
                      <Leg hip={hip} knee={knee} ankle={ankle} footDir={1} far />
                      <Leg hip={hip} knee={knee} ankle={ankle} footDir={1} />
                      {secondPhase && (
                        <>
                          <path
                            d="M 142 102 A 42 42 0 0 0 112 58"
                            fill="none"
                            stroke={accentColor}
                            strokeWidth={2.2}
                            strokeLinecap="round"
                            markerEnd={markerUrl}
                          />
                          <text x="136" y="54" fontSize="8" fill={accentColor} textAnchor="middle" fontWeight="700">
                            {level === 3 ? '4s LOWER' : 'CURL UP'}
                          </text>
                        </>
                      )}
                    </>
                  );
                })()}
              </>
            )}
          </g>
        );
      };
      return (
        <g>
          {renderReverse(0, false)}
          {renderReverse(184, true)}
        </g>
      );
    }

    case 'dumbbell-rdls': {
      const renderRdl = (tx: number, hinged: boolean) => {
        const hip: Pt = hinged ? [64, 78] : [82, 78];
        const shoulder: Pt = hinged ? [114, 62] : [82, 42];
        const headPt: Pt = hinged ? [129, 57] : [84, 27];
        const knee: Pt = hinged ? [78, 105] : [83, 105];
        const ankle: Pt = [82, 132];
        const hand: Pt = hinged ? [98, 106] : [88, 78];

        return (
          <g transform={`translate(${tx} 0)`}>
            <GroundShadow cx={82} rx={16} />
            <Leg hip={hip} knee={[knee[0] + 4, knee[1]]} ankle={[ankle[0] + 4, ankle[1]]} footDir={1} far />
            <Arm shoulder={shoulder} elbow={[shoulder[0] - 6, shoulder[1] + 20]} hand={[hand[0] + 5, hand[1]]} far />
            {hinged && <MuscleAccent p1={hip} p2={knee} color={accentColor} width={9.5} />}
            <Leg hip={hip} knee={knee} ankle={ankle} footDir={1} />
            <TaperedTorso hip={hip} shoulder={shoulder} hipW={7} shoulderW={10.5} />
            <Head x={headPt[0]} y={headPt[1]} r={6.2} neckTo={shoulder} />
            <Arm shoulder={shoulder} elbow={[shoulder[0] - 7, shoulder[1] + 21]} hand={hand} />
            <Nuobell x={hand[0]} y={hand[1] + 2} view="end" />
            {hinged && (
              <>
                <path
                  d="M 80 62 L 46 62"
                  fill="none"
                  stroke={accentColor}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  markerEnd={markerUrl}
                />
                <text x="56" y="52" fontSize="8" fill={accentColor} textAnchor="middle" fontWeight="700">
                  HIPS BACK
                </text>
              </>
            )}
          </g>
        );
      };
      return (
        <g>
          {renderRdl(0, false)}
          {renderRdl(184, true)}
        </g>
      );
    }

    case 'close-grip-push-ups': {
      const elevated = level >= 2;
      const deficit = level === 3;
      const paused = level === 4;
      const weighted = level >= 5;
      const handY = deficit ? 123 : 132;

      const renderClosePush = (tx: number, bottom: boolean) => {
        const ankle: Pt = elevated ? [46, 90] : [42, 130];
        const knee: Pt = elevated
          ? bottom
            ? [73, 98]
            : [73, 87]
          : bottom
          ? [70, 125]
          : [70, 116];
        const hip: Pt = elevated
          ? bottom
            ? [92, 104]
            : [90, 85]
          : bottom
          ? [88, 122]
          : [88, 107];
        const shoulder: Pt = elevated
          ? bottom
            ? [126, 114]
            : [126, 82]
          : bottom
          ? [126, 115]
          : [126, 86];
        const hand: Pt = [128, handY];
        // Elbows tucked straight back toward hips
        const elbow: Pt = bottom ? [102, 110] : [126, 109];
        const headPt: Pt = [shoulder[0] + 15, shoulder[1] - 3];

        return (
          <g transform={`translate(${tx} 0)`}>
            {elevated && <ChairProp x={22} y={92} w={36} />}
            {deficit && (
              <rect
                x={120}
                y={124}
                width={16}
                height={11.5}
                rx={2.5}
                fill="var(--surface-muted)"
                stroke="var(--text-muted)"
                strokeWidth={1.3}
              />
            )}
            <Leg hip={hip} knee={knee} ankle={ankle} footPt={elevated ? [44, 92] : [39, 132]} far />
            <Leg hip={hip} knee={knee} ankle={ankle} footPt={elevated ? [44, 92] : [39, 132]} />
            <Arm shoulder={shoulder} elbow={[elbow[0] - 4, elbow[1]]} hand={[hand[0] - 4, hand[1]]} far />
            <TaperedTorso hip={hip} shoulder={shoulder} hipW={6.5} shoulderW={10} />
            {weighted && (
              <BackpackProp x={(hip[0] + shoulder[0]) / 2 - 2} y={(hip[1] + shoulder[1]) / 2 - 7} rotate={bottom ? 24 : -4} />
            )}
            <Head x={headPt[0]} y={headPt[1]} r={6} neckTo={shoulder} />
            {bottom && <MuscleAccent p1={shoulder} p2={elbow} color={accentColor} width={7} />}
            <Arm shoulder={shoulder} elbow={elbow} hand={hand} />
            {bottom && (
              <>
                <path
                  d="M 149 82 L 149 114"
                  fill="none"
                  stroke={accentColor}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  markerEnd={markerUrl}
                />
                <text x="116" y="68" fontSize="8" fill={paused ? 'var(--amber)' : accentColor} textAnchor="middle" fontWeight="700">
                  {paused ? '2s · TUCKED' : 'ELBOWS TUCKED'}
                </text>
              </>
            )}
          </g>
        );
      };

      return (
        <g>
          {renderClosePush(0, false)}
          {renderClosePush(184, true)}
        </g>
      );
    }

    case 'rear-delt-flies': {
      const renderFly = (tx: number, wide: boolean) => {
        const hip: Pt = [60, 82];
        const shoulder: Pt = [104, 56];
        const headPt: Pt = [119, 50];
        const knee: Pt = [64, 108];
        const ankle: Pt = [64, 132];
        const elbow: Pt = wide ? [122, 54] : [104, 80];
        const hand: Pt = wide ? [142, 58] : [104, 104];

        return (
          <g transform={`translate(${tx} 0)`}>
            <GroundShadow cx={68} rx={16} />
            <Leg hip={hip} knee={[knee[0] + 6, knee[1]]} ankle={[ankle[0] + 6, ankle[1]]} footDir={1} far />
            <Arm shoulder={shoulder} elbow={[elbow[0] - 4, elbow[1] - 3]} hand={[hand[0] - 5, hand[1] - 3]} far />
            <Leg hip={hip} knee={knee} ankle={ankle} footDir={1} />
            {wide && <MuscleAccent p1={[96, 58]} p2={[108, 55]} color={accentColor} width={8} />}
            <TaperedTorso hip={hip} shoulder={shoulder} hipW={7} shoulderW={10.5} />
            <Head x={headPt[0]} y={headPt[1]} r={6} neckTo={shoulder} />
            <Arm shoulder={shoulder} elbow={elbow} hand={hand} />
            <Nuobell x={hand[0] + (wide ? 3 : 0)} y={hand[1] + (wide ? 0 : 2)} view={wide ? 'vertical' : 'side'} />
            {wide && (
              <>
                <path
                  d="M 114 102 A 36 36 0 0 0 142 70"
                  fill="none"
                  stroke={accentColor}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  markerEnd={markerUrl}
                />
                <text x="128" y="34" fontSize="8" fill={accentColor} textAnchor="middle" fontWeight="700">
                  SWEEP WIDE
                </text>
              </>
            )}
          </g>
        );
      };
      return (
        <g>
          {renderFly(0, false)}
          {renderFly(184, true)}
        </g>
      );
    }

    case 'leaning-lateral-raise': {
      const renderLean = (tx: number, raised: boolean) => {
        const ankle: Pt = [52, 132];
        const knee: Pt = [60, 108];
        const hip: Pt = [72, 82];
        const shoulder: Pt = [86, 46];
        const headPt: Pt = [91, 32];
        const postX = 36;
        const elbow: Pt = raised ? [112, 46] : [89, 68];
        const hand: Pt = raised ? [136, 46] : [90, 90];

        return (
          <g transform={`translate(${tx} 0)`}>
            {/* Doorframe / post */}
            <line x1={postX} y1={24} x2={postX} y2={136} stroke="var(--text-muted)" strokeWidth={3} strokeLinecap="round" />
            <GroundShadow cx={56} rx={14} />
            <Leg hip={hip} knee={[knee[0] + 4, knee[1]]} ankle={[ankle[0] + 6, ankle[1]]} footDir={1} far />
            <Arm shoulder={shoulder} elbow={[60, 50]} hand={[postX, 54]} far />
            <Leg hip={hip} knee={knee} ankle={ankle} footDir={1} />
            <TaperedTorso hip={hip} shoulder={shoulder} hipW={7} shoulderW={10.5} />
            <Head x={headPt[0]} y={headPt[1]} r={6} neckTo={shoulder} />
            {raised && <MuscleAccent p1={[86, 46]} p2={[96, 46]} color={accentColor} width={7} />}
            <Arm shoulder={shoulder} elbow={elbow} hand={hand} />
            <Nuobell x={hand[0] + (raised ? 3 : 0)} y={hand[1]} view={raised ? 'vertical' : 'side'} />
            {raised && (
              <>
                <path
                  d="M 102 88 A 38 38 0 0 0 136 58"
                  fill="none"
                  stroke={accentColor}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  markerEnd={markerUrl}
                />
                <text x="132" y="96" fontSize="8" fill={accentColor} textAnchor="middle" fontWeight="700">
                  LEAN &amp; SWEEP
                </text>
              </>
            )}
          </g>
        );
      };
      return (
        <g>
          {renderLean(0, false)}
          {renderLean(184, true)}
        </g>
      );
    }

    default:
      return null;
  }
}
