import { useId } from 'react';

const markers = [
  { x: 44, y: 26, tx: 56, ty: 75, width: 60, clue: 'Outer boundary around all the organelles' },
  { x: 149, y: 26, tx: 132, ty: 92, width: 96, clue: 'Purple compartment inside the cell' },
  { x: 114, y: 256, tx: 94, ty: 172, width: 142, clue: 'Pink X inside the purple compartment' },
  { x: 278, y: 26, tx: 309, ty: 60, width: 64, clue: 'Magnified twisted ladder on the right' },
  {
    x: 278,
    y: 256,
    tx: 278,
    ty: 218,
    width: 72,
    clue: 'Highlighted section of the twisted ladder',
  },
];

// Project both strands and the ends of each base pair from the same helix.
const strandX = (y: number, side: number) => 278 + side * 31 * Math.cos(((y - 60) * Math.PI) / 42);
const rails = [1, -1].map((side) =>
  Array.from({ length: 161 }, (_, i) => [strandX(60 + i, side), 60 + i].join(',')).join(' '),
);
const pairs = ['#168bdb', '#ffc335', '#e23b91', '#18ae85'];

export function CellLevelLabels({
  matched,
  selectedHotspot,
  select,
  levels,
}: {
  matched: Record<number, boolean>;
  selectedHotspot: number | null;
  select: (n: number) => void;
  levels: readonly { name: string }[];
}) {
  const id = useId();
  return (
    <svg
      viewBox="0 0 360 282"
      role="group"
      aria-label="Label the cell and the enlarged view of its DNA"
      className="w-full h-auto"
    >
      <defs>
        <radialGradient id={id + 'cell'} cx=".4" cy=".32" r=".73">
          <stop stopColor="#f0fdff" />
          <stop offset=".8" stopColor="#93ddfb" />
          <stop offset="1" stopColor="#47a9df" />
        </radialGradient>
        <radialGradient id={id + 'nucleus'} cx=".35" cy=".3" r=".75">
          <stop stopColor="#f3eaff" />
          <stop offset=".8" stopColor="#b39af7" />
          <stop offset="1" stopColor="#8864d6" />
        </radialGradient>
        <linearGradient id={id + 'arm'}>
          <stop stopColor="#c72e77" />
          <stop offset=".45" stopColor="#ff8bb6" />
          <stop offset="1" stopColor="#d92f80" />
        </linearGradient>
        <g id={id + 'mito'}>
          <path
            d="M-18 0 Q-16 -12 0 -8 Q18 -6 18 3 Q16 12 4 8 Q-17 5 -18 0Z"
            fill="#ffae56"
            stroke="#ab4c1b"
            strokeWidth="1.6"
          />
          <path
            d="M-13 -1 Q-8 -9 -7 1 T0 0 T6 1 T13 3"
            fill="none"
            stroke="#a64e28"
            strokeWidth="2"
          />
        </g>
      </defs>
      <g strokeLinecap="round" strokeLinejoin="round">
        <ellipse
          cx="107"
          cy="141"
          rx="93"
          ry="79"
          fill={`url(#${id}cell)`}
          stroke="#196994"
          strokeWidth="3"
        />
        <ellipse cx="107" cy="141" rx="89" ry="75" fill="none" stroke="white" strokeWidth="1.7" />
        <use href={'#' + id + 'mito'} transform="translate(57 103) rotate(-38)" />
        <use href={'#' + id + 'mito'} transform="translate(68 191) rotate(23)" />
        <use href={'#' + id + 'mito'} transform="translate(164 104) rotate(49) scale(.8)" />
        {[0, 6, 12].map((i) => (
          <path
            key={i}
            d={`M${40 + i} 131 q-11 17 4 33`}
            stroke="#178d93"
            strokeWidth="4"
            fill="none"
          />
        ))}
        <circle
          cx="111"
          cy="141"
          r="53"
          fill={`url(#${id}nucleus)`}
          stroke="#5c408f"
          strokeWidth="2.5"
        />
        <circle cx="111" cy="141" r="49" fill="none" stroke="#eee7ff" strokeWidth="1.8" />
        {[1, -1].map((side) => (
          <g key={side} transform={`translate(111 141) scale(${side} 1)`}>
            <path
              d="M16 -29 Q12 -16 5 -5 Q6 8 18 33"
              fill="none"
              stroke="#98285d"
              strokeWidth="16"
            />
            <path
              d="M16 -29 Q12 -16 5 -5 Q6 8 18 33"
              fill="none"
              stroke={`url(#${id}arm)`}
              strokeWidth="13"
            />
            <path d="M6 -23 l12 5 M3 10 l12 -4 M9 24 l12 -5" stroke="#ab2964" strokeWidth="3" />
          </g>
        ))}
        <ellipse cx="111" cy="137" rx="9" ry="4" fill="#a91f60" />
        {/* Dashed guide lines indicate magnification, not a strand exiting the cell. */}
        <path
          d="M137 152 L234 65 M139 169 L234 215"
          stroke="#62528e"
          strokeWidth="1.6"
          strokeDasharray="4 5"
          fill="none"
        />
        <rect
          x="121"
          y="151"
          width="19"
          height="19"
          rx="5"
          fill="none"
          stroke="#fff"
          strokeWidth="2"
        />
        <rect
          x="233"
          y="51"
          width="90"
          height="178"
          rx="15"
          stroke="#cec7ea"
          strokeWidth="1.6"
          fill="#fff"
        />
        <rect
          x="238"
          y="142"
          width="80"
          height="76"
          rx="10"
          fill="#ccf8e4"
          stroke="#088461"
          strokeWidth="2.5"
        />
        {Array.from({ length: 21 }, (_, i) => {
          const y = 60 + i * 8,
            x = strandX(y, 1);
          return (
            <g key={i}>
              <path d={`M${x} ${y} H278`} stroke={pairs[i % 4]} strokeWidth="4.5" />
              <path d={`M${556 - x} ${y} H278`} stroke={pairs[(i % 4) ^ 1]} strokeWidth="4.5" />
            </g>
          );
        })}
        {rails.map((points, i) => (
          <polyline
            key={i}
            points={points}
            fill="none"
            stroke={i ? '#6742c0' : '#ef8123'}
            strokeWidth="6"
          />
        ))}
      </g>
      {markers.map(({ x, y, tx, ty, width, clue }, i) => {
        const n = i + 1,
          done = matched[n],
          selected = selectedHotspot === n;
        const name = levels[i].name;
        return (
          <g
            key={n}
            role="button"
            tabIndex={done ? -1 : 0}
            aria-disabled={!!done}
            aria-pressed={selected}
            aria-label={done ? name + ' matched' : `Select level marker ${n}. ${clue}`}
            className={done ? '' : 'cursor-pointer'}
            onClick={() => !done && select(n)}
            onKeyDown={(e) => {
              if (!done && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                select(n);
              }
            }}
          >
            <path
              d={`M${x} ${y} L${tx} ${ty}`}
              stroke="#302852"
              strokeWidth="2"
              pointerEvents="none"
            />
            <circle cx={tx} cy={ty} r="3" fill="#302852" stroke="white" pointerEvents="none" />
            <circle cx={x} cy={y} r="30" fill="transparent" />
            <rect
              x={x - (done ? width * 0.43 : 16)}
              y={y - (done ? 13 : 16)}
              width={done ? width * 0.86 : 32}
              height={done ? 26 : 32}
              rx={done ? 10 : 16}
              fill={done ? '#dcfced' : selected ? '#ffd23f' : 'white'}
              stroke={done || selected ? 'none' : '#241c47'}
              strokeWidth="2"
            />
            <text
              x={x}
              y={y + 5}
              textAnchor="middle"
              fontSize={done ? 14 : 16}
              fontWeight="750"
              fill={done ? '#09593e' : '#241c47'}
            >
              {done ? name : n}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
