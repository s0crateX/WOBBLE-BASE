import { DNA_BASE_INFO, type DnaBase } from '../lib/genetics';

// Both rails and their attached bases follow the same four rung positions.
export function DnaPuzzle({ count }: { count: number }) {
  const twisted = count === 4;
  const rows = (['A', 'C', 'G', 'T'] as DnaBase[]).map((base, i) => ({
    base,
    y: 28 + i * 41,
    x: twisted ? [70, 110, 190, 230][i] : 70,
  }));
  return (
    <div className="puzzle-scene">
      <svg viewBox="0 0 300 180" role="img" aria-label={count + ' of 4 DNA layers assembled'}>
        {[false, true].map((right) => (
          <g key={String(right)}>
            <path
              d={twisted ? 'M70 28 C70 74 230 105 230 151' : 'M70 28 V151'}
              transform={right ? 'translate(300 0) scale(-1 1)' : undefined}
              stroke={count ? '#8463e8' : '#bcb7da'}
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={count ? undefined : '5 9'}
              fill="none"
            />
            {rows.map(({ x, y, base }, i) => {
              const side = right ? 300 - x : x;
              const next = rows[i + 1];
              const letter = right ? DNA_BASE_INFO[base].pair : base;
              const length = Math.abs(150 - side) - 9;
              const left = side < 150 ? side : 159;
              return (
                <g key={i}>
                  <rect
                    x={left}
                    y={y - 10}
                    width={length}
                    height="20"
                    rx="7"
                    fill={count >= 2 ? DNA_BASE_INFO[letter].color : '#ffffff'}
                    stroke={count >= 2 ? '#241c47' : '#c8c4e0'}
                    strokeWidth="1.6"
                    strokeDasharray={count >= 2 ? undefined : '4 4'}
                  />
                  {count >= 2 && (
                    <text
                      x={left + length / 2}
                      y={y + 4}
                      fontSize="12"
                      fontWeight="800"
                      textAnchor="middle"
                    >
                      {letter}
                    </text>
                  )}
                  <polygon
                    transform={'translate(' + side + ' ' + y + ')'}
                    points="0,-11 11,-3 7,9 -7,9 -11,-3"
                    fill={count ? '#8566ff' : '#ddd9f2'}
                    stroke={count ? '#241c47' : '#aba5ca'}
                    strokeWidth="1.6"
                  />
                  {next && (
                    <circle
                      cx={twisted ? (right ? [218, 150, 82] : [82, 150, 218])[i] : side}
                      cy={y + 20.5}
                      r="7"
                      fill={count ? '#ff912e' : '#ddd9f2'}
                      stroke={count ? '#241c47' : '#aba5ca'}
                      strokeWidth="1.6"
                    />
                  )}
                  {!right &&
                    count >= 3 &&
                    Array.from({ length: DNA_BASE_INFO[base].hBonds }, (_, j) => (
                      <path
                        key={j}
                        d={'M143 ' + (y + (j - (DNA_BASE_INFO[base].hBonds - 1) / 2) * 5) + 'h14'}
                        stroke="#126daf"
                        strokeWidth="2.4"
                        strokeDasharray="4 2"
                      />
                    ))}
                </g>
              );
            })}
          </g>
        ))}
      </svg>
    </div>
  );
}
