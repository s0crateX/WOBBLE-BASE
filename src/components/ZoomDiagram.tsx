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
              'A twisted ladder uncoiling from proteins',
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

      {/* Subtle microscope optical grid & ring */}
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

      {/* LEVEL 3: CHROMATIN HISTONES UNWINDING INTO DOUBLE HELIX */}
      {zoomIdx === 3 && (
        <g className="animate-wb-pop">
          {/* Histone nucleosome spools on left */}
          {[72, 122].map((cx, idx) => (
            <g key={idx}>
              <circle
                cx={cx}
                cy={142 + (idx === 0 ? -18 : 18)}
                r="20"
                fill="#F472B6"
                stroke="#241C47"
                strokeWidth="2.5"
              />
              <path
                d={`M ${cx - 22} ${134 + (idx === 0 ? -18 : 18)} Q ${cx} ${156 + (idx === 0 ? -18 : 18)} ${cx + 22} ${134 + (idx === 0 ? -18 : 18)}`}
                fill="none"
                stroke="#FFD23F"
                strokeWidth="4.5"
              />
            </g>
          ))}
          <text x="96" y="206" textAnchor="middle" fontSize="10" fontWeight="800" fill="#FBCFE8">
            Histone Spools
          </text>

          {/* Unwound Double Helix waves on right */}
          <path
            d="M 146 142 Q 178 72 212 142 T 278 142 T 342 142"
            fill="none"
            stroke="#8B5CF6"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d="M 146 142 Q 178 212 212 142 T 278 142 T 342 142"
            fill="none"
            stroke="#FB923C"
            strokeWidth="7"
            strokeLinecap="round"
          />
          {[164, 180, 196, 230, 246, 262, 296, 312, 326].map((x, idx) => {
            const colors = ['#FFD23F', '#2FA8FF', '#FF4FA3', '#22C58B'];
            const h = idx % 3 === 1 ? 38 : 22;
            return (
              <line
                key={idx}
                x1={x}
                y1={142 - h}
                x2={x}
                y2={142 + h}
                stroke={colors[idx % 4]}
                strokeWidth="5"
                strokeLinecap="round"
              />
            );
          })}
          <text x="190" y="266" textAnchor="middle" fontSize="14" fontWeight="800" fill="#FED7AA">
            DNA unwinding from histones
          </text>
        </g>
      )}

      {/* LEVEL 4: HIGHLIGHTED GENE LOCUS WITH TRIPLET CODONS */}
      {zoomIdx === 4 && (
        <g className="animate-wb-pop">
          {/* Gene spotlight frame */}
          <rect
            x="46"
            y="72"
            width="288"
            height="140"
            rx="18"
            fill="#22C58B"
            fillOpacity="0.18"
            stroke="#22C58B"
            strokeWidth="3.5"
            strokeDasharray="8 5"
          />
          <text x="190" y="96" textAnchor="middle" fontSize="14" fontWeight="900" fill="#86EFAC">
            A short section of a gene
          </text>
          {/* Sugar-phosphate rails */}
          <line
            x1="60"
            y1="126"
            x2="320"
            y2="126"
            stroke="#8B5CF6"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <line
            x1="60"
            y1="184"
            x2="320"
            y2="184"
            stroke="#FB923C"
            strokeWidth="6"
            strokeLinecap="round"
          />
          {/* 9 base-pair gene sequence grouped into 3 triplets */}
          {['A', 'T', 'G', 'C', 'C', 'A', 'G', 'A', 'A'].map((base, idx) => {
            const pairMap: Record<string, string> = { A: 'T', T: 'A', C: 'G', G: 'C' };
            const colMap: Record<string, string> = {
              A: '#2FA8FF',
              T: '#FFD23F',
              C: '#FF4FA3',
              G: '#22C58B',
            };
            const x = 78 + idx * 27 + Math.floor(idx / 3) * 8;
            return (
              <g key={idx}>
                <rect
                  x={x - 9}
                  y="129"
                  width="18"
                  height="23"
                  rx="4"
                  fill={colMap[base]}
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
                  fill={colMap[pairMap[base]]}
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
                  {pairMap[base]}
                </text>
              </g>
            );
          })}
          <text x="190" y="266" textAnchor="middle" fontSize="14" fontWeight="800" fill="#BBF7D0">
            A gene is a segment of DNA
          </text>
        </g>
      )}

      {/* Illustration number */}
      <text x="20" y="26" fontSize="14" fontWeight="900" fontFamily="monospace" fill="#38BDF8">
        {zoomIdx + 1} / 5
      </text>
    </svg>
  );
}
