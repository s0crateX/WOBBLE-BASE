import { complementDna } from '../lib/genetics';

const top = 'ATGCCA';
const bottom = complementDna(top);
// The fork moves right. Each lagging fragment grows back toward the previous one.
export const sites = [0, 1, 2, 3, 4, 5, 2, 1, 0, 5, 4, 3].map((column, index) => ({
  column,
  template: (index < 6 ? top : bottom)[column],
  match: (index < 6 ? bottom : top)[column],
}));

const original = '#75dafa';
const fresh = '#77edbc';

export function GrowthPicture({ revealed }: { revealed: boolean }) {
  return (
    <svg
      className="rep-picture"
      viewBox="0 0 342 130"
      role="img"
      aria-label={
        revealed
          ? 'One cell copies its DNA before dividing into two cells with matching genetic instructions.'
          : 'One growing cell and two new cells. What will each inherit?'
      }
    >
      <defs>
        <radialGradient id="cell4" cx=".35" cy=".3" r=".75">
          <stop stopColor="#a2ecff" />
          <stop offset="1" stopColor="#2680bb" />
        </radialGradient>
        <g id="copy4">
          <path
            d="M-8 -10L7 10M8 -10L-7 10"
            stroke="#ff96c3"
            strokeWidth="6"
            strokeLinecap="round"
          />
        </g>
      </defs>
      <path
        d="M117 65H159Q170 65 184 48L194 36H225M159 65Q170 65 184 82L194 94H225M216 30L225 36L216 42M216 88L225 94L216 100"
        fill="none"
        stroke="#9dadde"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {[
        [72, 65, 1.25],
        [264, 34, 0.89],
        [264, 96, 0.89],
      ].map(([x, y, s], i) => (
        <g key={i} transform={'translate(' + x + ' ' + y + ') scale(' + s + ')'}>
          <ellipse rx="37" ry="32" fill="url(#cell4)" stroke="#a3e9ff" strokeWidth="2" />
          <path
            d="M-27 -13Q-18 -26 -3 -26"
            stroke="#e0fbff"
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
          />
          <circle r="18" fill="#52399a" stroke="#c7afff" strokeWidth="2" />
          {i === 0 || revealed ? (
            <use href="#copy4" />
          ) : (
            <text textAnchor="middle" y="7" fontSize="20" fontWeight="800" fill="white">
              ?
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

function Fork({ placed }: { placed: number }) {
  const open = placed >= 2;
  return (
    <>
      <text x="16" y="19">
        {open ? 'Replication fork' : 'Original DNA'}
      </text>
      <g strokeLinecap="round" fill="none">
        {open && (
          <>
            {[-1, 1].map((sign) => (
              <g key={sign} transform={'translate(0 96) scale(1 ' + sign + ')'}>
                <path d="M20 64H127Q169 64 206 0" stroke={original} strokeWidth="6" />
                {Array.from({ length: 11 }, (_, i) => (
                  <path
                    key={i}
                    d={'M' + (22 + i * 11) + ' 62v-13'}
                    stroke={i % 2 ? '#aa9aff' : '#fb9ac4'}
                    strokeWidth="6"
                  />
                ))}
                {placed === 3 &&
                  (sign === -1 ? [23] : [60, 123]).map((x) => (
                    <path key={x} d={'M' + x + ' 39h21'} stroke="#ffce61" strokeWidth="7" />
                  ))}
              </g>
            ))}
          </>
        )}
        {Array.from({ length: open ? 13 : 33 }, (_, i) => {
          const height = 24 * Math.sin((i * Math.PI) / 8);
          return (
            <path
              key={i}
              d={'M' + ((open ? 206 : 16) + i * 9.5) + ' ' + (96 - height) + 'v' + height * 2}
              stroke={['#9f93f9', '#ff93c4', '#ffce61', '#80edc2'][i % 4]}
              strokeWidth="5"
            />
          );
        })}
        {[-1, 1].map((sign) => (
          <polyline
            key={sign}
            points={Array.from({ length: open ? 49 : 129 }, (_, i) =>
              [
                (open ? 206 : 16) + (i * 9.5) / 4,
                96 + sign * 24 * Math.sin((i * Math.PI) / 32),
              ].join(','),
            ).join(' ')}
            stroke={original}
            strokeWidth="5"
          />
        ))}
      </g>
      {open && (
        <text x="18" y="187">
          {placed === 3 ? 'Yellow marks RNA primers' : 'Separated templates'}
        </text>
      )}
      {!open && (
        <text x="16" y="177">
          {placed === 0 ? 'Relieve twisting' : 'Open the two strands'}
        </text>
      )}
    </>
  );
}

function Copies({ built, sealed }: { built: number; sealed: boolean }) {
  const site = sites[built];
  return (
    <>
      {[0, 1].map((row) => {
        const y = row ? 132 : 38;
        const pieces = row === 1 && !sealed;
        const count = Math.min(6, Math.max(0, built - row * 6));
        return (
          <g key={row}>
            <text x="16" y={y - 16}>
              {sealed
                ? 'Copy ' + (row + 1)
                : row
                  ? 'Lagging · fragments ←'
                  : 'Leading · continuous →'}
            </text>
            <text x="326" y={y - 16} textAnchor="end" fill={fresh}>
              {count} / 6
            </text>
            {[0, 1].map((line) => {
              const old = line === row;
              const cy = y + line * 35 + 7;
              const color = old ? original : fresh;
              return (
                <g key={line} transform={'translate(0 ' + cy + ')'}>
                  <text x="9" y="5" fill={color}>
                    {line ? '5′' : '3′'}
                  </text>
                  <text x="320" y="5" fill={color}>
                    {line ? '3′' : '5′'}
                  </text>
                  {(line ? bottom : top).split('').map((v, i) => {
                    const filled = old || sites.slice(6 * row, built).some((s) => s.column === i);
                    const active = !sealed && Math.floor(built / 6) === row && site?.column === i;
                    const x = 51 + 48 * i;
                    const link =
                      filled &&
                      i !== 5 &&
                      (old ||
                        ((!pieces || i !== 2) &&
                          sites.slice(6 * row, built).some((s) => s.column === i + 1)));
                    return (
                      <g key={i} transform={'translate(' + x + ' 0)'}>
                        {link && <path d="M15 0H33" stroke={color} strokeWidth="4" />}
                        <rect
                          x="-17"
                          y="-13"
                          width="34"
                          height="26"
                          rx="7"
                          fill={active ? '#ffda67' : filled ? color : '#293754'}
                          stroke={filled || active ? 'none' : '#7383a9'}
                          strokeDasharray="3 2"
                        />
                        <text
                          y="5"
                          textAnchor="middle"
                          fill={filled || active ? '#101931' : '#c3cdeb'}
                        >
                          {filled ? v : active ? '?' : '·'}
                        </text>
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </g>
        );
      })}
    </>
  );
}

export function ReplicationDiagram({
  placed,
  built,
  target,
}: {
  placed: number;
  built: number;
  target?: React.ReactNode;
}) {
  const sealed = placed === 5;
  return (
    <div className="rep-diagram">
      <svg
        viewBox="0 0 342 196"
        role="img"
        aria-label={
          sealed
            ? 'Two identical DNA molecules. Each contains one original and one new strand.'
            : placed < 2
              ? 'Double helix'
              : placed < 4
                ? 'Unzipped replication fork'
                : 'Leading and lagging strands. ' + built + ' of 12 bases paired.'
        }
        fill="white"
        fontSize="14"
        fontWeight="700"
      >
        {placed < 4 ? <Fork placed={placed} /> : <Copies built={built} sealed={sealed} />}
        {!target && placed === 4 && built === 12 && (
          <path
            d="M171 120v14m-4 -4 4 4 4 -4"
            stroke="#ffda67"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />
        )}
      </svg>
      {target && (
        <div
          className="rep-anchor"
          style={{
            left: [76, 28, 11, 23, 50][placed] + '%',
            top: [49, 49, 19, 29, 72][placed] + '%',
          }}
        >
          {target}
        </div>
      )}
    </div>
  );
}
