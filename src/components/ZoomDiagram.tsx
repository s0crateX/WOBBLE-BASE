import { B_DNA_TWIST, DNA_BASE_INFO, GENE_EXCERPT, ORGANIZATION_DNA } from '../lib/genetics';

function helixOffset(index: number) {
  return 58 * Math.cos((index - (ORGANIZATION_DNA.length - 1) / 2) * B_DNA_TWIST);
}

export function ZoomDiagram({
  zoomIdx,
  level,
  mystery = false,
}: {
  zoomIdx: number;
  level: { name: string };
  mystery?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 380 285"
      className={mystery ? 'zoom-art mystery-art' : 'zoom-art'}
      role="img"
      aria-label={
        mystery
          ? [
              'A round blue structure enclosing a purple center',
              'A purple compartment containing several X shapes',
              'A banded X with two joined halves',
              'Two strands twisted around paired bases',
              'A highlighted section of paired bases',
            ][zoomIdx]
          : `Illustration of ${level.name}`
      }
    >
      <defs>
        <radialGradient id="s2-cell-bg" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="#BAE6FD" />
          <stop offset="100%" stopColor="#38BDF8" />
        </radialGradient>
        <radialGradient id="s2-nuc-bg" cx="45%" cy="40%" r="58%">
          <stop offset="0%" stopColor="#DDD6FE" />
          <stop offset="100%" stopColor="#7C5CFF" />
        </radialGradient>
        <linearGradient id="s2-chrom" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F472B6" />
          <stop offset="100%" stopColor="#DB2777" />
        </linearGradient>
      </defs>

      {zoomIdx < 3 && (
        <>
          <circle cx="190" cy="142" r="134" fill="#1E293B" stroke="#334155" strokeWidth="2" />
          <line
            x1="56"
            y1="142"
            x2="324"
            y2="142"
            stroke="#334155"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
          <line
            x1="190"
            y1="10"
            x2="190"
            y2="274"
            stroke="#334155"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
        </>
      )}

      {/* LEVEL 0: LIVING EUKARYOTIC CELL */}
      {zoomIdx === 0 && (
        <g className="animate-wb-pop">
          {/* Double phospholipid cell membrane */}
          <ellipse
            cx="190"
            cy="142"
            rx="136"
            ry="104"
            fill="url(#s2-cell-bg)"
            stroke="#0284C7"
            strokeWidth="7"
          />
          <ellipse
            cx="190"
            cy="142"
            rx="128"
            ry="96"
            fill="none"
            stroke="#E0F2FE"
            strokeWidth="2"
            strokeDasharray="5 4"
          />
          {/* Mitochondria with inner cristae */}
          <g transform="translate(88 100) rotate(-25)">
            <rect
              x="-24"
              y="-11"
              width="48"
              height="22"
              rx="11"
              fill="#FB923C"
              stroke="#7C2D12"
              strokeWidth="2"
            />
            <path
              d="M -16 0 Q -10 -7 -4 0 T 8 0 T 18 0"
              fill="none"
              stroke="#FFF7ED"
              strokeWidth="2"
            />
          </g>
          <g transform="translate(285 182) rotate(20)">
            <rect
              x="-22"
              y="-10"
              width="44"
              height="20"
              rx="10"
              fill="#FB923C"
              stroke="#7C2D12"
              strokeWidth="2"
            />
            <path
              d="M -14 0 Q -8 -6 -2 0 T 10 0 T 16 0"
              fill="none"
              stroke="#FFF7ED"
              strokeWidth="2"
            />
          </g>
          {/* Endoplasmic reticulum folds */}
          <path
            d="M 118 178 Q 145 204 184 198 Q 222 192 248 206"
            fill="none"
            stroke="#0369A1"
            strokeWidth="4"
            strokeLinecap="round"
            opacity="0.6"
          />
          <path
            d="M 124 190 Q 155 215 194 208 Q 230 202 254 214"
            fill="none"
            stroke="#0369A1"
            strokeWidth="3.5"
            strokeLinecap="round"
            opacity="0.45"
          />
          {/* Central Nucleus preview */}
          <circle
            cx="190"
            cy="136"
            r="54"
            fill="url(#s2-nuc-bg)"
            stroke="#241C47"
            strokeWidth="3.5"
          />
          <circle cx="190" cy="136" r="16" fill="#4C1D95" opacity="0.55" />
          {/* Tiny chromosomes inside */}
          <path
            d="M 168 122 L 180 138 M 180 122 L 168 138"
            stroke="#F472B6"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M 202 134 L 214 150 M 214 134 L 202 150"
            stroke="#F472B6"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <text x="190" y="266" textAnchor="middle" fontSize="14" fontWeight="800" fill="#E0F2FE">
            Cell membrane, mitochondria and nucleus
          </text>
        </g>
      )}

      {/* LEVEL 1: NUCLEUS VAULT */}
      {zoomIdx === 1 && (
        <g className="animate-wb-pop">
          {/* Double nuclear envelope with pores */}
          <circle
            cx="190"
            cy="142"
            r="102"
            fill="url(#s2-nuc-bg)"
            stroke="#4C1D95"
            strokeWidth="8"
          />
          <circle
            cx="190"
            cy="142"
            r="93"
            fill="none"
            stroke="#F5F3FF"
            strokeWidth="2.5"
            strokeDasharray="10 8"
          />
          {/* Nucleolus */}
          <circle cx="222" cy="112" r="24" fill="#5B21B6" opacity="0.65" />
          <text x="222" y="116" textAnchor="middle" fontSize="9" fontWeight="800" fill="#EDE9FE">
            Nucleolus
          </text>
          {/* Pairs of chromosomes inside nucleus */}
          {[
            [145, 118, 0.85],
            [168, 168, 0.92],
            [225, 166, 0.8],
            [134, 156, 0.72],
          ].map(([cx, cy, sc], idx) => (
            <g key={idx} transform={`translate(${cx} ${cy}) scale(${sc})`}>
              <path
                d="M -12 -18 Q -2 0 -12 18"
                fill="none"
                stroke="#FF4FA3"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <path
                d="M 12 -18 Q 2 0 12 18"
                fill="none"
                stroke="#F472B6"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <circle cx="0" cy="0" r="4.5" fill="#FFD23F" stroke="#241C47" strokeWidth="1.5" />
            </g>
          ))}
          <text x="190" y="266" textAnchor="middle" fontSize="14" fontWeight="800" fill="#EDE9FE">
            Nucleus and chromosomes
          </text>
        </g>
      )}

      {/* LEVEL 2: G-BANDED METAPHASE CHROMOSOME */}
      {zoomIdx === 2 && (
        <g className="animate-wb-pop">
          {/* Left & Right Sister Chromatids */}
          <path
            d="M 142 38 Q 178 142 142 240"
            fill="none"
            stroke="url(#s2-chrom)"
            strokeWidth="28"
            strokeLinecap="round"
          />
          <path
            d="M 238 38 Q 202 142 238 240"
            fill="none"
            stroke="url(#s2-chrom)"
            strokeWidth="28"
            strokeLinecap="round"
          />
          {/* Cytogenetic G-bands */}
          {[62, 92, 184, 214].map((y, idx) => (
            <g key={idx}>
              <line
                x1={idx < 2 ? 139 : 141}
                y1={y}
                x2={idx < 2 ? 165 : 167}
                y2={y}
                stroke="#831843"
                strokeWidth="6"
                opacity="0.65"
              />
              <line
                x1={idx < 2 ? 215 : 213}
                y1={y}
                x2={idx < 2 ? 241 : 239}
                y2={y}
                stroke="#831843"
                strokeWidth="6"
                opacity="0.65"
              />
            </g>
          ))}
          {/* Telomere protective caps */}
          <circle cx="142" cy="38" r="10" fill="#FFD23F" stroke="#241C47" strokeWidth="2" />
          <circle cx="238" cy="38" r="10" fill="#FFD23F" stroke="#241C47" strokeWidth="2" />
          <circle cx="142" cy="240" r="10" fill="#FFD23F" stroke="#241C47" strokeWidth="2" />
          <circle cx="238" cy="240" r="10" fill="#FFD23F" stroke="#241C47" strokeWidth="2" />
          {/* Centromere */}
          <ellipse
            cx="190"
            cy="140"
            rx="22"
            ry="12"
            fill="#38BDF8"
            stroke="#241C47"
            strokeWidth="3"
          />
          <text x="124" y="42" textAnchor="end" fontSize="10" fontWeight="800" fill="#FDE047">
            Telomere
          </text>
          <text x="248" y="144" fontSize="10" fontWeight="800" fill="#7DD3FC">
            Centromere
          </text>
          <text x="190" y="268" textAnchor="middle" fontSize="14" fontWeight="800" fill="#FBCFE8">
            Chromosome during cell division
          </text>
        </g>
      )}

      {zoomIdx === 3 && (
        <g className="animate-wb-pop" strokeLinecap="round">
          {ORGANIZATION_DNA.map((base, i) => {
            const x = 43 + 21 * i;
            const h = helixOffset(i);
            if (Math.abs(h) < 10) return null;
            const { color, pair, hBonds } = DNA_BASE_INFO[base];
            const gap = Math.sign(h) * 7;
            return (
              <g key={i} transform={`translate(${x} 142)`}>
                <path d={`M0 ${-h} V${-gap}`} stroke={color} strokeWidth="7" />
                <path d={`M0 ${h} V${gap}`} stroke={DNA_BASE_INFO[pair].color} strokeWidth="7" />
                {Array.from({ length: hBonds }, (_, j) => (
                  <circle key={j} cx={(j - (hBonds - 1) / 2) * 4} cy="0" r="1.5" fill="#bae6fd" />
                ))}
              </g>
            );
          })}
          {['#7C5CFF', '#FB923C'].map((color, side) => (
            <polyline
              key={color}
              fill="none"
              stroke={color}
              strokeWidth="8"
              points={Array.from({ length: (ORGANIZATION_DNA.length - 1) * 6 + 1 }, (_, j) =>
                [43 + (21 * j) / 6, 142 + (side ? 1 : -1) * helixOffset(j / 6)].join(','),
              ).join(' ')}
            />
          ))}
        </g>
      )}

      {zoomIdx === 4 && (
        <g className="animate-wb-pop">
          {[113, 171].map((y) => (
            <g key={y} strokeLinecap="round" strokeWidth="6">
              <path d={`M24 ${y} H356`} stroke="#64748B" />
              <path d={`M60 ${y} H320`} stroke="#22C58B" />
            </g>
          ))}
          <g transform="translate(0 -13)">
            {/* 9 base-pair gene sequence grouped into 3 triplets */}
            {GENE_EXCERPT.map((base, idx) => {
              const pair = DNA_BASE_INFO[base].pair;
              const x = 78 + idx * 27 + Math.floor(idx / 3) * 8;
              return (
                <g key={idx}>
                  <rect
                    x={x - 9}
                    y="129"
                    width="18"
                    height="23"
                    rx="4"
                    fill={DNA_BASE_INFO[base].color}
                    stroke="#0F172A"
                    strokeWidth="1.5"
                  />
                  <text
                    x={x}
                    y="145"
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="900"
                    fill="#0F172A"
                  >
                    {base}
                  </text>
                  <rect
                    x={x - 9}
                    y="158"
                    width="18"
                    height="23"
                    rx="4"
                    fill={DNA_BASE_INFO[pair].color}
                    stroke="#0F172A"
                    strokeWidth="1.5"
                  />
                  <text
                    x={x}
                    y="174"
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="900"
                    fill="#0F172A"
                  >
                    {pair}
                  </text>
                </g>
              );
            })}
          </g>
        </g>
      )}
    </svg>
  );
}
