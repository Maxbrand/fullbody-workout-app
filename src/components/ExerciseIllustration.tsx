import React from 'react';

interface ExerciseIllustrationProps {
  exerciseId: string;
  level?: number;
  compact?: boolean;
}

interface DiagramMeta {
  title: string;
  caption: string;
}

function getDiagramMeta(exerciseId: string, level: number): DiagramMeta {
  switch (exerciseId) {
    case 'feet-elevated-push-ups':
      if (level >= 5) {
        return {
          title: 'Feet-Elevated Pike Push-up Form',
          caption: 'Hips stacked high over shoulders · press nose forward & up',
        };
      }
      if (level === 2) {
        return {
          title: 'Deficit Feet-Elevated Push-up Form',
          caption: 'Hands on DBs for extra depth · 45° elbows · straight plank',
        };
      }
      if (level === 3) {
        return {
          title: 'Paused Feet-Elevated Push-up Form',
          caption: '2s pause at chest bottom · straight plank · drive through palms',
        };
      }
      if (level === 4) {
        return {
          title: 'Weighted Feet-Elevated Push-up Form',
          caption: 'Loaded backpack · feet elevated · brace core',
        };
      }
      return {
        title: 'Feet-Elevated Push-up Form',
        caption: 'Feet on chair · elbows 45° · lower chest toward floor',
      };

    case 'single-arm-db-row':
      return {
        title: 'Lat-Style Single-Arm Dumbbell Row Form',
        caption: 'Flat back · pull elbow back toward hip, not straight up to chest',
      };

    case 'overhead-triceps-ext':
      return {
        title: 'Overhead Dumbbell Triceps Extension Form',
        caption: '1 DB both hands · elbows pointed up & close · deep behind-head stretch',
      };

    case 'close-grip-floor-press':
      return {
        title: 'Close-Grip Dumbbell Floor Press Form',
        caption: 'On floor · DBs touching, palms inward · elbows stop gently on floor',
      };

    case 'rear-delt-flies':
      return {
        title: 'Bent-Over Rear-Delt Fly Form',
        caption: 'Hinge 45° · soft elbows · sweep DBs wide out to rear shoulder height',
      };

    case 'leaning-lateral-raise':
      return {
        title: 'Leaning Single-Arm Lateral Raise Form',
        caption: 'Brace doorframe · lean ~20° away · sweep DB out to shoulder line',
      };

    case 'bulgarian-split-squats':
      return {
        title: 'Bulgarian Split Squat Form',
        caption: 'Rear foot on bench · drop back knee down & slightly back',
      };

    case 'db-bicep-curls':
      return {
        title: 'Supinated Dumbbell Curl Form',
        caption: 'Elbows pinned at ribs · curl up with palms up · 3s lower',
      };

    case 'lateral-raises':
      return {
        title: 'Dumbbell Lateral Raise Form',
        caption: 'Slight lean · sweep bells out in Y-arc to shoulder height',
      };

    case 'weighted-db-crunches':
      return {
        title: 'Weighted Dumbbell Crunch Form',
        caption: 'Dumbbell at chest · curl ribs toward pelvis · 1s peak squeeze',
      };

    case 'table-inverted-rows':
      if (level >= 5) {
        return {
          title: 'Table Rows (Feet Up + Backpack) Form',
          caption: 'Feet on chair + loaded backpack · pull sternum cleanly to table edge',
        };
      }
      if (level === 4) {
        return {
          title: 'Table Rows (Feet Up + 2s Hold) Form',
          caption: 'Feet on chair · pull sternum to edge · pause 2s at top',
        };
      }
      if (level === 3) {
        return {
          title: 'Table Rows (Feet on Chair) Form',
          caption: 'Body horizontal under sturdy table · pull chest cleanly to edge',
        };
      }
      if (level === 2) {
        return {
          title: 'Table Rows (Legs Straight) Form',
          caption: 'Heels out straight · squeeze glutes · pull chest to table edge',
        };
      }
      return {
        title: 'Table Rows (Knees Bent) Form',
        caption: 'Grip sturdy table edge · knees bent 90° · pull chest to edge',
      };

    case 'close-grip-push-ups':
      if (level === 2) {
        return {
          title: 'Feet-Elevated Close-Grip Push-up Form',
          caption: 'Feet on chair · narrow hands · elbows tucked to ribs',
        };
      }
      if (level === 3) {
        return {
          title: 'Deficit Close-Grip Push-up Form',
          caption: 'Narrow Nuobell handles + feet up · deep stretch, elbows tucked',
        };
      }
      if (level === 4) {
        return {
          title: 'Paused Feet-Elevated Close-Grip Push-up Form',
          caption: '2s bottom pause · narrow grip · elbows tucked tight',
        };
      }
      if (level >= 5) {
        return {
          title: 'Weighted Close-Grip Push-up Form',
          caption: 'Loaded backpack · feet elevated · narrow triceps press',
        };
      }
      return {
        title: 'Close-Grip Push-up Form',
        caption: 'Hands inside shoulder width · elbows tucked tight to ribs',
      };

    case 'half-kneeling-ohp':
      return {
        title: 'Half-Kneeling Overhead Press Form',
        caption: 'Squeeze rear glute · press DBs up & slightly back overhead',
      };

    case 'dumbbell-rdls':
      return {
        title: 'Dumbbell Romanian Deadlift Form',
        caption: 'Soft knees · push hips straight back · DBs graze shins',
      };

    case 'hammer-curls':
      return {
        title: 'Standing Hammer Curl Form',
        caption: 'Neutral palms facing inward · elbows pinned · smooth 3s lower',
      };

    case 'reverse-crunches':
      if (level >= 4) {
        return {
          title: level === 5 ? 'Full Dragon Flag Negative Form' : 'Tucked Dragon Flag Negative Form',
          caption: 'Grip table leg overhead · lower straight hips slowly (4-5s)',
        };
      }
      if (level === 3) {
        return {
          title: 'Slow-Eccentric Leg Lowering Form',
          caption: 'Grip table leg · curl pelvis up · 4s slow lower, low back flat',
        };
      }
      return {
        title: 'Table-Anchor Reverse Crunch Form',
        caption:
          level === 2
            ? 'Grip table leg · lift straight legs & curl tailbone off floor'
            : 'Grip table leg · curl knees & tailbone off floor toward ribs',
      };

    default:
      return {
        title: 'Exercise Form Diagram',
        caption: 'Controlled range of motion with braced core',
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

  return (
    <div className={`illustration-frame${compact ? ' is-compact' : ''}`}>
      <svg
        viewBox="0 0 280 148"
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
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="var(--session-a)" />
          </marker>
          <marker
            id={`arrow-b-${uid}`}
            viewBox="0 0 10 10"
            refX="7.5"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="var(--session-b)" />
          </marker>
          <marker
            id={`arrow-amber-${uid}`}
            viewBox="0 0 10 10"
            refX="7.5"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="var(--amber)" />
          </marker>
        </defs>

        {/* Ground line */}
        <line
          x1="14"
          y1="130"
          x2="266"
          y2="130"
          stroke="var(--border)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        {renderExerciseScene(exerciseId, level, uid)}
      </svg>
      <div className="illustration-caption">{meta.caption}</div>
    </div>
  );
};

function Dumbbell({ x, y, rotate = 0 }: { x: number; y: number; rotate?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <line x1="-8" y1="0" x2="8" y2="0" stroke="var(--text)" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="-11" y="-5" width="4.5" height="10" rx="1.5" fill="var(--text)" />
      <rect x="6.5" y="-5" width="4.5" height="10" rx="1.5" fill="var(--text)" />
    </g>
  );
}

function renderExerciseScene(exerciseId: string, level: number, uid: string) {
  switch (exerciseId) {
    case 'feet-elevated-push-ups': {
      // Elevated chair/bench on left
      const chair = (
        <g stroke="var(--text-muted)" strokeWidth="2" fill="none">
          <rect x="26" y="92" width="44" height="6" rx="2" fill="var(--border)" stroke="none" />
          <line x1="31" y1="98" x2="31" y2="130" />
          <line x1="65" y1="98" x2="65" y2="130" />
        </g>
      );

      if (level >= 5) {
        // Pike push-up: hips high over hands
        return (
          <g>
            {chair}
            {/* Dashed top/bottom ghost */}
            <path
              d="M 52 91 L 128 36 L 178 106"
              fill="none"
              stroke="var(--text-muted)"
              strokeWidth="2"
              strokeDasharray="4 4"
              opacity="0.45"
            />
            {/* Body in pike (inverted V) */}
            <polyline
              points="52,91 124,42 174,98 182,130"
              fill="none"
              stroke="var(--text)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="192" cy="108" r="8" fill="none" stroke="var(--text)" strokeWidth="3" />
            {/* Motion arrow angled forward/down */}
            <path
              d="M 205 90 L 222 117"
              fill="none"
              stroke="var(--session-a)"
              strokeWidth="2.5"
              strokeLinecap="round"
              markerEnd={`url(#arrow-a-${uid})`}
              markerStart={`url(#arrow-a-${uid})`}
            />
            <text x="128" y="25" fontSize="9.5" fill="var(--text-muted)" textAnchor="middle" fontWeight="600">
              PIKE HIPS HIGH
            </text>
          </g>
        );
      }

      const handY = level === 2 ? 121 : 130;
      return (
        <g>
          {chair}
          {/* Deficit blocks for Level 2 */}
          {level === 2 && (
            <g fill="var(--text-muted)">
              <rect x="178" y="121" width="16" height="9" rx="2" />
            </g>
          )}
          {/* Dashed bottom position */}
          <line
            x1="54"
            y1="91"
            x2="184"
            y2="112"
            stroke="var(--text-muted)"
            strokeWidth="2.5"
            strokeDasharray="4 4"
            opacity="0.45"
            strokeLinecap="round"
          />
          {/* Solid top plank position */}
          <line
            x1="54"
            y1="91"
            x2="188"
            y2="84"
            stroke="var(--text)"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          {/* Arms */}
          <polyline
            points={`182,84 186,${handY}`}
            fill="none"
            stroke="var(--text)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          {/* Head */}
          <circle cx="204" cy="79" r="8" fill="none" stroke="var(--text)" strokeWidth="3" />
          {/* Weighted backpack on Level 4 */}
          {level === 4 && (
            <rect
              x="128"
              y="72"
              width="34"
              height="12"
              rx="4"
              fill="var(--amber)"
              opacity="0.85"
            />
          )}
          {/* Vertical press arrow */}
          <path
            d="M 226 76 L 226 116"
            fill="none"
            stroke="var(--session-a)"
            strokeWidth="2.5"
            strokeLinecap="round"
            markerStart={`url(#arrow-a-${uid})`}
            markerEnd={`url(#arrow-a-${uid})`}
          />
          {level === 3 && (
            <text x="234" y="100" fontSize="9.5" fill="var(--amber)" fontWeight="700">
              2s
            </text>
          )}
          <text x="48" y="82" fontSize="9" fill="var(--text-muted)" textAnchor="middle" fontWeight="600">
            FEET UP
          </text>
        </g>
      );
    }

    case 'single-arm-db-row': {
      return (
        <g>
          {/* Bench */}
          <rect x="44" y="92" width="108" height="7" rx="2" fill="var(--border)" />
          <line x1="54" y1="99" x2="54" y2="130" stroke="var(--text-muted)" strokeWidth="2" />
          <line x1="142" y1="99" x2="142" y2="130" stroke="var(--text-muted)" strokeWidth="2" />

          {/* Standing leg */}
          <line x1="88" y1="74" x2="72" y2="130" stroke="var(--text)" strokeWidth="4" strokeLinecap="round" />
          {/* Kneeling leg on bench */}
          <polyline points="92,72 104,91 74,91" fill="none" stroke="var(--text)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.65" />
          {/* Flat torso */}
          <line x1="90" y1="72" x2="162" y2="62" stroke="var(--text)" strokeWidth="4.5" strokeLinecap="round" />
          {/* Bracing hand on bench */}
          <line x1="158" y1="63" x2="142" y2="91" stroke="var(--text)" strokeWidth="3.5" strokeLinecap="round" opacity="0.7" />
          {/* Head */}
          <circle cx="176" cy="57" r="8" fill="none" stroke="var(--text)" strokeWidth="3" />

          {/* Dashed bottom hang arm + DB */}
          <line x1="156" y1="64" x2="156" y2="108" stroke="var(--text-muted)" strokeWidth="2.5" strokeDasharray="4 4" opacity="0.5" />
          <g opacity="0.45">
            <Dumbbell x={156} y={113} rotate={0} />
          </g>

          {/* Rowed top arm sweeping toward hip */}
          <polyline points="156,64 128,48 118,74" fill="none" stroke="var(--text)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <Dumbbell x={118} y={79} rotate={-8} />

          {/* Curved sweep arrow to hip */}
          <path
            d="M 170 112 Q 186 86 135 76"
            fill="none"
            stroke="var(--session-a)"
            strokeWidth="2.5"
            strokeLinecap="round"
            markerEnd={`url(#arrow-a-${uid})`}
          />
          <text x="195" y="94" fontSize="9.5" fill="var(--session-a)" fontWeight="700">
            ELBOW TO HIP
          </text>
          <text x="195" y="106" fontSize="8.5" fill="var(--text-muted)" fontWeight="600">
            NOT TO CHEST
          </text>
        </g>
      );
    }

    case 'overhead-triceps-ext': {
      return (
        <g>
          {/* Seated/standing upright torso & head */}
          <line x1="120" y1="88" x2="116" y2="130" stroke="var(--text)" strokeWidth="4" strokeLinecap="round" />
          <line x1="126" y1="88" x2="132" y2="130" stroke="var(--text)" strokeWidth="4" strokeLinecap="round" />
          <line x1="123" y1="88" x2="123" y2="48" stroke="var(--text)" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="127" cy="35" r="7.5" fill="none" stroke="var(--text)" strokeWidth="3" />

          {/* Upper arm pointed vertically overhead (pinned) */}
          <line x1="120" y1="50" x2="116" y2="20" stroke="var(--text)" strokeWidth="3.5" strokeLinecap="round" />

          {/* Dashed behind-head stretch forearm + DB */}
          <line x1="116" y1="20" x2="94" y2="44" stroke="var(--text-muted)" strokeWidth="2.5" strokeDasharray="4 4" opacity="0.5" />
          <g opacity="0.45">
            <Dumbbell x={90} y={48} rotate={45} />
          </g>

          {/* Locked out overhead extension */}
          <line x1="116" y1="20" x2="116" y2="6" stroke="var(--text)" strokeWidth="3.5" strokeLinecap="round" />
          <Dumbbell x={116} y={4} rotate={0} />

          {/* Extension arc arrow */}
          <path
            d="M 80 44 A 38 38 0 0 1 102 10"
            fill="none"
            stroke="var(--session-a)"
            strokeWidth="2.5"
            strokeLinecap="round"
            markerEnd={`url(#arrow-a-${uid})`}
          />
          <text x="150" y="24" fontSize="9.5" fill="var(--session-a)" fontWeight="700">
            ELBOWS UP
          </text>
          <text x="150" y="36" fontSize="8.5" fill="var(--text-muted)" fontWeight="600">
            FULL STRETCH
          </text>
        </g>
      );
    }

    case 'leaning-lateral-raise': {
      return (
        <g>
          {/* Doorframe/post anchor on left */}
          <line x1="72" y1="22" x2="72" y2="130" stroke="var(--text-muted)" strokeWidth="3" />
          {/* Leaning body angled away */}
          <line x1="88" y1="130" x2="124" y2="82" stroke="var(--text)" strokeWidth="4" strokeLinecap="round" />
          <line x1="124" y1="82" x2="146" y2="44" stroke="var(--text)" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="152" cy="30" r="7.5" fill="none" stroke="var(--text)" strokeWidth="3" />
          {/* Anchoring arm holding post */}
          <line x1="142" y1="48" x2="72" y2="56" stroke="var(--text)" strokeWidth="3.2" strokeLinecap="round" opacity="0.7" />
          {/* Dashed bottom arm */}
          <line x1="148" y1="48" x2="150" y2="88" stroke="var(--text-muted)" strokeWidth="2.5" strokeDasharray="4 4" opacity="0.45" />
          {/* Raised sweeping arm */}
          <line x1="148" y1="48" x2="196" y2="38" stroke="var(--text)" strokeWidth="3.5" strokeLinecap="round" />
          <Dumbbell x={202} y={37} rotate={75} />

          <path
            d="M 164 88 A 48 48 0 0 0 198 48"
            fill="none"
            stroke="var(--session-a)"
            strokeWidth="2.5"
            strokeLinecap="round"
            markerEnd={`url(#arrow-a-${uid})`}
          />
          <text x="206" y="76" fontSize="9.5" fill="var(--session-a)" fontWeight="700">
            LEAN &amp; SWEEP
          </text>
        </g>
      );
    }

    case 'bulgarian-split-squats': {
      return (
        <g>
          {/* Rear bench */}
          <rect x="40" y="94" width="44" height="6" rx="2" fill="var(--border)" />
          <line x1="46" y1="100" x2="46" y2="130" stroke="var(--text-muted)" strokeWidth="2" />
          <line x1="78" y1="100" x2="78" y2="130" stroke="var(--text-muted)" strokeWidth="2" />

          {/* Top position ghost */}
          <polyline
            points="132,36 132,74 176,92 176,130"
            fill="none"
            stroke="var(--text-muted)"
            strokeWidth="2.5"
            strokeDasharray="4 4"
            opacity="0.4"
          />

          {/* Bottom split squat */}
          {/* Torso slightly leaned */}
          <line x1="138" y1="54" x2="128" y2="90" stroke="var(--text)" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="141" cy="40" r="8" fill="none" stroke="var(--text)" strokeWidth="3" />
          {/* Front leg bent 90 */}
          <polyline points="128,90 176,92 176,130" fill="none" stroke="var(--text)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          {/* Rear leg to bench */}
          <polyline points="128,90 112,118 66,94" fill="none" stroke="var(--text)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Arm holding dumbbell */}
          <line x1="136" y1="59" x2="146" y2="104" stroke="var(--text)" strokeWidth="3" strokeLinecap="round" />
          <Dumbbell x={146} y={109} rotate={5} />

          {/* Vertical/slight-back arrow */}
          <path
            d="M 206 58 L 200 108"
            fill="none"
            stroke="var(--session-a)"
            strokeWidth="2.5"
            strokeLinecap="round"
            markerStart={`url(#arrow-a-${uid})`}
            markerEnd={`url(#arrow-a-${uid})`}
          />
          <text x="218" y="86" fontSize="9.5" fill="var(--session-a)" fontWeight="700">
            DOWN & BACK
          </text>
        </g>
      );
    }

    case 'db-bicep-curls': {
      return (
        <g>
          {/* Legs + Torso */}
          <line x1="118" y1="84" x2="114" y2="130" stroke="var(--text)" strokeWidth="4" strokeLinecap="round" />
          <line x1="118" y1="84" x2="126" y2="130" stroke="var(--text)" strokeWidth="4" strokeLinecap="round" />
          <line x1="118" y1="84" x2="118" y2="40" stroke="var(--text)" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="119" cy="26" r="8" fill="none" stroke="var(--text)" strokeWidth="3" />

          {/* Upper arm pinned vertical */}
          <line x1="120" y1="45" x2="120" y2="78" stroke="var(--text)" strokeWidth="3.5" strokeLinecap="round" />

          {/* Dashed bottom forearm */}
          <line x1="120" y1="78" x2="128" y2="112" stroke="var(--text-muted)" strokeWidth="2.5" strokeDasharray="4 4" opacity="0.45" />
          <g opacity="0.45">
            <Dumbbell x={129} y={116} rotate={0} />
          </g>

          {/* Curled top forearm */}
          <line x1="120" y1="78" x2="150" y2="54" stroke="var(--text)" strokeWidth="3.5" strokeLinecap="round" />
          <Dumbbell x={154} y={50} rotate={-35} />

          {/* Pin elbow indicator */}
          <circle cx="120" cy="78" r="4" fill="var(--amber)" />
          <text x="86" y="81" fontSize="9" fill="var(--amber)" textAnchor="end" fontWeight="700">
            ELBOW PINNED
          </text>

          {/* Curved curl arc arrow */}
          <path
            d="M 148 112 A 40 40 0 0 0 169 62"
            fill="none"
            stroke="var(--session-a)"
            strokeWidth="2.5"
            strokeLinecap="round"
            markerEnd={`url(#arrow-a-${uid})`}
          />
          <text x="180" y="96" fontSize="9.5" fill="var(--session-a)" fontWeight="700">
            PALMS UP · 3s LOWER
          </text>
        </g>
      );
    }

    case 'lateral-raises': {
      return (
        <g>
          {/* Front view stick figure */}
          <line x1="132" y1="84" x2="124" y2="130" stroke="var(--text)" strokeWidth="4" strokeLinecap="round" />
          <line x1="148" y1="84" x2="156" y2="130" stroke="var(--text)" strokeWidth="4" strokeLinecap="round" />
          <rect x="128" y="42" width="24" height="42" rx="8" fill="none" stroke="var(--text)" strokeWidth="3.5" />
          <circle cx="140" cy="26" r="8" fill="none" stroke="var(--text)" strokeWidth="3" />

          {/* Dashed bottom arms */}
          <line x1="127" y1="47" x2="117" y2="88" stroke="var(--text-muted)" strokeWidth="2.5" strokeDasharray="4 4" opacity="0.45" />
          <line x1="153" y1="47" x2="163" y2="88" stroke="var(--text-muted)" strokeWidth="2.5" strokeDasharray="4 4" opacity="0.45" />

          {/* Raised Y-plane arms (slightly below shoulder line) */}
          <line x1="127" y1="47" x2="80" y2="52" stroke="var(--text)" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="153" y1="47" x2="200" y2="52" stroke="var(--text)" strokeWidth="3.5" strokeLinecap="round" />
          <Dumbbell x={74} y={53} rotate={90} />
          <Dumbbell x={206} y={53} rotate={90} />

          {/* Symmetric arc arrows */}
          <path
            d="M 105 94 A 46 46 0 0 1 78 65"
            fill="none"
            stroke="var(--session-a)"
            strokeWidth="2.5"
            strokeLinecap="round"
            markerEnd={`url(#arrow-a-${uid})`}
          />
          <path
            d="M 175 94 A 46 46 0 0 0 202 65"
            fill="none"
            stroke="var(--session-a)"
            strokeWidth="2.5"
            strokeLinecap="round"
            markerEnd={`url(#arrow-a-${uid})`}
          />
          <text x="140" y="108" fontSize="9.5" fill="var(--text-muted)" textAnchor="middle" fontWeight="600">
            SWEEP OUT · NO SHRUG
          </text>
        </g>
      );
    }

    case 'weighted-db-crunches': {
      return (
        <g>
          {/* Bent legs flat on floor */}
          <polyline
            points="146,125 190,94 218,128"
            fill="none"
            stroke="var(--text)"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Dashed lying flat torso */}
          <line x1="146" y1="125" x2="82" y2="125" stroke="var(--text-muted)" strokeWidth="3" strokeDasharray="4 4" opacity="0.45" />
          {/* Curled-up upper spine */}
          <path
            d="M 146 125 Q 112 124 88 94"
            fill="none"
            stroke="var(--text)"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <circle cx="77" cy="83" r="8" fill="none" stroke="var(--text)" strokeWidth="3" />
          {/* Arms holding DB on upper chest */}
          <polyline points="94,102 106,88" fill="none" stroke="var(--text)" strokeWidth="3" strokeLinecap="round" />
          <Dumbbell x={109} y={84} rotate={-30} />

          {/* Curl arrow ribs toward pelvis */}
          <path
            d="M 68 112 A 42 42 0 0 1 82 62"
            fill="none"
            stroke="var(--session-a)"
            strokeWidth="2.5"
            strokeLinecap="round"
            markerEnd={`url(#arrow-a-${uid})`}
          />
          <text x="150" y="64" fontSize="9.5" fill="var(--session-a)" fontWeight="700">
            CURL RIBS → PELVIS
          </text>
        </g>
      );
    }

    case 'table-inverted-rows': {
      const elevated = level >= 3;
      const straight = level >= 2;
      const paused = level === 4;
      const weighted = level >= 5;
      return (
        <g>
          {/* Kitchen table on right */}
          <rect x="132" y="54" width="94" height="8" rx="2" fill="var(--border)" />
          <line x1="216" y1="62" x2="216" y2="130" stroke="var(--text-muted)" strokeWidth="2.5" />
          {/* Chair on left for Level 3+ */}
          {elevated && (
            <g stroke="var(--text-muted)" strokeWidth="2" fill="none">
              <rect x="44" y="92" width="38" height="6" rx="2" fill="var(--border)" stroke="none" />
              <line x1="49" y1="98" x2="49" y2="130" />
              <line x1="77" y1="98" x2="77" y2="130" />
            </g>
          )}

          {/* Bottom hanging dashed torso */}
          <line
            x1={elevated ? 64 : straight ? 62 : 90}
            y1={elevated ? 90 : 126}
            x2="152"
            y2="104"
            stroke="var(--text-muted)"
            strokeWidth="2.5"
            strokeDasharray="4 4"
            opacity="0.45"
          />

          {/* Solid pulled-up body */}
          {elevated ? (
            <line x1="64" y1="90" x2="156" y2="74" stroke="var(--text)" strokeWidth="4.5" strokeLinecap="round" />
          ) : straight ? (
            <line x1="62" y1="126" x2="156" y2="76" stroke="var(--text)" strokeWidth="4.5" strokeLinecap="round" />
          ) : (
            <>
              <polyline points="68,128 84,96 116,94" fill="none" stroke="var(--text)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
              <line x1="116" y1="94" x2="156" y2="76" stroke="var(--text)" strokeWidth="4.5" strokeLinecap="round" />
            </>
          )}
          {weighted && (
            <rect x="110" y="64" width="30" height="11" rx="3.5" fill="var(--amber)" opacity="0.88" />
          )}
          {/* Head */}
          <circle cx="172" cy="70" r="7.5" fill="none" stroke="var(--text)" strokeWidth="3" />
          {/* Arm pulling up to table edge */}
          <polyline points="150,76 144,68 140,54" fill="none" stroke="var(--text)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />

          {/* Pull arrow */}
          <path
            d="M 190 108 L 176 78"
            fill="none"
            stroke="var(--session-b)"
            strokeWidth="2.5"
            strokeLinecap="round"
            markerEnd={`url(#arrow-b-${uid})`}
          />
          <text x="178" y="42" fontSize="9" fill="var(--text-muted)" textAnchor="middle" fontWeight="600">
            {weighted ? 'BACKPACK + WEIGHT' : 'STURDY TABLE EDGE'}
          </text>
          <text x="200" y="102" fontSize="9.5" fill={paused ? 'var(--amber)' : 'var(--session-b)'} fontWeight="700">
            {paused ? '2s HOLD' : 'CHEST UP'}
          </text>
        </g>
      );
    }

    case 'close-grip-floor-press': {
      return (
        <g>
          {/* Supine back flat on floor, knees bent */}
          <line x1="74" y1="125" x2="146" y2="125" stroke="var(--text)" strokeWidth="4.5" strokeLinecap="round" />
          <polyline points="146,125 186,92 214,128" fill="none" stroke="var(--text)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="62" cy="119" r="7.5" fill="none" stroke="var(--text)" strokeWidth="3" />

          {/* Dashed elbow resting softly on floor */}
          <polyline points="94,124 94,104" fill="none" stroke="var(--text-muted)" strokeWidth="2.5" strokeDasharray="3 3" opacity="0.45" />
          {/* Pressed close-grip vertical arm */}
          <line x1="94" y1="124" x2="94" y2="66" stroke="var(--text)" strokeWidth="3.5" strokeLinecap="round" />
          <Dumbbell x={94} y={62} rotate={90} />

          {/* Press arrows */}
          <path
            d="M 118 106 L 118 64"
            fill="none"
            stroke="var(--session-b)"
            strokeWidth="2.5"
            strokeLinecap="round"
            markerStart={`url(#arrow-b-${uid})`}
            markerEnd={`url(#arrow-b-${uid})`}
          />
          <text x="130" y="76" fontSize="9.5" fill="var(--session-b)" fontWeight="700">
            DBS TOUCHING
          </text>
          <text x="130" y="88" fontSize="8.5" fill="var(--text-muted)" fontWeight="600">
            ELBOWS TO FLOOR
          </text>
        </g>
      );
    }

    case 'rear-delt-flies': {
      return (
        <g>
          {/* Bent-over 45 deg hinge */}
          <line x1="118" y1="128" x2="112" y2="86" stroke="var(--text)" strokeWidth="4" strokeLinecap="round" />
          <line x1="112" y1="86" x2="168" y2="56" stroke="var(--text)" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="182" cy="50" r="7.5" fill="none" stroke="var(--text)" strokeWidth="3" />

          {/* Dashed hanging start */}
          <line x1="164" y1="58" x2="164" y2="102" stroke="var(--text-muted)" strokeWidth="2.5" strokeDasharray="4 4" opacity="0.45" />
          <g opacity="0.45">
            <Dumbbell x={164} y={107} rotate={0} />
          </g>

          {/* Swept wide rear-delt top position */}
          <line x1="164" y1="58" x2="212" y2="64" stroke="var(--text)" strokeWidth="3.5" strokeLinecap="round" />
          <Dumbbell x={218} y={65} rotate={90} />

          {/* Wide sweep arc */}
          <path
            d="M 182 106 A 46 46 0 0 0 212 76"
            fill="none"
            stroke="var(--session-b)"
            strokeWidth="2.5"
            strokeLinecap="round"
            markerEnd={`url(#arrow-b-${uid})`}
          />
          <text x="206" y="42" fontSize="9.5" fill="var(--session-b)" textAnchor="middle" fontWeight="700">
            SWEEP WIDE
          </text>
        </g>
      );
    }

    case 'close-grip-push-ups': {
      const elevated = level >= 2;
      const deficit = level === 3;
      const paused = level === 4;
      const weighted = level >= 5;
      const handY = deficit ? 121 : 130;

      if (!elevated) {
        return (
          <g>
            {/* Dashed bottom position */}
            <line
              x1="58"
              y1="126"
              x2="188"
              y2="112"
              stroke="var(--text-muted)"
              strokeWidth="2.5"
              strokeDasharray="4 4"
              opacity="0.45"
              strokeLinecap="round"
            />
            {/* Horizontal plank */}
            <line
              x1="58"
              y1="126"
              x2="186"
              y2="86"
              stroke="var(--text)"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            {/* Tucked elbow triceps push-up arm path */}
            <polyline
              points="182,88 164,108 184,130"
              fill="none"
              stroke="var(--text)"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="201" cy="79" r="8" fill="none" stroke="var(--text)" strokeWidth="3" />
            <path
              d="M 224 76 L 224 118"
              fill="none"
              stroke="var(--session-b)"
              strokeWidth="2.5"
              strokeLinecap="round"
              markerStart={`url(#arrow-b-${uid})`}
              markerEnd={`url(#arrow-b-${uid})`}
            />
            <text x="150" y="64" fontSize="9.5" fill="var(--session-b)" textAnchor="middle" fontWeight="700">
              ELBOWS TUCKED
            </text>
          </g>
        );
      }

      return (
        <g>
          {/* Chair elevation on left */}
          <g stroke="var(--text-muted)" strokeWidth="2" fill="none">
            <rect x="26" y="92" width="44" height="6" rx="2" fill="var(--border)" stroke="none" />
            <line x1="31" y1="98" x2="31" y2="130" />
            <line x1="65" y1="98" x2="65" y2="130" />
          </g>
          {deficit && (
            <g fill="var(--text-muted)">
              <rect x="176" y="121" width="16" height="9" rx="2" />
            </g>
          )}
          {/* Dashed bottom position */}
          <line
            x1="54"
            y1="91"
            x2="184"
            y2="112"
            stroke="var(--text-muted)"
            strokeWidth="2.5"
            strokeDasharray="4 4"
            opacity="0.45"
            strokeLinecap="round"
          />
          {/* Solid top plank */}
          <line
            x1="54"
            y1="91"
            x2="188"
            y2="84"
            stroke="var(--text)"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          {/* Tucked arm path */}
          <polyline
            points={`182,84 166,105 184,${handY}`}
            fill="none"
            stroke="var(--text)"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="204" cy="79" r="8" fill="none" stroke="var(--text)" strokeWidth="3" />
          {weighted && (
            <rect x="128" y="72" width="34" height="12" rx="4" fill="var(--amber)" opacity="0.85" />
          )}
          <path
            d="M 226 76 L 226 116"
            fill="none"
            stroke="var(--session-b)"
            strokeWidth="2.5"
            strokeLinecap="round"
            markerStart={`url(#arrow-b-${uid})`}
            markerEnd={`url(#arrow-b-${uid})`}
          />
          {paused && (
            <text x="234" y="100" fontSize="9.5" fill="var(--amber)" fontWeight="700">
              2s
            </text>
          )}
          <text x="148" y="60" fontSize="9.5" fill="var(--session-b)" textAnchor="middle" fontWeight="700">
            ELBOWS TUCKED
          </text>
        </g>
      );
    }

    case 'half-kneeling-ohp': {
      return (
        <g>
          {/* Rear knee down + front foot planted */}
          <polyline points="104,126 128,126 128,96" fill="none" stroke="var(--text)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <polyline points="128,96 156,98 156,128" fill="none" stroke="var(--text)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          {/* Upright torso */}
          <line x1="128" y1="96" x2="128" y2="54" stroke="var(--text)" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="129" cy="40" r="7.5" fill="none" stroke="var(--text)" strokeWidth="3" />

          {/* Dashed rack start */}
          <polyline points="128,58 142,64 142,48" fill="none" stroke="var(--text-muted)" strokeWidth="2.5" strokeDasharray="3 3" opacity="0.5" />
          <g opacity="0.45">
            <Dumbbell x={144} y={45} rotate={0} />
          </g>

          {/* Pressed overhead */}
          <line x1="128" y1="58" x2="128" y2="20" stroke="var(--text)" strokeWidth="3.5" strokeLinecap="round" />
          <Dumbbell x={128} y={16} rotate={0} />

          {/* Press up arrow */}
          <path
            d="M 164 56 L 154 20"
            fill="none"
            stroke="var(--session-b)"
            strokeWidth="2.5"
            strokeLinecap="round"
            markerEnd={`url(#arrow-b-${uid})`}
          />
          <text x="172" y="42" fontSize="9.5" fill="var(--session-b)" fontWeight="700">
            PRESS UP
          </text>
          <text x="90" y="114" fontSize="9" fill="var(--amber)" textAnchor="end" fontWeight="700">
            GLUTE TIGHT
          </text>
        </g>
      );
    }

    case 'dumbbell-rdls': {
      return (
        <g>
          {/* Dashed upright start */}
          <polyline points="146,128 146,84 146,42" fill="none" stroke="var(--text-muted)" strokeWidth="2.5" strokeDasharray="4 4" opacity="0.35" />

          {/* Hinged stance */}
          <polyline points="142,128 136,104 114,82" fill="none" stroke="var(--text)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          {/* Hinged back */}
          <line x1="114" y1="82" x2="176" y2="62" stroke="var(--text)" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="190" cy="58" r="7.5" fill="none" stroke="var(--text)" strokeWidth="3" />
          {/* Arms sliding DBs along shins */}
          <line x1="172" y1="64" x2="152" y2="108" stroke="var(--text)" strokeWidth="3" strokeLinecap="round" />
          <Dumbbell x={152} y={113} rotate={0} />

          {/* Hips back arrow */}
          <path
            d="M 122 68 L 86 68"
            fill="none"
            stroke="var(--session-b)"
            strokeWidth="2.5"
            strokeLinecap="round"
            markerEnd={`url(#arrow-b-${uid})`}
          />
          <text x="82" y="56" fontSize="9.5" fill="var(--session-b)" textAnchor="middle" fontWeight="700">
            HIPS BACK
          </text>
        </g>
      );
    }

    case 'hammer-curls': {
      return (
        <g>
          {/* Legs + Torso */}
          <line x1="118" y1="84" x2="114" y2="130" stroke="var(--text)" strokeWidth="4" strokeLinecap="round" />
          <line x1="118" y1="84" x2="126" y2="130" stroke="var(--text)" strokeWidth="4" strokeLinecap="round" />
          <line x1="118" y1="84" x2="118" y2="40" stroke="var(--text)" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="119" cy="26" r="8" fill="none" stroke="var(--text)" strokeWidth="3" />

          {/* Upper arm pinned */}
          <line x1="120" y1="45" x2="120" y2="78" stroke="var(--text)" strokeWidth="3.5" strokeLinecap="round" />

          {/* Dashed bottom forearm with vertical neutral DB */}
          <line x1="120" y1="78" x2="126" y2="112" stroke="var(--text-muted)" strokeWidth="2.5" strokeDasharray="4 4" opacity="0.45" />
          <g opacity="0.45">
            <Dumbbell x={127} y={116} rotate={90} />
          </g>

          {/* Curled forearm with neutral vertical DB */}
          <line x1="120" y1="78" x2="152" y2="54" stroke="var(--text)" strokeWidth="3.5" strokeLinecap="round" />
          <Dumbbell x={156} y={50} rotate={65} />

          {/* Arc arrow */}
          <path
            d="M 148 112 A 40 40 0 0 0 170 62"
            fill="none"
            stroke="var(--session-b)"
            strokeWidth="2.5"
            strokeLinecap="round"
            markerEnd={`url(#arrow-b-${uid})`}
          />
          <text x="180" y="96" fontSize="9.5" fill="var(--session-b)" fontWeight="700">
            NEUTRAL GRIP
          </text>
        </g>
      );
    }

    case 'reverse-crunches': {
      const dragonFlag = level >= 4;
      const straight = level >= 2;
      return (
        <g>
          {/* Table leg anchor on left */}
          <rect x="38" y="42" width="38" height="7" rx="2" fill="var(--border)" />
          <line x1="66" y1="49" x2="66" y2="130" stroke="var(--text-muted)" strokeWidth="3" />

          {/* Hands gripping table leg overhead */}
          <circle cx="92" cy="119" r="7" fill="none" stroke="var(--text)" strokeWidth="3" />
          <polyline points="102,123 82,110 66,112" fill="none" stroke="var(--text)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

          {dragonFlag ? (
            <>
              {/* Shoulders on floor, entire body lifted straight */}
              <line x1="102" y1="125" x2="210" y2={level === 5 ? 60 : 72} stroke="var(--text)" strokeWidth="4.5" strokeLinecap="round" />
              {level === 4 && (
                <polyline points="164,90 184,78 176,104" fill="none" stroke="var(--text)" strokeWidth="3.5" strokeLinecap="round" />
              )}
              <path
                d="M 218 68 A 65 65 0 0 1 226 116"
                fill="none"
                stroke="var(--session-b)"
                strokeWidth="2.5"
                strokeLinecap="round"
                markerEnd={`url(#arrow-b-${uid})`}
              />
              <text x="206" y="54" fontSize="9.5" fill="var(--session-b)" textAnchor="middle" fontWeight="700">
                4-5s LOWER
              </text>
            </>
          ) : (
            <>
              {/* Back flat on floor */}
              <line x1="102" y1="125" x2="156" y2="125" stroke="var(--text)" strokeWidth="4.5" strokeLinecap="round" />
              {/* Dashed start legs */}
              <polyline
                points={straight ? '156,125 224,112' : '156,125 198,98 220,118'}
                fill="none"
                stroke="var(--text-muted)"
                strokeWidth="2.5"
                strokeDasharray="4 4"
                opacity="0.45"
              />
              {/* Tailbone curled up toward ribs */}
              <path
                d={straight ? 'M 148 124 Q 160 112 152 54' : 'M 148 124 Q 162 108 136 84 L 154 74'}
                fill="none"
                stroke="var(--text)"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Curl arrow */}
              <path
                d="M 206 94 A 52 52 0 0 0 156 48"
                fill="none"
                stroke="var(--session-b)"
                strokeWidth="2.5"
                strokeLinecap="round"
                markerEnd={`url(#arrow-b-${uid})`}
              />
              <text x="206" y="64" fontSize="9.5" fill="var(--session-b)" fontWeight="700">
                {level === 3 ? '4s SLOW LOWER' : 'CURL TAILBONE'}
              </text>
            </>
          )}
        </g>
      );
    }

    default:
      return null;
  }
}
