import { DNA_BASE_INFO, type DnaBase } from '../lib/genetics';
const clues = [
  'Circle linking neighboring sugars along the outer rail',
  'Five-sided shape joining a letter to the outer rail',
  'Lettered part of a rung facing its partner',
  'Short dashed links across the middle of a rung',
  'Outlined unit containing one circle, one pentagon and one letter',
];

export function LadderLabels({
  matched,
  selectedHotspot,
  select,
}: {
  matched: Record<number, boolean>;
  selectedHotspot: number | null;
  select: (n: number) => void;
}) {
  return (
    <svg
      viewBox="0 0 380 395"
      className="w-full h-auto max-h-[min(36svh,385px)] mx-auto"
      role="group"
      aria-label="Untwisted molecular DNA ladder with five numbered parts to label"
    >
      {/* Antiparallel labels */}
      <text x="92" y="16" textAnchor="middle" fontSize="11" fontWeight="900" fill="#7C5CFF">
        5&apos;
      </text>
      <text x="288" y="16" textAnchor="middle" fontSize="11" fontWeight="900" fill="#EA580C">
        3&apos;
      </text>
      <text x="92" y="388" textAnchor="middle" fontSize="11" fontWeight="900" fill="#7C5CFF">
        3&apos;
      </text>
      <text x="288" y="388" textAnchor="middle" fontSize="11" fontWeight="900" fill="#EA580C">
        5&apos;
      </text>

      {/* Backbone rails */}
      <line
        x1="92"
        y1="24"
        x2="92"
        y2="370"
        stroke="#7C5CFF"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <line
        x1="288"
        y1="24"
        x2="288"
        y2="370"
        stroke="#F97316"
        strokeWidth="9"
        strokeLinecap="round"
      />

      {/* Nucleotide dashed box for #5 */}
      <rect
        x="64"
        y="259"
        width="106"
        height="82"
        rx="14"
        fill="#22C58B"
        fillOpacity="0.18"
        stroke="#0F8F55"
        strokeWidth="2.5"
        strokeDasharray="6 4"
      />

      {(
        [
          ['A', 'T', 2],
          ['C', 'G', 3],
          ['G', 'C', 3],
          ['T', 'A', 2],
        ] as [DnaBase, DnaBase, number][]
      ).map(([b1, b2, hb], idx) => {
        const y = 72 + idx * 82;
        const split = DNA_BASE_INFO[b1].ringType === 'purine' ? 204 : 176;
        return (
          <g key={idx}>
            {/* Base rings (Purine wider double-section vs Pyrimidine compact hex-block) */}
            <rect
              x="98"
              y={y - 11}
              width={split - 105}
              height="22"
              rx={DNA_BASE_INFO[b1].ringType === 'purine' ? 11 : 6}
              fill={DNA_BASE_INFO[b1].color}
              stroke="#241C47"
              strokeWidth="2"
            />
            <rect
              x={split + 7}
              y={y - 11}
              width={282 - split - 7}
              height="22"
              rx={DNA_BASE_INFO[b2].ringType === 'purine' ? 11 : 6}
              fill={DNA_BASE_INFO[b2].color}
              stroke="#241C47"
              strokeWidth="2"
            />
            <text
              x={(98 + split) / 2}
              y={y + 5}
              textAnchor="middle"
              fontSize="13"
              fontWeight="900"
              fill="#241C47"
            >
              {b1}
            </text>
            <text
              x={(split + 282) / 2}
              y={y + 5}
              textAnchor="middle"
              fontSize="13"
              fontWeight="900"
              fill="#241C47"
            >
              {b2}
            </text>
            {/* H-bond bridges */}
            {Array.from({ length: hb }).map((_, k) => {
              const dy = hb === 2 ? (k === 0 ? -4.5 : 4.5) : (k - 1) * 5.2;
              return (
                <line
                  key={k}
                  x1={split - 6}
                  y1={y + dy}
                  x2={split + 6}
                  y2={y + dy}
                  stroke="#0284C7"
                  strokeWidth="2.8"
                  strokeDasharray="3 2"
                  strokeLinecap="round"
                />
              );
            })}
            {/* Sugar pentagons + red oxygen cap */}
            {[92, 288].map((sx, sIdx) => (
              <g key={sIdx}>
                <polygon
                  points={`${sx},${y - 13} ${sx + 12},${y - 4} ${sx + 7},${y + 11} ${sx - 7},${y + 11} ${sx - 12},${y - 4}`}
                  fill="#7C5CFF"
                  stroke="#241C47"
                  strokeWidth="2"
                />
                <circle cx={sx} cy={y - 9} r="3" fill="#E11D48" />
              </g>
            ))}
            {/* Tetrahedral PO4 clusters */}
            {[92, 288].map((px, pIdx) => (
              <g key={pIdx}>
                <circle
                  cx={px - 7}
                  cy={y - 42}
                  r="3.5"
                  fill="#FB7185"
                  stroke="#241C47"
                  strokeWidth="1"
                />
                <circle
                  cx={px + 7}
                  cy={y - 42}
                  r="3.5"
                  fill="#FB7185"
                  stroke="#241C47"
                  strokeWidth="1"
                />
                <circle cx={px} cy={y - 36} r="9" fill="#FF8A2B" stroke="#241C47" strokeWidth="2" />
              </g>
            ))}
          </g>
        );
      })}

      {/* 5 Interactive Numbered Hotspots */}
      {[
        { n: 1, cx: 34, cy: 36, tx: 80, ty: 36 }, // Phosphate
        { n: 2, cx: 34, cy: 154, tx: 78, ty: 154 }, // Sugar
        { n: 3, cx: 144, cy: 114, tx: 144, ty: 142 }, // Base
        { n: 4, cx: 204, cy: 36, tx: 204, ty: 60 }, // H-bonds
        { n: 5, cx: 34, cy: 290, tx: 64, ty: 290 }, // Nucleotide
      ].map((spot) => {
        const isDone = !!matched[spot.n];
        const isSel = selectedHotspot === spot.n;
        return (
          <g
            key={spot.n}
            role="button"
            tabIndex={isDone ? -1 : 0}
            aria-disabled={isDone}
            aria-pressed={isSel}
            aria-label={`Select ladder marker ${spot.n}. ${clues[spot.n - 1]}${isDone ? '. Matched' : ''}`}
            className="cursor-pointer"
            onClick={() => !isDone && select(spot.n)}
            onKeyDown={(e) => {
              if (!isDone && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                select(spot.n);
              }
            }}
          >
            <circle cx={spot.cx} cy={spot.cy} r="33" fill="transparent" />
            <line
              x1={spot.cx}
              y1={spot.cy}
              x2={spot.tx}
              y2={spot.ty}
              stroke="#241C47"
              strokeWidth="2.5"
            />
            <circle
              cx={spot.cx}
              cy={spot.cy}
              r="21"
              fill={isDone ? '#22C58B' : isSel ? '#FFD23F' : '#FFFFFF'}
              stroke="#241C47"
              strokeWidth="3"
            />
            <text
              x={spot.cx}
              y={spot.cy + 6}
              textAnchor="middle"
              fontSize="18"
              fontWeight="900"
              fill="#241C47"
            >
              {isDone ? '✓' : spot.n}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
