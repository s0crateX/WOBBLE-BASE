import { MutationPicture } from './MutationPictures';
import type { MutagenCause } from '../lib/curriculum';

export function RecallArt({ cause }: { cause: MutagenCause }) {
  if (cause !== 'chemical') return <MutationPicture scene={cause} />;
  return (
    <svg
      className="s6-picture"
      viewBox="0 0 320 128"
      role="img"
      aria-label="A lit cigarette giving off smoke"
    >
      <g transform="rotate(-9 150 92)">
        <rect x="56" y="84" width="170" height="20" rx="4" fill="#f8f4de" />
        <path d="M60 84H103V104H60Q56 104 56 100V88Q56 84 60 84" fill="#eeb55f" />
        <path d="M111 84V104" stroke="#ad986c" strokeWidth="3" />
        <rect x="212" y="84" width="18" height="20" rx="4" fill="#ff7659" />
        <path d="M226 84L236 88L232 96L236 102L225 104" fill="#adb1ba" />
      </g>
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d="M220 69C245 53 192 45 218 29Q240 16 212 8"
          transform={'translate(' + i * 13 + ' ' + -i * 2 + ')'}
          fill="none"
          stroke="#d4dff6"
          strokeWidth={7 - i}
          opacity={0.75 - i * 0.2}
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}
function Particle({ x, y }: { x: number; y: number }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ')'}>
      {Array.from({ length: 8 }, (_, i) => (
        <path
          key={i}
          d="M0 -13V-21M-3 -21H3"
          stroke="#ffc0d3"
          strokeWidth="3"
          transform={'rotate(' + i * 45 + ')'}
        />
      ))}
      <circle r="16" fill="#f36b98" />
      <path d="M-10 0Q-3 -13 1 0T10 0" fill="none" stroke="#701d57" strokeWidth="3" />
    </g>
  );
}
function Food({ x, y }: { x: number; y: number }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ')'} stroke="#ffdc83" strokeWidth="3" fill="#e7a84d">
      <path d="M0 0H34" />
      {[0, 17, 34].map((i) => (
        <circle key={i} cx={i} r="6" />
      ))}
    </g>
  );
}
export function BenefitArt({ index, present }: { index: number; present: boolean }) {
  const alts = [
    'Lactase enzyme and milk sugar',
    'Red blood cells and malaria exposure',
    'Immune cell without functional CCR5 receptors',
    'Bacteria and nylon byproducts',
  ];
  return (
    <svg
      className="benefit-art"
      viewBox="0 0 340 132"
      role="img"
      aria-label={
        alts[index] + (present ? ', with exposure or resource' : ', without exposure or resource')
      }
    >
      <defs>
        <radialGradient id="b7-red">
          <stop stopColor="#b53250" />
          <stop offset=".7" stopColor="#ff908c" />
          <stop offset="1" stopColor="#d8405d" />
        </radialGradient>
        <linearGradient id="b7-green" x2="0" y2="1">
          <stop stopColor="#95efd6" />
          <stop offset="1" stopColor="#25b5aa" />
        </linearGradient>
      </defs>
      {index === 0 && (
        <>
          <g transform="translate(226 65)">
            <path
              d="M-15 -42C25 -62 65 -28 53 11S10 59 -22 45Q-67 27 -45 1L-23 1Q-12 17 0 4Q11 -11 -12 -15L-36 -15Q-45 -34 -15 -42"
              fill="url(#b7-green)"
              stroke="#bef6e8"
              strokeWidth="2"
            />
            <path
              d="M9 -26Q32 -18 30 5"
              fill="none"
              stroke="#d7fff3"
              strokeLinecap="round"
              strokeWidth="6"
            />
          </g>
          {present && (
            <g className="b7-arrive">
              <path
                d="M49 20H82V38L97 61V107Q97 113 90 113H40Q33 113 33 107V61L49 38Z"
                fill="#c3eaff"
                stroke="#84cbff"
                strokeWidth="3"
              />
              <path d="M38 63Q55 55 92 64V108H38Z" fill="#fff" />
              <rect x="45" y="15" width="41" height="13" rx="4" fill="#818bff" />
              <text x="65" y="91" fill="#334684" fontSize="14" textAnchor="middle" fontWeight="800">
                Milk
              </text>
              <path d="M117 64H147" stroke="#b1c2ed" strokeWidth="3" strokeDasharray="4 5" />
              <circle cx="161" cy="59" r="10" fill="#ffce69" />
              <circle cx="181" cy="59" r="10" fill="#ff9e7e" />
            </g>
          )}
        </>
      )}
      {index === 1 && (
        <>
          {[
            [195, 38, -24],
            [274, 74, 24],
            [174, 100, 12],
          ].map(([x, y, a]) => (
            <ellipse
              key={x}
              cx={x}
              cy={y}
              rx="45"
              ry="27"
              transform={'rotate(' + a + ' ' + x + ' ' + y + ')'}
              fill="url(#b7-red)"
            />
          ))}
          {present && (
            <g
              className="b7-arrive"
              transform="translate(77 61)"
              stroke="#e4e7ff"
              strokeWidth="3"
              fill="#cbd3fc"
              strokeLinecap="round"
            >
              <path
                d="M-5 3Q-49 -45 -29 -43T7 -3Q12 -58 30 -45T8 3Z"
                fill="#9ab9e5"
                fillOpacity=".7"
              />
              <path
                d="M-16 4L-39 16L-47 43M2 4L-7 29L-1 48M12 3L31 20L40 42M15 0L54 11"
                fill="none"
              />
              <ellipse rx="30" ry="7" fill="#d09d65" />
              <circle cx="25" r="8" />
            </g>
          )}
        </>
      )}
      {index === 2 && (
        <>
          <circle cx="290" cy="70" r="96" fill="#3974aa" stroke="#88ceff" strokeWidth="8" />
          <circle cx="292" cy="68" r="43" fill="#55469d" stroke="#a598fb" strokeWidth="4" />
          <path
            d="M272 54L284 81M284 54L272 81M302 53L313 77M313 53L302 77"
            stroke="#ffacda"
            strokeWidth="6"
            strokeLinecap="round"
          />
          {present && (
            <g className="b7-arrive">
              <Particle x={56} y={39} />
              <Particle x={93} y={96} />
              <Particle x={147} y={62} />
              <path d="M179 44V80" stroke="#ffde85" strokeWidth="5" strokeLinecap="round" />
            </g>
          )}
        </>
      )}
      {index === 3 && (
        <>
          {[
            [213, 40, -23],
            [257, 93, 13],
          ].map(([x, y, a]) => (
            <g key={x} transform={'translate(' + x + ' ' + y + ') rotate(' + a + ')'}>
              <path d="M33 0Q56 19 62 3T83 1" stroke="#5fcec0" strokeWidth="3" fill="none" />
              <rect
                x="-42"
                y="-20"
                width="84"
                height="40"
                rx="20"
                fill="url(#b7-green)"
                stroke="#baf8e0"
                strokeWidth="2"
              />
              <path
                d="M-27 3Q-15 -17 -4 0T17 1T28 0"
                stroke="#176e7c"
                strokeWidth="4"
                fill="none"
              />
            </g>
          ))}
          {present && (
            <g className="b7-arrive">
              <Food x={30} y={38} />
              <Food x={97} y={67} />
              <Food x={48} y={96} />
            </g>
          )}
        </>
      )}
      {!present && (
        <g className="b7-fade" fill="#cdd9fb" textAnchor="middle" fontSize="14" fontWeight="700">
          <path d="M44 48H110" stroke="#8aa2d1" strokeWidth="2" strokeDasharray="4 4" />
          <text x="77" y="77">
            {['No dairy', 'No malaria', 'No exposure', 'No nylon waste'][index]}
          </text>
        </g>
      )}
    </svg>
  );
}
