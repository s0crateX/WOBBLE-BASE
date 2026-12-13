import React, { useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  Puzzle,
  RotateCcw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  DnaHelix3D,
  type DnaPartKind,
  type DnaPartSelection,
  type DnaViewPreset,
} from '../components/DnaHelix3D';
import { DnaHelixLite2D } from '../components/DnaHelixLite2D';
import { QuizPanel, SessionStepper } from '../components/SharedUI';
import { DNA_BASE_INFO, type DnaBase } from '../lib/genetics';
import {
  playCelebrationSfx,
  playErrorSfx,
  playSuccessSfx,
  playTapSfx,
  speakText,
  stopSpeaking,
} from '../lib/audio';
import type { SessionComponentProps } from './types';

interface PuzzlePiece {
  id: string;
  slotOrder: number;
  title: string;
  clue: string;
  color: string;
}

const PUZZLE_PIECES: PuzzlePiece[] = [
  {
    id: 'backbone',
    slotOrder: 1,
    title: 'Sugar-Phosphate Rails',
    clue: 'Build the two strong outer sides alternating deoxyribose sugar and PO₄.',
    color: '#7C5CFF',
  },
  {
    id: 'bases',
    slotOrder: 2,
    title: 'Nitrogenous Base Rungs',
    clue: 'Snap A, T, C, and G onto each sugar rail (Purine + Pyrimidine).',
    color: '#2FA8FF',
  },
  {
    id: 'hbonds',
    slotOrder: 3,
    title: 'Hydrogen Bond Bridges',
    clue: 'Link A=T (2 bonds) and C≡G (3 bonds) softly across the center.',
    color: '#FF4FA3',
  },
  {
    id: 'helix',
    slotOrder: 4,
    title: 'Double Helix Twist',
    clue: 'Coil the antiparallel 5′→3′ ladder into its compact 3D spiral!',
    color: '#22C58B',
  },
];

const PART_DETAILS: Record<
  DnaPartKind,
  { label: string; color: string; desc: string; detail: string }
> = {
  phosphate: {
    label: 'Phosphate group (PO₄)',
    color: '#FF8A2B',
    desc: 'Tetrahedral phosphorus-oxygen cluster linking one sugar to the next along the outer rail.',
    detail: 'Alternating phosphate groups and deoxyribose sugars form the strong sugar-phosphate backbone.',
  },
  sugar: {
    label: 'Deoxyribose sugar',
    color: '#7C5CFF',
    desc: 'Five-carbon pentagon ring (with a red oxygen apex) connecting each phosphate to a base.',
    detail: 'Deoxyribose is the "D" in DNA — its 5′ and 3′ carbons set the antiparallel strand direction.',
  },
  base: {
    label: 'Nitrogenous base',
    color: '#2FA8FF',
    desc: 'A, T, C, and G form the rungs and carry the genetic code inside every living cell.',
    detail: 'A double-ring Purine (A or G) always pairs with a single-ring Pyrimidine (T or C) so every rung has the exact same width.',
  },
  hbond: {
    label: 'Hydrogen bonds',
    color: '#FF4FA3',
    desc: 'Glowing weak bridges holding paired bases together across the center of the ladder.',
    detail: '2 hydrogen bonds connect A=T, while 3 hydrogen bonds connect C≡G. Weak individually so DNA can unzip for copying!',
  },
  nucleotide: {
    label: 'Nucleotide',
    color: '#22C58B',
    desc: 'One PO₄ phosphate + one deoxyribose pentagon sugar + one nitrogenous base.',
    detail: 'The repeating monomer building block of DNA — about 6 billion base pairs packed inside every human cell!',
  },
};

const LABEL_TARGETS = [
  {
    n: 1,
    name: 'Phosphate group',
    hint: 'Orange tetrahedral PO₄ cluster alternating with sugars along the sugar-phosphate backbone.',
  },
  {
    n: 2,
    name: 'Deoxyribose sugar',
    hint: 'Purple 5-sided pentagon ring connecting each phosphate to a nitrogenous base.',
  },
  {
    n: 3,
    name: 'Nitrogenous base',
    hint: 'Colored Purine (2-ring) or Pyrimidine (1-ring) rung carrying A, T, C, or G.',
  },
  {
    n: 4,
    name: 'Hydrogen bonds',
    hint: 'Dashed bridges in the middle of each rung (2 for A=T, 3 for C≡G).',
  },
  {
    n: 5,
    name: 'Nucleotide',
    hint: 'One complete DNA building block: 1 phosphate + 1 sugar + 1 nitrogenous base.',
  },
];

const VIEW_PRESETS: { id: DnaViewPreset; label: string }[] = [
  { id: 'helix', label: 'Helix' },
  { id: 'nucleotide', label: 'Nucleotide' },
  { id: 'ladder', label: 'Flat Ladder' },
  { id: 'core', label: 'Top Core' },
];

export const Session1Anatomy: React.FC<SessionComponentProps> = ({
  session,
  teacherUnlocked,
  activeGraphicsMode,
  maxDpr,
  narrationOn,
  onToggleGraphicsMode,
  onForceLite2D,
  onCheer,
  onSessionComplete,
  onBackToHub,
}) => {
  // Stage 1: DNA Puzzle Hook | Stage 2: 3D Molecular Lab | Stage 3: Label Ladder | Stage 4: Check Quiz | Stage 5: Done
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(2);
  const [maxStep, setMaxStep] = useState(2);

  // Stage 1: DNA Puzzle Challenge (PDF Activity 2)
  const [placedPieces, setPlacedPieces] = useState<string[]>([]);
  const [puzzleFeedback, setPuzzleFeedback] = useState<string>(
    'Tap the DNA parts in order (1 → 4) to assemble a working double helix!',
  );

  // Stage 2: 3D/2D High-Detail Molecular Helix state
  const [untwist, setUntwist] = useState(0);
  const [spinSpeed, setSpinSpeed] = useState(0.85);
  const [paused, setPaused] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);
  const [viewPreset, setViewPreset] = useState<DnaViewPreset>('helix');
  const [resetSignal, setResetSignal] = useState(0);
  const [selectedPart, setSelectedPart] = useState<DnaPartSelection | null>(null);
  const [discovered, setDiscovered] = useState<Record<DnaPartKind, boolean>>({
    phosphate: false,
    sugar: false,
    base: false,
    hbond: false,
    nucleotide: false,
  });

  // Stage 3: Labeling state (PDF Activity 4)
  const [selectedHotspot, setSelectedHotspot] = useState<number | null>(null);
  const [matched, setMatched] = useState<Record<number, boolean>>({});
  const [labelFeedback, setLabelFeedback] = useState<{ ok: boolean; text: string }>({
    ok: true,
    text: 'Tap a numbered marker (1–5) on the molecular ladder, then tap its matching part name below.',
  });

  const puzzleComplete = placedPieces.length >= PUZZLE_PIECES.length;
  const discoveredCount = Object.values(discovered).filter(Boolean).length;
  const allDiscovered = discoveredCount >= 5;
  const allLabeled = Object.keys(matched).length >= 5;

  const placePuzzlePiece = (piece: PuzzlePiece) => {
    if (placedPieces.includes(piece.id)) return;
    const expectedOrder = placedPieces.length + 1;
    if (piece.slotOrder === expectedOrder) {
      playSuccessSfx();
      const next = [...placedPieces, piece.id];
      setPlacedPieces(next);
      if (next.length === PUZZLE_PIECES.length) {
        setPuzzleFeedback('Double helix assembled! Ready to explore it in interactive 3D.');
        onCheer('DNA Puzzle Solved!');
      } else {
        setPuzzleFeedback(`Snapped ${piece.title}! Now pick step #${next.length + 1}.`);
        onCheer(`Nice! ${next.length}/4`);
      }
    } else {
      playErrorSfx();
      const needed = PUZZLE_PIECES[expectedOrder - 1];
      setPuzzleFeedback(`Almost! Build step #${expectedOrder} first: ${needed.clue}`);
    }
  };

  const selectViewPreset = (preset: DnaViewPreset) => {
    playTapSfx();
    setViewPreset(preset);
    if (preset === 'ladder') {
      setUntwist(1);
      setPaused(true);
    } else if (preset === 'helix') {
      setUntwist(0);
      setPaused(false);
    } else if (preset === 'nucleotide') {
      setUntwist(0.45);
      setPaused(true);
      inspectPart({ kind: 'nucleotide' }, false);
    } else if (preset === 'core') {
      setUntwist(0);
      setPaused(false);
    }
  };

  const inspectPart = (sel: DnaPartSelection, switchCam = false) => {
    playTapSfx();
    setSelectedPart(sel);
    setDiscovered((prev) => ({ ...prev, [sel.kind]: true }));
    if (sel.kind === 'nucleotide' && switchCam) {
      setUntwist((u) => (u < 0.4 ? 0.5 : u));
      setViewPreset('nucleotide');
    }
    const baseText =
      sel.kind === 'base' && sel.base
        ? `${DNA_BASE_INFO[sel.base].name} (${sel.base}) is a ${DNA_BASE_INFO[sel.base].ringType} that pairs with ${DNA_BASE_INFO[DNA_BASE_INFO[sel.base].pair].name} (${DNA_BASE_INFO[sel.base].pair}) via ${DNA_BASE_INFO[sel.base].hBonds} hydrogen bonds.`
        : `${PART_DETAILS[sel.kind].label}. ${PART_DETAILS[sel.kind].desc}`;

    if (narrationOn) speakText(baseText);
    onCheer(`Found ${PART_DETAILS[sel.kind].label}!`);
  };

  const getActiveDescription = (): { title: string; body: string; sub: string } => {
    if (!selectedPart) {
      return {
        title: 'Tap any molecular ring, PO₄ cluster, or H-bond',
        body: 'Drag to orbit in 3D, pinch to zoom, or try the camera presets below. Notice how double-ring Purines (A, G) always pair with single-ring Pyrimidines (T, C)!',
        sub: 'Discover all 5 molecular parts to unlock Stage 3: Label the Ladder.',
      };
    }
    if (selectedPart.kind === 'base' && selectedPart.base) {
      const info = DNA_BASE_INFO[selectedPart.base];
      const partner = DNA_BASE_INFO[info.pair];
      return {
        title: `${info.name} (${info.base}) — ${info.ringType === 'purine' ? '2-Ring Purine' : '1-Ring Pyrimidine'}`,
        body: `${info.name} pairs specifically with ${partner.name} (${partner.base}) using ${info.hBonds} hydrogen bonds across the core.`,
        sub: PART_DETAILS.base.detail,
      };
    }
    const d = PART_DETAILS[selectedPart.kind];
    return { title: d.label, body: d.desc, sub: d.detail };
  };

  const info = getActiveDescription();

  const handleChipPick = (targetNum: number) => {
    if (selectedHotspot === null) {
      playErrorSfx();
      setLabelFeedback({ ok: false, text: 'Tap a numbered circle (1–5) on the diagram first.' });
      return;
    }
    if (selectedHotspot === targetNum) {
      playSuccessSfx();
      const target = LABEL_TARGETS.find((t) => t.n === targetNum)!;
      setMatched((prev) => ({ ...prev, [targetNum]: true }));
      setSelectedHotspot(null);
      setLabelFeedback({ ok: true, text: `Correct! #${targetNum} is the ${target.name}. ${target.hint}` });
      onCheer('Great label!');
    } else {
      playErrorSfx();
      setLabelFeedback({
        ok: false,
        text: `Not quite for #${selectedHotspot}. Look closely at where marker #${selectedHotspot} points and try again.`,
      });
    }
  };

  const goStep = (s: 1 | 2 | 3 | 4) => {
    stopSpeaking();
    setStep(s);
    if (s > maxStep) setMaxStep(s);
  };

  return (
    <div className="space-y-4">
      <SessionStepper
        labels={session.stepLabels}
        currentStep={step}
        maxReachedStep={maxStep}
        teacherUnlocked={teacherUnlocked}
        onSelectStep={goStep}
      />

      {/* STAGE 1: PDF ACTIVITY 2 — DNA PUZZLE CHALLENGE */}
      {step === 1 && (
        <div className="wb-card rounded-3xl p-4 sm:p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-extrabold text-[#D91C79]">Warm-Up Hook · Activity 2</p>
              <h2 className="text-lg sm:text-xl font-extrabold text-[#241C47]">
                DNA Puzzle Challenge
              </h2>
              <p className="text-sm text-[#58507A]">
                Assemble the 4 structural layers of DNA in order from outside rails to twisted double helix!
              </p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-[#FFF0F7] border-2 border-[#241C47] flex items-center justify-center shrink-0">
              <Puzzle className="w-5 h-5 text-[#D91C79]" />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            {/* Live DNA Assembly Preview SVG */}
            <div className="lg:col-span-5 bg-[#EDF4FF] border-2 border-[#241C47] rounded-2xl p-3">
              <svg viewBox="0 0 280 220" className="w-full h-auto max-h-[210px] mx-auto" role="img" aria-label="DNA Puzzle assembly preview">
                <text x="140" y="18" textAnchor="middle" fontSize="11" fontWeight="800" fill="#58507A">
                  {placedPieces.length}/4 Layers Assembled
                </text>
                {placedPieces.length === 0 && (
                  <text x="140" y="116" textAnchor="middle" fontSize="12" fontWeight="800" fill="#94A3B8">
                    Tap piece #1 to start building...
                  </text>
                )}
                {/* Layer 1: Sugar-Phosphate Rails */}
                {placedPieces.includes('backbone') && (
                  <g>
                    {placedPieces.includes('helix') ? (
                      <>
                        <path d="M 76 34 C 185 82, 95 148, 204 196" fill="none" stroke="#7C5CFF" strokeWidth="9" strokeLinecap="round" />
                        <path d="M 204 34 C 95 82, 185 148, 76 196" fill="none" stroke="#F97316" strokeWidth="9" strokeLinecap="round" />
                      </>
                    ) : (
                      <>
                        <line x1="76" y1="34" x2="76" y2="196" stroke="#7C5CFF" strokeWidth="9" strokeLinecap="round" />
                        <line x1="204" y1="34" x2="204" y2="196" stroke="#F97316" strokeWidth="9" strokeLinecap="round" />
                      </>
                    )}
                    {[52, 96, 140, 182].map((y, idx) => (
                      <g key={idx}>
                        <circle cx={placedPieces.includes('helix') ? (idx % 2 === 0 ? 105 : 155) : 76} cy={y} r="7" fill="#FF8A2B" stroke="#241C47" strokeWidth="2" />
                        <circle cx={placedPieces.includes('helix') ? (idx % 2 === 0 ? 175 : 125) : 204} cy={y} r="7" fill="#FF8A2B" stroke="#241C47" strokeWidth="2" />
                      </g>
                    ))}
                  </g>
                )}
                {/* Layer 2: Base Rungs */}
                {placedPieces.includes('bases') &&
                  [56, 98, 140, 182].map((y, idx) => {
                    const pairs: [DnaBase, DnaBase][] = [['A', 'T'], ['C', 'G'], ['G', 'C'], ['T', 'A']];
                    const [b1, b2] = pairs[idx];
                    const xL = placedPieces.includes('helix') ? (idx % 2 === 0 ? 96 : 112) : 84;
                    const xR = placedPieces.includes('helix') ? (idx % 2 === 0 ? 184 : 168) : 196;
                    const mid = (xL + xR) / 2;
                    return (
                      <g key={idx}>
                        <rect x={xL} y={y - 8} width={mid - xL - 8} height="16" rx="5" fill={DNA_BASE_INFO[b1].color} stroke="#241C47" strokeWidth="1.8" />
                        <rect x={mid + 8} y={y - 8} width={xR - mid - 8} height="16" rx="5" fill={DNA_BASE_INFO[b2].color} stroke="#241C47" strokeWidth="1.8" />
                        <text x={(xL + mid - 6) / 2} y={y + 4} textAnchor="middle" fontSize="10" fontWeight="900" fill="#241C47">{b1}</text>
                        <text x={(mid + 6 + xR) / 2} y={y + 4} textAnchor="middle" fontSize="10" fontWeight="900" fill="#241C47">{b2}</text>
                        {placedPieces.includes('hbonds') && (
                          <>
                            <line x1={mid - 6} y1={y - 3} x2={mid + 6} y2={y - 3} stroke="#FF4FA3" strokeWidth="2.5" strokeDasharray="3 2" />
                            <line x1={mid - 6} y1={y + 3} x2={mid + 6} y2={y + 3} stroke="#FF4FA3" strokeWidth="2.5" strokeDasharray="3 2" />
                          </>
                        )}
                      </g>
                    );
                  })}
              </svg>
            </div>

            <div className="lg:col-span-7 space-y-3">
              <div className="rounded-2xl bg-[#FAF9FF] border-2 border-[#241C47] p-3 text-sm font-bold text-[#241C47]">
                {puzzleFeedback}
              </div>

              {/* Scrambled order buttons so students actually think! */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[PUZZLE_PIECES[2], PUZZLE_PIECES[0], PUZZLE_PIECES[3], PUZZLE_PIECES[1]].map((piece) => {
                  const done = placedPieces.includes(piece.id);
                  return (
                    <button
                      key={piece.id}
                      type="button"
                      disabled={done}
                      onClick={() => placePuzzlePiece(piece)}
                      className={`min-h-[58px] p-3 rounded-2xl border-2 border-[#241C47] text-left transition-transform active:scale-[0.98] ${
                        done
                          ? 'bg-[#DCFCE7] text-[#14532D]'
                          : 'bg-white hover:bg-[#FFD23F] shadow-[0_3px_0_#241C47]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-sm">{piece.title}</span>
                        {done ? (
                          <CheckCircle2 className="w-4 h-4 text-[#0F8F55] shrink-0" />
                        ) : (
                          <span className="w-3 h-3 rounded-full border border-[#241C47] shrink-0" style={{ backgroundColor: piece.color }} />
                        )}
                      </div>
                      <p className="text-[11px] font-semibold text-[#58507A] mt-0.5 leading-snug">
                        {piece.clue}
                      </p>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => goStep(2)}
                className="wb-btn w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#D91C79] text-white font-extrabold text-base"
              >
                {puzzleComplete ? 'Launch 3D DNA Molecular Studio' : 'Open 3D DNA Studio Now'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STAGE 2: HIGH-END 3D / LITE 2D DNA MOLECULAR STUDIO */}
      {step === 2 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* 3D / Lite 2D Interactive Stage */}
          <div className="lg:col-span-7 wb-card rounded-3xl overflow-hidden bg-[#EDF4FF] flex flex-col">
            <div className="px-3.5 py-2 bg-white border-b-2 border-[#241C47] flex items-center justify-between gap-2">
              <div className="text-xs sm:text-sm font-extrabold text-[#241C47] whitespace-nowrap truncate">
                {activeGraphicsMode === '3d' ? '3D Molecular Studio' : 'Lite 2D Studio'}
                <span className="hidden sm:inline font-semibold text-[#58507A]"> · Drag to orbit · Tap rings</span>
              </div>
              <button
                type="button"
                onClick={onToggleGraphicsMode}
                className="min-h-[36px] px-2.5 py-1 rounded-xl border-2 border-[#241C47] bg-[#FAF9FF] hover:bg-[#FFD23F] text-xs font-extrabold whitespace-nowrap shrink-0"
              >
                {activeGraphicsMode === '3d' ? 'Lite 2D' : '3D View'}
              </button>
            </div>

            <div className="relative h-[310px] sm:h-[385px] lg:h-[445px] w-full">
              {activeGraphicsMode === '3d' ? (
                <DnaHelix3D
                  untwist={untwist}
                  spinSpeed={spinSpeed}
                  paused={paused}
                  selectedPart={selectedPart}
                  viewPreset={viewPreset}
                  maxDpr={maxDpr}
                  resetSignal={resetSignal}
                  onSelectPart={(sel) => inspectPart(sel, false)}
                  onContextLost={onForceLite2D}
                />
              ) : (
                <DnaHelixLite2D
                  untwist={untwist}
                  spinSpeed={spinSpeed}
                  paused={paused}
                  selectedPart={selectedPart}
                  onSelectPart={(sel) => inspectPart(sel, false)}
                />
              )}
            </div>

            {/* Collapsible Control Bar docked cleanly below viewport (zero overlap over the helix) */}
            <div className="bg-white border-t-2 border-[#241C47]">
              <button
                type="button"
                onClick={() => setDockOpen((v) => !v)}
                aria-expanded={dockOpen}
                className="w-full min-h-[38px] px-3.5 py-1.5 flex items-center justify-between text-xs font-extrabold text-[#241C47] hover:bg-[#FAF9FF]"
              >
                <span>
                  Studio Controls · Untwist {Math.round(untwist * 100)}% · {paused ? 'Paused' : `${spinSpeed.toFixed(1)}x`}
                </span>
                <span className="flex items-center gap-1 text-[#58507A]">
                  {dockOpen ? 'Hide' : 'Show'}
                  {dockOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                </span>
              </button>
              {dockOpen && (
                <div className="px-3.5 pb-3 pt-1.5 border-t border-[#EDE9FE] space-y-2.5">
                  {/* Camera Angle Presets */}
                  {activeGraphicsMode === '3d' && (
                    <div className="flex items-center gap-1.5">
                      <Camera className="w-3.5 h-3.5 text-[#58507A] shrink-0" />
                      <div className="grid grid-cols-4 gap-1 flex-1">
                        {VIEW_PRESETS.map((vp) => (
                          <button
                            key={vp.id}
                            type="button"
                            onClick={() => selectViewPreset(vp.id)}
                            className={`min-h-[34px] px-1.5 rounded-lg border-2 text-[11px] font-extrabold whitespace-nowrap truncate ${
                              viewPreset === vp.id
                                ? 'bg-[#FFD23F] border-[#241C47] text-[#241C47]'
                                : 'bg-[#FAF9FF] border-[#D4CDF0] text-[#58507A] hover:border-[#241C47]'
                            }`}
                          >
                            {vp.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <label className="block text-[11px] font-bold text-[#241C47]">
                      <div className="flex justify-between">
                        <span>Untwist Ladder</span>
                        <span className="font-mono tabular-nums">{Math.round(untwist * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.02}
                        value={untwist}
                        onChange={(e) => setUntwist(parseFloat(e.target.value))}
                        className="w-full accent-[#FF4FA3] mt-1 h-5"
                      />
                    </label>
                    <label className="block text-[11px] font-bold text-[#241C47]">
                      <div className="flex justify-between">
                        <span>Spin Speed</span>
                        <span className="font-mono tabular-nums">{spinSpeed.toFixed(1)}x</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={2.4}
                        step={0.1}
                        value={spinSpeed}
                        onChange={(e) => setSpinSpeed(parseFloat(e.target.value))}
                        className="w-full accent-[#2FA8FF] mt-1 h-5"
                      />
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPaused((p) => !p)}
                      className="min-h-[40px] flex-1 px-3 rounded-xl border-2 border-[#241C47] bg-[#FAF9FF] hover:bg-[#FFD23F] text-xs font-extrabold flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                      {paused ? 'Play Spin' : 'Pause'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUntwist(0);
                        setSelectedPart(null);
                        setViewPreset('helix');
                        setResetSignal((n) => n + 1);
                      }}
                      className="min-h-[40px] px-3 rounded-xl border-2 border-[#241C47] bg-[#FAF9FF] hover:bg-[#EEF6FF] text-xs font-extrabold flex items-center gap-1 whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reset
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Concept & Discovery Deck */}
          <div className="lg:col-span-5 space-y-3.5">
            <div className="wb-card rounded-3xl p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#58507A]">
                    Molecular Inspector · {discoveredCount} of 5 discovered
                  </p>
                  <h2 className="text-lg font-extrabold text-[#241C47] leading-tight mt-0.5">
                    {info.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => speakText(`${info.title}. ${info.body} ${info.sub}`, true)}
                  aria-label="Listen to part explanation"
                  className="min-w-[44px] min-h-[44px] rounded-xl border-2 border-[#241C47] bg-[#FFD23F] flex items-center justify-center shrink-0"
                >
                  <Volume2 className="w-5 h-5" />
                </button>
              </div>
              <p className="text-sm text-[#241C47] leading-relaxed">{info.body}</p>
              <p className="text-xs text-[#58507A] leading-relaxed border-t border-[#EDE9FE] pt-2">
                {info.sub}
              </p>

              {/* Base-pairing & History Fact Strip */}
              <div className="grid grid-cols-2 gap-2 pt-1 text-xs font-bold">
                <div className="rounded-xl bg-[#EEF6FF] border border-[#BFDBFE] p-2 text-[#241C47]">
                  <span className="font-mono font-extrabold text-[#0369A1]">A ↔ T</span> · 2 H-bonds
                </div>
                <div className="rounded-xl bg-[#FFF0F7] border border-[#FBCFE8] p-2 text-[#241C47]">
                  <span className="font-mono font-extrabold text-[#BE185D]">C ↔ G</span> · 3 H-bonds
                </div>
              </div>
              <p className="text-[11px] font-semibold text-[#58507A]">
                1953 Discovery: Watson &amp; Crick modeled the double helix using X-ray diffraction images by Rosalind Franklin &amp; Maurice Wilkins.
              </p>
            </div>

            {/* Direct Tap Part Explorer Buttons */}
            <div className="wb-card-soft rounded-3xl p-4 space-y-2.5">
              <p className="text-xs font-extrabold text-[#241C47]">
                Tap a structure to highlight it on the 3D helix:
              </p>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(PART_DETAILS) as DnaPartKind[]).map((kind) => {
                  const p = PART_DETAILS[kind];
                  const active = selectedPart?.kind === kind;
                  const seen = discovered[kind];
                  return (
                    <button
                      key={kind}
                      type="button"
                      onClick={() =>
                        inspectPart(kind === 'base' ? { kind: 'base', base: 'A' } : { kind }, true)
                      }
                      className={`min-h-[44px] px-3 py-2 rounded-xl border-2 text-left text-xs font-extrabold transition-transform active:scale-[0.98] flex items-center justify-between gap-1.5 ${
                        active
                          ? 'bg-[#FFD23F] border-[#241C47] shadow-[0_2px_0_#241C47]'
                          : 'bg-[#FAF9FF] border-[#241C47] hover:bg-[#EEF6FF]'
                      }`}
                    >
                      <span className="truncate">{p.label}</span>
                      <span
                        className="w-3 h-3 rounded-full border border-[#241C47] shrink-0"
                        style={{ backgroundColor: seen ? '#0F8F55' : p.color }}
                        aria-label={seen ? 'Discovered' : 'Not yet inspected'}
                      />
                    </button>
                  );
                })}
              </div>

              {/* Base Letter Quick Inspect */}
              <div className="flex items-center gap-1.5 pt-1">
                <span className="text-xs font-bold text-[#58507A] mr-1">Bases:</span>
                {(['A', 'T', 'C', 'G'] as DnaBase[]).map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => inspectPart({ kind: 'base', base: b }, false)}
                    className="min-w-[44px] min-h-[40px] rounded-xl border-2 border-[#241C47] font-mono font-extrabold text-sm text-[#241C47]"
                    style={{ backgroundColor: DNA_BASE_INFO[b].color }}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={!allDiscovered && !teacherUnlocked}
              onClick={() => goStep(3)}
              className="wb-btn w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#D91C79] text-white font-extrabold text-base"
            >
              {allDiscovered || teacherUnlocked
                ? 'Next: Label the 5 DNA Parts'
                : `Inspect all 5 parts (${discoveredCount}/5) to continue`}
            </button>
          </div>
        </div>
      )}

      {/* STAGE 3: PDF ACTIVITY 4 — BASE-IC SKETCH / LABEL THE LADDER */}
      {step === 3 && (
        <div className="wb-card rounded-3xl p-4 sm:p-5 space-y-4">
          <div>
            <p className="text-xs font-extrabold text-[#D91C79]">Elaborate · Activity 4: Base-ic Sketch</p>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#241C47]">
              Label the Untwisted DNA Ladder
            </h2>
            <p className="text-sm text-[#58507A]">
              Tap a numbered hotspot (1–5) on the molecular diagram, then tap its matching part name below.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            <div className="lg:col-span-6 bg-[#EDF4FF] border-2 border-[#241C47] rounded-2xl p-2">
              <svg
                viewBox="0 0 380 395"
                className="w-full h-auto max-h-[385px] mx-auto"
                role="img"
                aria-label="Untwisted molecular DNA ladder with five numbered parts to label"
              >
                {/* Antiparallel labels */}
                <text x="92" y="16" textAnchor="middle" fontSize="11" fontWeight="900" fill="#7C5CFF">5&apos;</text>
                <text x="288" y="16" textAnchor="middle" fontSize="11" fontWeight="900" fill="#EA580C">3&apos;</text>
                <text x="92" y="388" textAnchor="middle" fontSize="11" fontWeight="900" fill="#7C5CFF">3&apos;</text>
                <text x="288" y="388" textAnchor="middle" fontSize="11" fontWeight="900" fill="#EA580C">5&apos;</text>

                {/* Backbone rails */}
                <line x1="92" y1="24" x2="92" y2="370" stroke="#7C5CFF" strokeWidth="9" strokeLinecap="round" />
                <line x1="288" y1="24" x2="288" y2="370" stroke="#F97316" strokeWidth="9" strokeLinecap="round" />

                {/* Nucleotide dashed box for #5 */}
                <rect
                  x="64"
                  y="240"
                  width="132"
                  height="90"
                  rx="14"
                  fill="#22C58B"
                  fillOpacity="0.18"
                  stroke="#0F8F55"
                  strokeWidth="2.5"
                  strokeDasharray="6 4"
                />

                {(
                  [
                    ['A', 'T', 2],
                    ['C', 'G', 3],
                    ['G', 'C', 3],
                    ['T', 'A', 2],
                  ] as [DnaBase, DnaBase, number][]
                ).map(([b1, b2, hb], idx) => {
                  const y = 72 + idx * 82;
                  const split = DNA_BASE_INFO[b1].ringType === 'purine' ? 204 : 176;
                  return (
                    <g key={idx}>
                      {/* Base rings (Purine wider double-section vs Pyrimidine compact hex-block) */}
                      <rect
                        x="98"
                        y={y - 11}
                        width={split - 105}
                        height="22"
                        rx={DNA_BASE_INFO[b1].ringType === 'purine' ? 11 : 6}
                        fill={DNA_BASE_INFO[b1].color}
                        stroke="#241C47"
                        strokeWidth="2"
                      />
                      <rect
                        x={split + 7}
                        y={y - 11}
                        width={282 - split - 7}
                        height="22"
                        rx={DNA_BASE_INFO[b2].ringType === 'purine' ? 11 : 6}
                        fill={DNA_BASE_INFO[b2].color}
                        stroke="#241C47"
                        strokeWidth="2"
                      />
                      <text x={(98 + split) / 2} y={y + 5} textAnchor="middle" fontSize="13" fontWeight="900" fill="#241C47">
                        {b1}
                      </text>
                      <text x={(split + 282) / 2} y={y + 5} textAnchor="middle" fontSize="13" fontWeight="900" fill="#241C47">
                        {b2}
                      </text>
                      {/* H-bond bridges */}
                      {Array.from({ length: hb }).map((_, k) => {
                        const dy = hb === 2 ? (k === 0 ? -4.5 : 4.5) : (k - 1) * 5.2;
                        return (
                          <line
                            key={k}
                            x1={split - 6}
                            y1={y + dy}
                            x2={split + 6}
                            y2={y + dy}
                            stroke="#0284C7"
                            strokeWidth="2.8"
                            strokeDasharray="3 2"
                            strokeLinecap="round"
                          />
                        );
                      })}
                      {/* Sugar pentagons + red oxygen cap */}
                      {[92, 288].map((sx, sIdx) => (
                        <g key={sIdx}>
                          <polygon
                            points={`${sx},${y - 13} ${sx + 12},${y - 4} ${sx + 7},${y + 11} ${sx - 7},${y + 11} ${sx - 12},${y - 4}`}
                            fill="#7C5CFF"
                            stroke="#241C47"
                            strokeWidth="2"
                          />
                          <circle cx={sx} cy={y - 9} r="3" fill="#E11D48" />
                        </g>
                      ))}
                      {/* Tetrahedral PO4 clusters */}
                      {[92, 288].map((px, pIdx) => (
                        <g key={pIdx}>
                          <circle cx={px - 7} cy={y - 42} r="3.5" fill="#FB7185" stroke="#241C47" strokeWidth="1" />
                          <circle cx={px + 7} cy={y - 42} r="3.5" fill="#FB7185" stroke="#241C47" strokeWidth="1" />
                          <circle cx={px} cy={y - 36} r="9" fill="#FF8A2B" stroke="#241C47" strokeWidth="2" />
                        </g>
                      ))}
                    </g>
                  );
                })}

                {/* 5 Interactive Numbered Hotspots */}
                {[
                  { n: 1, cx: 34, cy: 36, tx: 80, ty: 36 }, // Phosphate
                  { n: 2, cx: 34, cy: 154, tx: 78, ty: 154 }, // Sugar
                  { n: 3, cx: 144, cy: 114, tx: 144, ty: 142 }, // Base
                  { n: 4, cx: 204, cy: 36, tx: 204, ty: 60 }, // H-bonds
                  { n: 5, cx: 34, cy: 290, tx: 64, ty: 290 }, // Nucleotide
                ].map((spot) => {
                  const isDone = !!matched[spot.n];
                  const isSel = selectedHotspot === spot.n;
                  return (
                    <g
                      key={spot.n}
                      role="button"
                      tabIndex={0}
                      aria-label={`Select ladder marker ${spot.n}`}
                      className="cursor-pointer"
                      onClick={() => {
                        if (isDone) return;
                        playTapSfx();
                        setSelectedHotspot(spot.n);
                        setLabelFeedback({
                          ok: true,
                          text: `Marker #${spot.n} selected — now tap the matching part name.`,
                        });
                      }}
                      onKeyDown={(e) => {
                        if ((e.key === 'Enter' || e.key === ' ') && !isDone) {
                          e.preventDefault();
                          setSelectedHotspot(spot.n);
                        }
                      }}
                    >
                      <line x1={spot.cx} y1={spot.cy} x2={spot.tx} y2={spot.ty} stroke="#241C47" strokeWidth="2.5" />
                      <circle
                        cx={spot.cx}
                        cy={spot.cy}
                        r="19"
                        fill={isDone ? '#22C58B' : isSel ? '#FFD23F' : '#FFFFFF'}
                        stroke="#241C47"
                        strokeWidth="3"
                      />
                      <text
                        x={spot.cx}
                        y={spot.cy + 6}
                        textAnchor="middle"
                        fontSize="16"
                        fontWeight="900"
                        fill="#241C47"
                      >
                        {isDone ? '✓' : spot.n}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="lg:col-span-6 space-y-3">
              <div
                className={`rounded-2xl p-3.5 border-2 font-bold text-sm ${
                  labelFeedback.ok
                    ? 'bg-[#FAF9FF] border-[#241C47] text-[#241C47]'
                    : 'bg-[#FFE4EC] border-[#D4235F] text-[#881337]'
                }`}
              >
                {labelFeedback.text}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {LABEL_TARGETS.map((item) => {
                  const used = !!matched[item.n];
                  return (
                    <button
                      key={item.n}
                      type="button"
                      disabled={used}
                      onClick={() => handleChipPick(item.n)}
                      className={`min-h-[48px] px-4 py-2.5 rounded-2xl border-2 border-[#241C47] font-extrabold text-sm text-left transition-transform active:scale-[0.98] ${
                        used
                          ? 'bg-[#DCFCE7] text-[#14532D] opacity-65'
                          : 'bg-white hover:bg-[#FFD23F] shadow-[0_3px_0_#241C47]'
                      }`}
                    >
                      {used ? `✓ ${item.name}` : item.name}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={!allLabeled && !teacherUnlocked}
                onClick={() => goStep(4)}
                className="wb-btn w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#D91C79] text-white font-extrabold text-base"
              >
                {allLabeled || teacherUnlocked
                  ? 'Next: Check Your Understanding'
                  : `Label all 5 parts (${Object.keys(matched).length}/5) to continue`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STAGE 4: EVALUATE QUIZ */}
      {step === 4 && (
        <div className="wb-card rounded-3xl p-4 sm:p-5">
          <QuizPanel
            questions={session.quiz}
            sessionNumber={1}
            onCheer={onCheer}
            onComplete={() => {
              playCelebrationSfx();
              onSessionComplete(1);
              setStep(5);
            }}
          />
        </div>
      )}

      {/* STAGE 5: COMPLETION */}
      {step === 5 && (
        <div className="wb-card rounded-3xl p-6 text-center space-y-3 animate-wb-pop">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#FFD23F] border-2 border-[#241C47] mx-auto">
            <Sparkles className="w-7 h-7 text-[#241C47]" />
          </div>
          <h2 className="text-2xl font-extrabold text-[#241C47]">Session 1 Complete!</h2>
          <p className="text-sm text-[#58507A] max-w-md mx-auto">
            You explored the 3D DNA double helix studio and labeled all 5 core parts. Session 2: Levels of Genetic Organization is now unlocked!
          </p>
          <p className="text-xs font-semibold text-[#241C47] bg-[#EEF6FF] border border-[#BFDBFE] rounded-xl p-3 max-w-md mx-auto">
            Think about it: {session.thinkPrompt}
          </p>
          <button
            type="button"
            onClick={onBackToHub}
            className="wb-btn min-h-[48px] px-6 py-3 rounded-2xl bg-[#D91C79] text-white font-extrabold text-base"
          >
            Back to Sessions
          </button>
        </div>
      )}
    </div>
  );
};
