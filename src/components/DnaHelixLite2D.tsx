import React, { useEffect, useRef, useState } from 'react';
import { DNA_BASE_INFO, type DnaBase } from '../lib/genetics';
import { HELIX_SEQUENCE, type DnaPartSelection } from './DnaHelix3D';

interface DnaHelixLite2DProps {
  untwist: number;
  spinSpeed: number;
  paused: boolean;
  selectedPart: DnaPartSelection | null;
  onSelectPart: (part: DnaPartSelection) => void;
}

/**
 * High-detail, zero-WebGL interactive vector DNA molecular model with
 * bicyclic Purine vs monocyclic Pyrimidine rings, PO4 clusters, and 5'/3' polarity
 * for instant silky performance on ultra-low-spec phones.
 */
export const DnaHelixLite2D: React.FC<DnaHelixLite2DProps> = ({
  untwist,
  spinSpeed,
  paused,
  selectedPart,
  onSelectPart,
}) => {
  const [phase, setPhase] = useState(0.4);
  const dragRef = useRef<number | null>(null);

  useEffect(() => {
    if (paused || untwist > 0.98 || spinSpeed <= 0.01) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      setPhase((p) => p + dt * spinSpeed * 1.05);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [paused, spinSpeed, untwist]);

  const W = 380;
  const H = 430;
  const mx = W / 2;
  const radius = 112;
  const topY = 40;
  const gap = (H - 80) / (HELIX_SEQUENCE.length - 1);
  const effectiveTwist = (1 - untwist) * 0.56;

  // Build smooth SVG cubic path for both helical sugar-phosphate ribbons
  const pts1: [number, number][] = [];
  const pts2: [number, number][] = [];
  HELIX_SEQUENCE.forEach((_, i) => {
    const y = topY + i * gap;
    const a = untwist > 0.98 ? 0 : phase + i * effectiveTwist;
    const c = Math.cos(a);
    pts1.push([mx - radius * c, y]);
    pts2.push([mx + radius * c, y]);
  });

  const toSmoothPath = (pts: [number, number][]) =>
    pts
      .map(([x, y], idx) => {
        if (idx === 0) return `M ${x.toFixed(1)} ${y.toFixed(1)}`;
        const [px, py] = pts[idx - 1];
        const cy = (py + y) / 2;
        return `C ${px.toFixed(1)} ${cy.toFixed(1)}, ${x.toFixed(1)} ${cy.toFixed(1)}, ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      data-testid="dna-lite2d-viewport"
      className="w-full h-full select-none touch-pan-y cursor-grab active:cursor-grabbing"
      role="img"
      aria-label="Interactive Lite 2D DNA double helix molecular model"
      onPointerDown={(e) => {
        dragRef.current = e.clientX;
      }}
      onPointerMove={(e) => {
        if (dragRef.current === null || !e.buttons) return;
        const dx = e.clientX - dragRef.current;
        if (Math.abs(dx) > 2) {
          setPhase((p) => p + dx * 0.015);
          dragRef.current = e.clientX;
        }
      }}
      onPointerUp={() => {
        dragRef.current = null;
      }}
      onPointerLeave={() => {
        dragRef.current = null;
      }}
    >
      <defs>
        <linearGradient id="wb-ribbon-a" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#6D28D9" />
        </linearGradient>
        <linearGradient id="wb-ribbon-b" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FB923C" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
      </defs>

      {/* Antiparallel 5' and 3' end badges */}
      {[
        { x: pts1[0][0], y: 18, label: "5'", fill: '#7C5CFF' },
        { x: pts2[0][0], y: 18, label: "3'", fill: '#F97316' },
        { x: pts1[pts1.length - 1][0], y: H - 14, label: "3'", fill: '#7C5CFF' },
        { x: pts2[pts2.length - 1][0], y: H - 14, label: "5'", fill: '#F97316' },
      ].map((cap, idx) => (
        <g key={idx}>
          <circle cx={cap.x} cy={cap.y} r="13" fill={cap.fill} stroke="#241C47" strokeWidth="2" />
          <text
            x={cap.x}
            y={cap.y + 4}
            textAnchor="middle"
            fontSize="11"
            fontWeight="900"
            fill="#FFFFFF"
          >
            {cap.label}
          </text>
        </g>
      ))}

      {/* Smooth curved helical backbone ribbons */}
      <path d={toSmoothPath(pts1)} fill="none" stroke="url(#wb-ribbon-a)" strokeWidth="7" strokeLinecap="round" />
      <path d={toSmoothPath(pts2)} fill="none" stroke="url(#wb-ribbon-b)" strokeWidth="7" strokeLinecap="round" />

      {HELIX_SEQUENCE.map((b1, i) => {
        const y = topY + i * gap;
        const a = untwist > 0.98 ? 0 : phase + i * effectiveTwist;
        const c = Math.cos(a);
        const s = Math.sin(a);
        const x1 = mx - radius * c;
        const x2 = mx + radius * c;

        const info1 = DNA_BASE_INFO[b1];
        const b2: DnaBase = info1.pair;
        const info2 = DNA_BASE_INFO[b2];

        const ratio1 = info1.ringType === 'purine' ? 0.56 : 0.44;
        const midX = x1 + (x2 - x1) * ratio1;
        const isNucHighlight = selectedPart?.kind === 'nucleotide' && i === 4;
        const b1Active =
          (selectedPart?.kind === 'base' && (!selectedPart.base || selectedPart.base === b1)) ||
          isNucHighlight;
        const b2Active =
          selectedPart?.kind === 'base' && (!selectedPart.base || selectedPart.base === b2);
        const sugarActive = selectedPart?.kind === 'sugar' || isNucHighlight;
        const phosActive = selectedPart?.kind === 'phosphate' || isNucHighlight;
        const hbActive = selectedPart?.kind === 'hbond';

        const nextY = i < HELIX_SEQUENCE.length - 1 ? topY + (i + 1) * gap : y;
        const nextA = untwist > 0.98 ? 0 : phase + (i + 1) * effectiveTwist;
        const nx1 = mx - radius * Math.cos(nextA);
        const nx2 = mx + radius * Math.cos(nextA);
        const px1 = (x1 + nx1) / 2;
        const px2 = (x2 + nx2) / 2;
        const py = (y + nextY) / 2;

        const drawBaseRing = (
          startX: number,
          endX: number,
          base: DnaBase,
          active: boolean,
        ) => {
          const info = DNA_BASE_INFO[base];
          const minX = Math.min(startX, endX);
          const span = Math.abs(endX - startX);
          if (span < 12) return null;
          const h = active ? 23 : 19;
          return (
            <g
              opacity={selectedPart && !active ? 0.32 : 1}
              className="cursor-pointer"
              onClick={() => onSelectPart({ kind: 'base', base, pairIndex: i })}
            >
              {/* Purine double-ring pill vs Pyrimidine single-ring hex block */}
              {info.ringType === 'purine' && span > 46 ? (
                <>
                  <rect
                    x={minX + 4}
                    y={y - h / 2}
                    width={span * 0.44}
                    height={h}
                    rx={h / 2}
                    fill={info.color}
                    stroke="#241C47"
                    strokeWidth={active ? 3 : 1.8}
                  />
                  <rect
                    x={minX + span * 0.42}
                    y={y - h / 2}
                    width={span * 0.52 - 4}
                    height={h}
                    rx={5}
                    fill={info.color}
                    stroke="#241C47"
                    strokeWidth={active ? 3 : 1.8}
                  />
                </>
              ) : (
                <rect
                  x={minX + 4}
                  y={y - h / 2}
                  width={Math.max(8, span - 8)}
                  height={h}
                  rx={5}
                  fill={info.color}
                  stroke="#241C47"
                  strokeWidth={active ? 3 : 1.8}
                />
              )}
              {span > 44 && (
                <text
                  x={minX + span / 2}
                  y={y + 5}
                  textAnchor="middle"
                  fontSize="14"
                  fontWeight="900"
                  fill="#241C47"
                  className="pointer-events-none"
                >
                  {base}
                </text>
              )}
            </g>
          );
        };

        return (
          <g key={i} opacity={0.82 + 0.18 * ((s + 1) / 2)}>
            {/* Nucleotide Spotlight Frame */}
            {isNucHighlight && (
              <rect
                x={Math.min(x1, midX) - 20}
                y={y - 16}
                width={Math.abs(midX - x1) + 26}
                height={gap + 14}
                rx="14"
                fill="#FF4FA3"
                fillOpacity="0.16"
                stroke="#FF4FA3"
                strokeWidth="3"
                strokeDasharray="6 4"
              />
            )}

            {/* Bicyclic Purine & Monocyclic Pyrimidine Bases */}
            {drawBaseRing(x1, midX - (x2 > x1 ? 5 : -5), b1, b1Active)}
            {drawBaseRing(midX + (x2 > x1 ? 5 : -5), x2, b2, b2Active)}

            {/* Glowing Hydrogen Bond Bridges (2 for A=T, 3 for C≡G) */}
            <g
              className="cursor-pointer"
              onClick={() => onSelectPart({ kind: 'hbond', pairIndex: i })}
            >
              {Array.from({ length: info1.hBonds }).map((_, idx) => {
                const dy = info1.hBonds === 2 ? (idx === 0 ? -4.5 : 4.5) : (idx - 1) * 5;
                return (
                  <line
                    key={idx}
                    x1={midX - 6}
                    y1={y + dy}
                    x2={midX + 6}
                    y2={y + dy}
                    stroke={hbActive ? '#FF4FA3' : '#0284C7'}
                    strokeWidth={hbActive ? 3.4 : 2.4}
                    strokeDasharray="3 2"
                    strokeLinecap="round"
                  />
                );
              })}
            </g>

            {/* Deoxyribose Sugars (Pentagon + Oxygen apex dot) */}
            {[x1, x2].map((sx, strandIdx) => {
              const r = sugarActive && (strandIdx === 0 || !isNucHighlight) ? 13 : 10.5;
              const pts = Array.from({ length: 5 })
                .map((_, k) => {
                  const ang = (k / 5) * Math.PI * 2 - Math.PI / 2;
                  return `${(sx + Math.cos(ang) * r).toFixed(1)},${(y + Math.sin(ang) * r).toFixed(1)}`;
                })
                .join(' ');
              return (
                <g
                  key={strandIdx}
                  opacity={selectedPart && !sugarActive ? 0.4 : 1}
                  className="cursor-pointer"
                  onClick={() => onSelectPart({ kind: 'sugar', pairIndex: i })}
                >
                  <polygon
                    points={pts}
                    fill="#7C5CFF"
                    stroke="#241C47"
                    strokeWidth={sugarActive ? 2.8 : 2}
                  />
                  <circle cx={sx} cy={y - r * 0.72} r="3" fill="#E11D48" stroke="#241C47" strokeWidth="1" />
                </g>
              );
            })}

            {/* Tetrahedral PO4 Phosphate clusters */}
            {i < HELIX_SEQUENCE.length - 1 &&
              [px1, px2].map((px, strandIdx) => {
                const pr = phosActive && (strandIdx === 0 || !isNucHighlight) ? 8.2 : 6.4;
                return (
                  <g
                    key={strandIdx}
                    opacity={selectedPart && !phosActive ? 0.4 : 1}
                    className="cursor-pointer"
                    onClick={() => onSelectPart({ kind: 'phosphate', pairIndex: i })}
                  >
                    <circle cx={px - pr * 0.75} cy={py - pr * 0.55} r="3" fill="#FB7185" stroke="#241C47" strokeWidth="1" />
                    <circle cx={px + pr * 0.75} cy={py - pr * 0.55} r="3" fill="#FB7185" stroke="#241C47" strokeWidth="1" />
                    <circle cx={px} cy={py + pr * 0.85} r="3" fill="#FB7185" stroke="#241C47" strokeWidth="1" />
                    <circle
                      cx={px}
                      cy={py}
                      r={pr}
                      fill="#FF8A2B"
                      stroke="#241C47"
                      strokeWidth={phosActive ? 2.6 : 1.8}
                    />
                  </g>
                );
              })}
          </g>
        );
      })}
    </svg>
  );
};
