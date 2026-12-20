import type { GeneCaseId } from '../lib/storage';
import { useId } from 'react';

export function OutcomeScene({
  id,
  changed = false,
  low = false,
  label,
}: {
  id: GeneCaseId;
  changed?: boolean;
  low?: boolean;
  label: string;
}) {
  const key = useId().replace(/:/g, '');
  const fill = (name: string) => 'url(#' + key + name + ')';
  return (
    <svg
      className="o-scene"
      viewBox="0 0 330 116"
      role="img"
      aria-label={id === 'MC1R' ? (changed ? 'Sandy' : 'Brown') + ' rat. ' + label : label}
    >
      <defs>
        <radialGradient id={key + 'r'}>
          <stop stopColor="#a82852" />
          <stop offset=".7" stopColor="#ff746e" />
          <stop offset="1" stopColor="#dc3858" />
        </radialGradient>
        <linearGradient id={key + 'c'} x2=".4" y2="1">
          <stop stopColor="#b9ffec" />
          <stop offset="1" stopColor="#19aaa6" />
        </linearGradient>
        <linearGradient id={key + 'sky'} x2="0" y2="1">
          <stop stopColor="#69bdee" />
          <stop offset="1" stopColor="#fff4b9" />
        </linearGradient>
      </defs>
      {id === 'HBB' && (
        <>
          <path
            fill="#692846"
            stroke="#dc5475"
            strokeWidth="4"
            d="M-4 8Q96 2 164 18T334 10V106Q224 114 160 97T-4 106Z"
          />
          <path
            stroke="#ff99a7"
            opacity=".4"
            strokeWidth="2"
            strokeDasharray="6 6"
            d="M0 52Q90 41 165 57T330 55"
          />
          {(low
            ? [
                [50, 37],
                [145, 74],
                [254, 42],
              ]
            : [
                [12, 37],
                [66, 71],
                [109, 34],
                [156, 63],
                [185, 40],
                [227, 78],
                [282, 47],
                [323, 82],
              ]
          ).map(([x, y], i) => (
            <g
              key={i}
              transform={'translate(' + x + ' ' + y + ') rotate(' + (i % 2 ? 24 : -24) + ')'}
            >
              {changed && !low && i > 1 && i < 6 ? (
                <path
                  className="o-grow"
                  fill="#fc5365"
                  stroke="#ffa3a2"
                  strokeWidth="2"
                  d="M-23 -12Q-11 29 25 -5Q-7 6 -23 -12Z"
                />
              ) : (
                <ellipse
                  className={changed && !low ? 'o-jam' : 'o-flow'}
                  rx="22"
                  ry="13"
                  fill={fill('r')}
                  stroke="#ff9295"
                />
              )}
            </g>
          ))}
        </>
      )}
      {id === 'CFTR' && (
        <>
          {[0, 1].map((j) => (
            <g key={j}>
              {Array.from({ length: 24 }, (_, i) => (
                <g key={i} transform={'translate(' + i * 14 + ' ' + (j ? 77 : 46) + ')'}>
                  <path
                    stroke="#688bc5"
                    strokeWidth="3"
                    d={j ? 'M-2 0v-15M2 0v-15' : 'M-2 0v15M2 0v15'}
                  />
                  <circle r="5" fill="#87c3fa" />
                </g>
              ))}
            </g>
          ))}
          <rect x="128" y="34" width="74" height="53" rx="14" fill="#14233f" />
          {[0, 1].map((j) => (
            <rect
              key={j}
              x={j ? (changed ? 164 : 179) : 123}
              y="31"
              width={changed ? 42 : 30}
              height="60"
              rx="12"
              fill={fill('c')}
            />
          ))}
          {[0, 1, 2].map((i) => (
            <g
              key={i}
              transform={
                'translate(' +
                (changed ? 125 + i * 34 : 166) +
                ' ' +
                (changed ? 103 : 33 + i * 34) +
                ')'
              }
            >
              <g className={changed ? 'o-jam' : 'o-ion'}>
                <circle r="8" fill="#ffda68" />
                <path d="M-4 0h8" stroke="#624318" strokeWidth="2" />
              </g>
            </g>
          ))}
          <path
            className="o-mucus"
            fill={changed ? '#ffbd54' : '#7ce3f4'}
            opacity=".85"
            d={
              changed
                ? 'M0 0H330V37Q275 21 212 38T96 34T0 40Z'
                : 'M0 0H330V12Q275 6 212 12T96 13T0 11Z'
            }
          />
        </>
      )}
      {id === 'TP53' && (
        <>
          {[
            [32, 32],
            [32, 82],
            [90, 56],
            [148, 31],
            [148, 84],
            [209, 55],
            [263, 30],
            [290, 85],
            ...(changed
              ? [
                  [186, 27],
                  [229, 87],
                  [256, 61],
                  [188, 82],
                  [224, 24],
                  [300, 37],
                  [114, 92],
                ]
              : []),
          ].map(([x, y], i) => (
            <g key={i} transform={'translate(' + x + ' ' + y + ')'}>
              <g className="o-grow" style={{ animationDelay: i > 7 ? (i - 8) * 65 + 'ms' : '0ms' }}>
                <circle
                  r="23"
                  fill={changed && i > 2 ? '#a88bf7' : fill('c')}
                  stroke="#e5efff"
                  strokeWidth="1.4"
                />
                <circle r="11" cx="-3" cy="2" fill={changed && i > 2 ? '#6a399f' : '#177d88'} />
                <path
                  d="M-15 -9Q-9 -18 2 -17"
                  stroke="white"
                  strokeWidth="3"
                  opacity=".7"
                  fill="none"
                  strokeLinecap="round"
                />
              </g>
            </g>
          ))}
          {!changed && (
            <path d="M201 47v16m12-16v16" stroke="#ffde74" strokeWidth="6" strokeLinecap="round" />
          )}
        </>
      )}
      {id === 'MC1R' && (
        <>
          <rect width="330" height="116" fill={fill('sky')} />
          <circle cx="266" cy="27" r="17" fill="#fff3b6" />
          <path fill="#a6b871" d="M0 46Q80 28 190 60T330 37V116H0Z" />
          <path fill="#e8bb68" d="M0 73Q120 89 208 61T330 61V116H0Z" />
          <linearGradient id={key + 'coat'} x2="0" y2="1">
            <stop stopColor={changed ? '#ce9045' : '#613d29'} />
            <stop offset=".66" stopColor={changed ? '#f2bf73' : '#9a603b'} />
            <stop offset=".91" stopColor={changed ? '#fff2c9' : '#dbc1a5'} />
          </linearGradient>
          <ellipse cx="161" cy="100" rx="95" ry="6" fill="#643925" opacity=".19" />
          <g className="o-grow" strokeLinecap="round" strokeLinejoin="round">
            <path
              d="M118 76C93 108 29 96 47 77C54 68 79 82 88 69C82 85 56 73 50 80C39 95 95 101 112 71Z"
              fill="#ed9e89"
              stroke="#885248"
            />
            <path d="M120 97h18m43 0h14m-59 3h16m45 0h12" stroke="#bd6d58" strokeWidth="5" />
            <path
              d="M110 83C92 59 107 24 147 26C171 26 190 42 203 41Q225 39 245 70Q241 79 220 78L202 82L201 98H193L186 86Q168 93 146 89L142 98H132L125 86Z"
              fill={fill('coat')}
              stroke="#613c2b"
              strokeWidth="2"
            />
            <path
              d="M199 53C186 48 190 31 201 34Q211 37 205 50"
              fill="#e59181"
              stroke="#764936"
              strokeWidth="3"
            />
            <path d="M197 41Q202 39 202 46" stroke="#ffc1ad" fill="none" strokeWidth="2" />
            <circle cx="219" cy="56" r="4.4" fill="#231734" />
            <circle cx="220" cy="54.5" r="1.3" fill="white" />
            <ellipse cx="244" cy="70" rx="3.4" ry="2.7" fill="#d3736c" />
            <path
              d="M231 69Q248 63 259 66M232 71L261 74M231 73L254 82M228 74L244 86"
              fill="none"
              stroke="#63392d"
            />
          </g>
          {[15, 30, 277, 304, 320].map((x) => (
            <path
              key={x}
              d="M0 0l-9-28L1-9l7-38 1 37 12-21L10 0Z"
              transform={'translate(' + x + ' 116)'}
              fill="#827637"
            />
          ))}
        </>
      )}
    </svg>
  );
}
