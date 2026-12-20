import { useId, useState } from 'react';
import type { ChromoCard } from '../lib/curriculum';

const colors: Record<string, string> = {
  A: '#91dcff',
  B: '#ffca75',
  C: '#ff9fc6',
  D: '#87e8c3',
  E: '#c4b0ff',
  F: '#ffe786',
  X: '#f9ad93',
  Y: '#93e4ec',
};

// Both views use the same scale, so a deletion visibly shortens the arm.
// The constriction is anchored just before F, outside every edited interval.
function Chromosome({
  row,
  reversed,
  affected,
  tilt,
}: {
  row: string[];
  reversed: boolean;
  affected: number[];
  tilt: number;
}) {
  const id = useId().replace(/:/g, '');
  const end = row.length * 32;
  const neck = end - 32;
  const depth = Math.sin(tilt);
  const spread = 5 * Math.cos(tilt);
  const outline = `M12 -10 Q0 -10 0 0 T12 10 H${neck - 15} Q${neck} 10 ${neck} 5 Q${neck} 10 ${neck + 13} 10 H${end - 10} q10 0 10 -10 t-10 -10 H${neck + 13} Q${neck} -10 ${neck} -5 Q${neck} -10 ${neck - 15} -10 Z`;
  return (
    <svg
      className="chromosome-model"
      viewBox="0 0 270 80"
      role="img"
      aria-label={row.join(', ') + (reversed ? '. D, C and B point left.' : '')}
    >
      <defs>
        <clipPath id={id + 'arm'}>
          <path d={outline} />
        </clipPath>
        <linearGradient id={id + 'shine'} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#101337" stopOpacity=".4" />
          <stop offset=".26" stopColor="white" stopOpacity=".58" />
          <stop offset=".5" stopColor="white" stopOpacity="0" />
          <stop offset="1" stopColor="#050d36" stopOpacity=".68" />
        </linearGradient>
      </defs>
      <g transform="translate(7 27)">
        {[-1, 1].map((side) => (
          <g
            key={side}
            transform={
              'translate(' +
              neck +
              ' 0) scale(' +
              (1 + depth * side * 0.025) +
              ' ' +
              (1 + side * depth * 0.12) +
              ') translate(' +
              -neck +
              ' 0)'
            }
          >
            <g
              transform={
                'translate(' +
                neck +
                ' 0) rotate(' +
                -side * spread +
                ' ) translate(' +
                -neck +
                ' 0)'
              }
              clipPath={'url(#' + id + 'arm)'}
            >
              {row.map((v, i) => (
                <rect
                  key={i}
                  x={32 * i}
                  y="-11"
                  width="32"
                  height="22"
                  fill={colors[v]}
                  stroke="#152752"
                  strokeWidth=".8"
                />
              ))}
              <path d={outline} fill={'url(#' + id + 'shine)'} />
            </g>
          </g>
        ))}
        <circle cx={neck} cy="0" r="5" fill="#fff4ad" stroke="#6f527f" />
        {row.map((v, i) => (
          <g key={i} transform={'translate(' + (i * 32 + 16) + ' 36)'}>
            <text fill={colors[v]} textAnchor="middle" fontSize="15" fontWeight="800">
              {v}
            </text>
            <path
              d="M-9 8H9L5 5M9 8L5 11"
              stroke={colors[v]}
              fill="none"
              strokeWidth="1.6"
              transform={reversed && i >= 1 && i <= 3 ? 'scale(-1 1)' : undefined}
            />
            {affected.includes(i) && (
              <rect
                x="-14"
                y="-15"
                width="28"
                height="30"
                rx="7"
                stroke="#ffda69"
                strokeWidth="2"
                fill="none"
              />
            )}
          </g>
        ))}
      </g>
    </svg>
  );
}

export function ChromosomeCompare({ card, reveal }: { card: ChromoCard; reveal: boolean }) {
  const [tilt, setTilt] = useState(0.28);
  const highlights = {
    deletion: [[2], []],
    duplication: [
      [1, 2],
      [1, 2, 3, 4],
    ],
    inversion: [
      [1, 2, 3],
      [1, 2, 3],
    ],
    translocation: [
      [3, 4],
      [3, 4],
    ],
  }[card.type];
  return (
    <div className="s6-board chromosome-view">
      {[card.normal, card.mutated].map((row, i) => (
        <div key={i}>
          <div className="s6-label">
            <strong>{i ? 'Changed' : 'Original'} chromosome</strong>
            <span>{row.length} bands</span>
          </div>
          <Chromosome
            row={row}
            reversed={i === 1 && card.type === 'inversion'}
            affected={reveal ? highlights[i] : []}
            tilt={tilt}
          />
        </div>
      ))}
      <label>
        Rotate pair
        <input
          type="range"
          aria-label="Rotate both chromosomes"
          min={0}
          max={85}
          value={Math.round((tilt * 180) / Math.PI)}
          onChange={(e) => setTilt((Number(e.target.value) * Math.PI) / 180)}
        />
      </label>
      {card.type === 'translocation' && <p>X and Y came from another chromosome.</p>}
    </div>
  );
}

export function pictureRows(card: ChromoCard) {
  return [0, 1, 2, 3].map((i) => {
    const before = card.normal;
    const after = before.slice();
    switch (card.type) {
      case 'deletion':
        after.splice(i, 1);
        break;
      case 'duplication':
        after.splice(i, 0, before[i]);
        break;
      case 'inversion':
        after.splice(i, 3, ...before.slice(i, i + 3).reverse());
        break;
      case 'translocation':
        after.splice(i, 2, 'X', 'Y');
        break;
    }
    return [before, after];
  });
}

// Four independent examples of the same structural change, with the reference
// above its edited partner. Keep common bands aligned across both rows.
export function PictureClues({ card }: { card: ChromoCard }) {
  const shine = useId();
  return (
    <div className="s6-board picture-clues">
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <linearGradient id={shine} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#fff" stopOpacity=".54" />
            <stop offset=".4" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#111637" stopOpacity=".58" />
          </linearGradient>
        </defs>
      </svg>
      <div className="picture-grid">
        {pictureRows(card).map(([before, after], i) => {
          return (
            <svg
              key={i}
              role="img"
              aria-label={before.join(' ') + ' becomes ' + after.join(' ')}
              viewBox="0 0 160 76"
            >
              {[before, after].map((row, r) => (
                <g key={r} transform={'translate(6 ' + (7 + r * 36) + ')'}>
                  {row.map((v, j) => (
                    <g key={j} transform={'translate(' + j * 21 + ' 0)'}>
                      <g transform="translate(0 1)">
                        {[-1, 1].map((side) => (
                          <g key={side} transform={'translate(0 ' + (11 + side * 5) + ')'}>
                            <rect
                              y="-6"
                              width="21"
                              height="12"
                              rx={j === 0 || j === row.length - 1 ? 5 : 2}
                              fill={colors[v]}
                            />
                            <rect
                              y="-6"
                              width="21"
                              height="12"
                              rx={j === 0 || j === row.length - 1 ? 5 : 2}
                              fill={'url(#' + shine + ')'}
                            />
                          </g>
                        ))}
                      </g>
                      <text
                        stroke={colors[v]}
                        strokeWidth="3"
                        paintOrder="stroke"
                        x="10"
                        y="18"
                        textAnchor="middle"
                        fontSize="14"
                        fontWeight="800"
                        fill="#171f43"
                      >
                        {v}
                      </text>
                    </g>
                  ))}
                </g>
              ))}
            </svg>
          );
        })}
      </div>
      <p>Top is original. Bottom is changed. Find the same kind of change in all four.</p>
    </div>
  );
}
