import type { MutagenCause } from '../lib/curriculum';

function Cell({ x, y }: { x: number; y: number }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ')'}>
      <ellipse rx="51" ry="43" fill="url(#s6-cell)" stroke="#94eaff" strokeWidth="2.5" />
      <path
        d="M-39 -16 Q-26 -34 -9 -34"
        fill="none"
        stroke="#dcfbff"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle r="24" fill="#55419c" stroke="#c8b8ff" strokeWidth="3" />
      <path
        d="M-10 -12L-2 10M-1 -10L-11 8M6 -5L13 10M14 -5L5 9"
        stroke="#ffb8d8"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <g fill="#ffbb69">
        <ellipse cx="-32" cy="12" rx="8" ry="4" />
        <ellipse cx="34" cy="-6" rx="5" ry="8" />
      </g>
    </g>
  );
}

function Virus({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ') scale(' + size + ')'}>
      {Array.from({ length: 10 }, (_, i) => (
        <g key={i} transform={'rotate(' + i * 36 + ')'}>
          <path d="M0 -20V-32" stroke="#ffbfdd" strokeWidth="4" />
          <circle cy="-32" r="4" fill="#ff91bf" />
        </g>
      ))}
      <circle r="23" fill="#e85898" stroke="#ffadd1" strokeWidth="2" />
      <path
        d="M-15 2Q-4 -18 0 0T15 -3"
        fill="none"
        stroke="#ffde93"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </g>
  );
}

function Helix() {
  const points = Array.from({ length: 101 }, (_, i) => [
    20 + i * 2.8,
    29 * Math.sin((i * Math.PI) / 25),
  ]);
  return (
    <g transform="translate(0 64)" strokeLinecap="round">
      {points
        .filter((_, i) => i % 4 === 0)
        .map(([x, y], i) => (
          <path
            key={i}
            d={'M' + x + ' ' + y + 'V' + -y}
            stroke={['#ffdb72', '#ff90bf', '#86e9c7', '#b4a7ff'][i % 4]}
            strokeWidth="6"
          />
        ))}
      {[-1, 1].map((n) => (
        <polyline
          key={n}
          points={points.map(([x, y]) => [x, y * n].join(',')).join(' ')}
          fill="none"
          stroke={n === 1 ? '#86dfff' : '#e2d7ff'}
          strokeWidth="5"
        />
      ))}
    </g>
  );
}

export function MutationPicture({ scene }: { scene: MutagenCause | 'cells' | 'helix' | 'change' }) {
  const alt = {
    cells: 'A group of cells with chromosomes inside their nuclei.',
    helix: 'A DNA double helix with paired bases.',
    change: 'One letter differs between two DNA sequences.',
    copying: 'The highlighted position has two Cs facing each other in a DNA copy.',
    radiation: 'Rays from the sun reach a cell.',
    chemical: 'A warning symbol on a container and droplets near a cell.',
    infectious: 'Virus particles near a cell.',
  };
  return (
    <svg className="s6-picture" viewBox="0 0 320 128" role="img" aria-label={alt[scene]}>
      <defs>
        <radialGradient id="s6-cell" cx=".35" cy=".25" r=".8">
          <stop stopColor="#9ae9ff" />
          <stop offset="1" stopColor="#3687c5" />
        </radialGradient>
      </defs>
      {scene === 'cells' && (
        <>
          <Cell x={61} y={75} />
          <Cell x={160} y={49} />
          <Cell x={259} y={75} />
        </>
      )}
      {scene === 'helix' && <Helix />}
      {(scene === 'copying' || scene === 'change') && (
        <>
          {['ATCGGA', scene === 'copying' ? 'TACCCT' : 'ATGGGA'].map((row, r) => (
            <g key={r} transform={'translate(23 ' + (r ? 76 : 14) + ')'}>
              {row.split('').map((v, i) => (
                <g key={i} transform={'translate(' + i * 46 + ' 0)'}>
                  {r === 0 && (
                    <path
                      d="M21 38V62"
                      stroke={i === 2 ? '#ffbd62' : '#8397bc'}
                      strokeDasharray={i === 2 ? '4 4' : undefined}
                      strokeWidth="3"
                    />
                  )}
                  <rect
                    width="42"
                    height="38"
                    rx="9"
                    fill={i === 2 ? '#ffcc70' : r ? '#85e7cc' : '#95d9ff'}
                  />
                  <text
                    x="21"
                    y="26"
                    textAnchor="middle"
                    fontWeight="800"
                    fontSize="20"
                    fill="#14213f"
                  >
                    {v}
                  </text>
                </g>
              ))}
            </g>
          ))}
        </>
      )}
      {scene === 'radiation' && (
        <>
          <g transform="translate(68 54)">
            <circle r="28" fill="#ffd25c" stroke="#ff9e46" strokeWidth="4" />
            {Array.from({ length: 12 }, (_, i) => (
              <path
                key={i}
                d="M0 -38V-46"
                transform={'rotate(' + i * 30 + ')'}
                stroke="#ffde74"
                strokeWidth="5"
                strokeLinecap="round"
              />
            ))}
          </g>
          <path
            d="M124 34L199 53M124 55L187 72M119 75L185 94"
            stroke="#ffe084"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <Cell x={244} y={72} />
        </>
      )}
      {scene === 'infectious' && (
        <>
          <Virus x={61} y={68} size={1.15} />
          <Virus x={137} y={36} size={0.67} />
          <Virus x={151} y={96} size={0.55} />
          <Cell x={237} y={66} />
        </>
      )}
      {scene === 'chemical' && (
        <>
          <g transform="translate(78 69) rotate(20)" strokeLinejoin="round">
            <path
              d="M-14 -49H14V-21L41 31Q44 41 32 41H-32Q-44 41 -41 31L-14 -21Z"
              fill="#253763"
              stroke="#c6eaff"
              strokeWidth="4"
            />
            <path d="M-23 5Q-10 -4 22 3L36 34H-36Z" fill="#b8e676" />
            <path d="M-19 -49H19" stroke="#e2f5ff" strokeWidth="6" strokeLinecap="round" />
            <path d="M0 7L13 20L0 33L-13 20Z" fill="white" stroke="#b52d56" strokeWidth="2" />
            <text x="0" y="26" textAnchor="middle" fontWeight="900" fill="#402144">
              !
            </text>
          </g>
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              d="M0 -11Q-14 7 0 9Q14 7 0 -11"
              transform={'translate(' + (133 + i * 21) + ' ' + (i % 2 ? 80 : 50) + ')'}
              fill="#b8e676"
            />
          ))}
          <Cell x={248} y={68} />
        </>
      )}
    </svg>
  );
}
