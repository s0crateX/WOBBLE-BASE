import React, { useState } from 'react';
import {
  CheckCircle2,
  FlipHorizontal2,
  RotateCcw,
  Sparkles,
  Volume2,
  ZoomIn,
} from 'lucide-react';
import { QuizPanel, SessionStepper } from '../components/SharedUI';
import {
  playCelebrationSfx,
  playErrorSfx,
  playSuccessSfx,
  playTapSfx,
  speakText,
  stopSpeaking,
} from '../lib/audio';
import type { SessionComponentProps } from './types';

interface ReyalItem {
  statement: string;
  isReal: boolean;
  explain: string;
}

// PDF Activity 1: "Reyal or DNAtotoo?" (Review of Session 1)
const REYAL_ITEMS: ReyalItem[] = [
  {
    statement: 'DNA is shaped like a twisted ladder called a double helix.',
    isReal: true,
    explain: 'REYAL! Two antiparallel strands twist around each other in a double helix.',
  },
  {
    statement: 'In DNA, Adenine (A) pairs with Cytosine (C).',
    isReal: false,
    explain: 'DNAtotoo! Adenine always pairs with Thymine (A=T), and Cytosine pairs with Guanine (C≡G).',
  },
  {
    statement: 'The sides of the DNA ladder are made of alternating sugar and phosphate.',
    isReal: true,
    explain: 'REYAL! Alternating deoxyribose sugar and PO₄ phosphate form the strong backbone.',
  },
  {
    statement: 'Weak hydrogen bonds hold the paired nitrogenous bases across the center.',
    isReal: true,
    explain: 'REYAL! Two H-bonds link A–T and three H-bonds link C–G so DNA can unzip easily.',
  },
];

// PDF Activity 2: "Pick My Card!" (Scrambled Genetic Terms)
const SCRAMBLE_CARDS = [
  { scrambled: 'E C L L', answer: 'CELL', clue: 'Basic living unit of the body', color: '#E0F2FE' },
  { scrambled: 'U C N L U E S', answer: 'NUCLEUS', clue: 'Vault protecting genetic material', color: '#EDE9FE' },
  { scrambled: 'M C H O O R M O S E', answer: 'CHROMOSOME', clue: 'Tightly coiled DNA package (46 in humans)', color: '#FCE7F3' },
  { scrambled: 'N D A', answer: 'DNA', clue: 'Double-helix chemical code of life', color: '#FEF3C7' },
  { scrambled: 'E E N G', answer: 'GENE', clue: 'Specific DNA instruction for one trait', color: '#DCFCE7' },
];

interface ZoomLevel {
  id: string;
  name: string;
  scaleLabel: string;
  mag: string;
  analogy: string;
  fact: string;
  color: string;
}

const LEVELS: ZoomLevel[] = [
  {
    id: 'cell',
    name: 'Cell',
    scaleLabel: 'Level 1 · Largest (~20 µm)',
    mag: '1×',
    analogy: 'Like an entire city carrying out all living activities.',
    fact: 'The basic living unit of every organism. Trillions of cells build your body, each powered by mitochondria and guided by its nucleus.',
    color: '#2FA8FF',
  },
  {
    id: 'nucleus',
    name: 'Nucleus',
    scaleLabel: 'Level 2 · Control Vault (~6 µm)',
    mag: '10×',
    analogy: 'Like the central library vault guarding the master blueprints.',
    fact: 'A double-membraned organelle studded with nuclear pores that keeps chromosomes protected inside the cell.',
    color: '#7C5CFF',
  },
  {
    id: 'chromosome',
    name: 'Chromosome',
    scaleLabel: 'Level 3 · Coiled Package (~1 µm)',
    mag: '1,000×',
    analogy: 'Like tightly bound volumes neatly shelved in 23 pairs.',
    fact: 'Humans have 46 chromosomes (23 pairs: 22 pairs of autosomes + XX or XY), packing ~6 feet of DNA into one tiny cell!',
    color: '#FF4FA3',
  },
  {
    id: 'dna',
    name: 'DNA Molecule',
    scaleLabel: 'Level 4 · Double Helix (~2 nm)',
    mag: '100,000×',
    analogy: 'Like the coiled ribbon of letters written in A, T, C, and G.',
    fact: 'Chromatin unwinds from histone protein spools to reveal the twisted double-helix ladder storing hereditary information.',
    color: '#FF8A2B',
  },
  {
    id: 'gene',
    name: 'Gene',
    scaleLabel: 'Level 5 · Smallest Functional Unit',
    mag: '1,000,000×',
    analogy: 'Like a single recipe chapter coding for one specific protein.',
    fact: 'A specific segment of DNA bases (like ATG-CCA-GAA) carrying instructions for one protein that shapes an observable trait.',
    color: '#22C58B',
  },
];

const CORRECT_ORDER = ['Cell', 'Nucleus', 'Chromosome', 'DNA', 'Gene'];
const SHUFFLED_CARDS = ['Chromosome', 'Gene', 'Cell', 'DNA', 'Nucleus'];

// Exact 4 PDF Activity 4 ("Gene-ius Thoughts") sentence starters
const REFLECTION_STARTERS = [
  'DNA is important because...',
  'A gene is a part of DNA that...',
  'Chromosomes help transmit traits by...',
  'I value learning this because...',
];

export const Session2Organization: React.FC<SessionComponentProps> = ({
  session,
  teacherUnlocked,
  narrationOn,
  onCheer,
  onAddLabEntry,
  onSessionComplete,
  onBackToHub,
}) => {
  // Stage 1: Reyal or DNAtotoo + Pick My Card | Stage 2: High-Detail Microscope Zoom | Stage 3: Ladder + Gene-ius Thoughts | Stage 4: Quiz | Stage 5: Done
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [maxStep, setMaxStep] = useState(1);

  // Stage 1 Hook state
  const [reyalIdx, setReyalIdx] = useState(0);
  const [reyalSolved, setReyalSolved] = useState<Record<number, boolean>>({});
  const [reyalMsg, setReyalMsg] = useState<string>('Is each statement REYAL (true) or DNAtotoo (false)?');
  const [flippedCards, setFlippedCards] = useState<Record<string, boolean>>({});

  // Stage 2 Zoom Microscope state
  const [zoomIdx, setZoomIdx] = useState(0);
  const [visitedZoom, setVisitedZoom] = useState<Record<number, boolean>>({ 0: true });

  // Stage 3 Order + Reflection state
  const [placed, setPlaced] = useState<string[]>([]);
  const [orderMsg, setOrderMsg] = useState<{ ok: boolean; text: string }>({
    ok: true,
    text: 'Tap the 5 structures in order from LARGEST (1) to SMALLEST (5).',
  });
  const [starterIdx, setStarterIdx] = useState(0);
  const [reflection, setReflection] = useState('');
  const [savedReflection, setSavedReflection] = useState(false);

  const reyalDoneCount = Object.keys(reyalSolved).length;
  const flippedCount = Object.keys(flippedCards).length;
  const hookReady = reyalDoneCount >= 2 && flippedCount >= 3;

  const visitedCount = Object.keys(visitedZoom).length;
  const allZoomed = visitedCount >= LEVELS.length;
  const orderDone = placed.length === CORRECT_ORDER.length;
  const level = LEVELS[zoomIdx];

  const answerReyal = (choiceReal: boolean) => {
    const item = REYAL_ITEMS[reyalIdx];
    if (choiceReal === item.isReal) {
      playSuccessSfx();
      setReyalSolved((prev) => ({ ...prev, [reyalIdx]: true }));
      setReyalMsg(item.explain);
      onCheer(choiceReal ? 'REYAL!' : 'DNAtotoo caught!');
      if (reyalIdx < REYAL_ITEMS.length - 1) {
        window.setTimeout(() => setReyalIdx((i) => Math.min(REYAL_ITEMS.length - 1, i + 1)), 900);
      }
    } else {
      playErrorSfx();
      setReyalMsg(`Oops! Think again — ${item.explain}`);
    }
  };

  const setZoom = (next: number) => {
    playTapSfx();
    setZoomIdx(next);
    setVisitedZoom((prev) => ({ ...prev, [next]: true }));
    if (narrationOn) {
      speakText(`${LEVELS[next].name}. ${LEVELS[next].fact}`);
    }
  };

  const pickOrderCard = (card: string) => {
    if (placed.includes(card)) return;
    const expected = CORRECT_ORDER[placed.length];
    if (card === expected) {
      playSuccessSfx();
      const next = [...placed, card];
      setPlaced(next);
      if (next.length === CORRECT_ORDER.length) {
        setOrderMsg({
          ok: true,
          text: 'Perfect Ladder of Life! Cell → Nucleus → Chromosome → DNA → Gene.',
        });
        onCheer('Ladder of Life Master!');
      } else {
        setOrderMsg({
          ok: true,
          text: `Yes! #${next.length} is ${card}. Now choose #${next.length + 1}.`,
        });
      }
    } else {
      playErrorSfx();
      setOrderMsg({
        ok: false,
        text: `Not ${card} yet — look for the next largest structure inside ${
          placed[placed.length - 1] ?? 'the organism'
        }.`,
      });
    }
  };

  const saveThought = () => {
    if (!reflection.trim()) return;
    playSuccessSfx();
    onAddLabEntry({
      sessionId: 2,
      sessionTitle: session.title,
      title: 'Gene-ius Thought (Session 2)',
      traitOrEffect: `${REFLECTION_STARTERS[starterIdx]} ${reflection.trim()}`,
    });
    setSavedReflection(true);
    onCheer('Saved to Lab Log!');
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

      {/* STAGE 1: PDF ACTIVITY 1 ("REYAL OR DNATOTOO?") + ACTIVITY 2 ("PICK MY CARD!") */}
      {step === 1 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Activity 1: Reyal or DNAtotoo? */}
          <div className="lg:col-span-6 wb-card rounded-3xl p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold text-[#0369A1]">Activity 1 · Quick Review</p>
                <h2 className="text-lg font-extrabold text-[#241C47]">Reyal or DNAtotoo?</h2>
              </div>
              <span className="text-xs font-mono font-extrabold text-[#58507A]">
                {reyalDoneCount}/{REYAL_ITEMS.length}
              </span>
            </div>

            <div className="rounded-2xl bg-[#EEF6FF] border-2 border-[#241C47] p-4 space-y-3">
              <p className="text-xs font-extrabold text-[#58507A]">
                Statement {reyalIdx + 1} of {REYAL_ITEMS.length}
              </p>
              <p className="text-base font-extrabold text-[#241C47] leading-snug">
                &ldquo;{REYAL_ITEMS[reyalIdx].statement}&rdquo;
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => answerReyal(true)}
                  className="wb-btn min-h-[48px] rounded-xl bg-[#22C58B] text-white font-extrabold text-sm"
                >
                  REYAL! (True)
                </button>
                <button
                  type="button"
                  onClick={() => answerReyal(false)}
                  className="wb-btn min-h-[48px] rounded-xl bg-[#FF4FA3] text-white font-extrabold text-sm"
                >
                  DNAtotoo! (False)
                </button>
              </div>
            </div>

            <p className="text-xs font-bold text-[#241C47] bg-[#FAF9FF] border border-[#D4CDF0] rounded-xl p-3">
              {reyalMsg}
            </p>

            <div className="flex gap-1.5">
              {REYAL_ITEMS.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setReyalIdx(idx)}
                  className={`flex-1 min-h-[34px] rounded-lg border-2 font-mono text-xs font-extrabold ${
                    reyalSolved[idx]
                      ? 'bg-[#DCFCE7] border-[#0F8F55] text-[#14532D]'
                      : reyalIdx === idx
                      ? 'bg-[#FFD23F] border-[#241C47] text-[#241C47]'
                      : 'bg-white border-[#D4CDF0] text-[#58507A]'
                  }`}
                >
                  {reyalSolved[idx] ? '✓' : idx + 1}
                </button>
              ))}
            </div>
          </div>

          {/* Activity 2: Pick My Card! */}
          <div className="lg:col-span-6 wb-card rounded-3xl p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold text-[#D91C79]">Activity 2 · Word Unlock</p>
                <h2 className="text-lg font-extrabold text-[#241C47]">Pick My Card!</h2>
              </div>
              <span className="text-xs font-mono font-extrabold text-[#58507A]">
                {flippedCount}/5 flipped
              </span>
            </div>
            <p className="text-xs text-[#58507A]">
              Tap each scrambled card to decode the 5 levels of genetic organization before zooming in!
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SCRAMBLE_CARDS.map((card) => {
                const open = !!flippedCards[card.answer];
                return (
                  <button
                    key={card.answer}
                    type="button"
                    onClick={() => {
                      playTapSfx();
                      setFlippedCards((prev) => ({ ...prev, [card.answer]: true }));
                      onCheer(`Decoded ${card.answer}!`);
                    }}
                    className="min-h-[64px] p-3 rounded-2xl border-2 border-[#241C47] text-left transition-transform active:scale-[0.98]"
                    style={{ backgroundColor: open ? card.color : '#FAF9FF' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-extrabold text-sm text-[#241C47]">
                        {open ? card.answer : card.scrambled}
                      </span>
                      {open ? (
                        <CheckCircle2 className="w-4 h-4 text-[#0F8F55] shrink-0" />
                      ) : (
                        <FlipHorizontal2 className="w-4 h-4 text-[#58507A] shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] font-semibold text-[#58507A] mt-0.5">
                      {open ? card.clue : 'Tap to unscramble'}
                    </p>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={!hookReady && !teacherUnlocked}
              onClick={() => goStep(2)}
              className="wb-btn w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#D91C79] text-white font-extrabold text-base"
            >
              {hookReady || teacherUnlocked
                ? 'Launch Biological Zoom Microscope'
                : 'Try 2 Reyal statements & flip 3 cards to unlock Microscope'}
            </button>
          </div>
        </div>
      )}

      {/* STAGE 2: HIGH-DETAIL BIOLOGICAL MICROSCOPE ZOOM */}
      {step === 2 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Interactive Microscope Viewport */}
          <div className="lg:col-span-7 wb-card rounded-3xl overflow-hidden bg-[#F0F9FF]">
            <div className="px-4 py-2.5 bg-white border-b-2 border-[#241C47] flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#241C47]">
                <ZoomIn className="w-4 h-4 text-[#0369A1]" />
                <span>Microscope Zoom · {level.name}</span>
              </div>
              <span className="text-xs font-mono font-extrabold text-[#0369A1]">
                {level.mag} · {visitedCount}/5
              </span>
            </div>

            <div className="p-3 sm:p-4">
              <svg
                viewBox="0 0 380 285"
                className="w-full h-auto max-h-[295px] mx-auto rounded-2xl border-2 border-[#241C47] bg-[#0F172A]"
                role="img"
                aria-label={`High-detail microscope illustration of ${level.name}`}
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
                <line x1="56" y1="142" x2="324" y2="142" stroke="#334155" strokeWidth="1" strokeDasharray="4 4" />
                <line x1="190" y1="10" x2="190" y2="274" stroke="#334155" strokeWidth="1" strokeDasharray="4 4" />

                {/* LEVEL 0: LIVING EUKARYOTIC CELL */}
                {zoomIdx === 0 && (
                  <g className="animate-wb-pop">
                    {/* Double phospholipid cell membrane */}
                    <ellipse cx="190" cy="142" rx="136" ry="104" fill="url(#s2-cell-bg)" stroke="#0284C7" strokeWidth="7" />
                    <ellipse cx="190" cy="142" rx="128" ry="96" fill="none" stroke="#E0F2FE" strokeWidth="2" strokeDasharray="5 4" />
                    {/* Mitochondria with inner cristae */}
                    <g transform="translate(88 100) rotate(-25)">
                      <rect x="-24" y="-11" width="48" height="22" rx="11" fill="#FB923C" stroke="#7C2D12" strokeWidth="2" />
                      <path d="M -16 0 Q -10 -7 -4 0 T 8 0 T 18 0" fill="none" stroke="#FFF7ED" strokeWidth="2" />
                    </g>
                    <g transform="translate(285 182) rotate(20)">
                      <rect x="-22" y="-10" width="44" height="20" rx="10" fill="#FB923C" stroke="#7C2D12" strokeWidth="2" />
                      <path d="M -14 0 Q -8 -6 -2 0 T 10 0 T 16 0" fill="none" stroke="#FFF7ED" strokeWidth="2" />
                    </g>
                    {/* Endoplasmic reticulum folds */}
                    <path d="M 118 178 Q 145 204 184 198 Q 222 192 248 206" fill="none" stroke="#0369A1" strokeWidth="4" strokeLinecap="round" opacity="0.6" />
                    <path d="M 124 190 Q 155 215 194 208 Q 230 202 254 214" fill="none" stroke="#0369A1" strokeWidth="3.5" strokeLinecap="round" opacity="0.45" />
                    {/* Central Nucleus preview */}
                    <circle cx="190" cy="136" r="54" fill="url(#s2-nuc-bg)" stroke="#241C47" strokeWidth="3.5" />
                    <circle cx="190" cy="136" r="16" fill="#4C1D95" opacity="0.55" />
                    {/* Tiny chromosomes inside */}
                    <path d="M 168 122 L 180 138 M 180 122 L 168 138" stroke="#F472B6" strokeWidth="4" strokeLinecap="round" />
                    <path d="M 202 134 L 214 150 M 214 134 L 202 150" stroke="#F472B6" strokeWidth="4" strokeLinecap="round" />
                    <text x="190" y="266" textAnchor="middle" fontSize="12" fontWeight="800" fill="#E0F2FE">
                      Eukaryotic Cell · Membrane · Mitochondria · Nucleus
                    </text>
                  </g>
                )}

                {/* LEVEL 1: NUCLEUS VAULT */}
                {zoomIdx === 1 && (
                  <g className="animate-wb-pop">
                    {/* Double nuclear envelope with pores */}
                    <circle cx="190" cy="142" r="102" fill="url(#s2-nuc-bg)" stroke="#4C1D95" strokeWidth="8" />
                    <circle cx="190" cy="142" r="93" fill="none" stroke="#F5F3FF" strokeWidth="2.5" strokeDasharray="10 8" />
                    {/* Nucleolus */}
                    <circle cx="222" cy="112" r="24" fill="#5B21B6" opacity="0.65" />
                    <text x="222" y="116" textAnchor="middle" fontSize="9" fontWeight="800" fill="#EDE9FE">Nucleolus</text>
                    {/* Pairs of chromosomes inside nucleus */}
                    {[
                      [145, 118, 0.85],
                      [168, 168, 0.92],
                      [225, 166, 0.8],
                      [134, 156, 0.72],
                    ].map(([cx, cy, sc], idx) => (
                      <g key={idx} transform={`translate(${cx} ${cy}) scale(${sc})`}>
                        <path d="M -12 -18 Q -2 0 -12 18" fill="none" stroke="#FF4FA3" strokeWidth="7" strokeLinecap="round" />
                        <path d="M 12 -18 Q 2 0 12 18" fill="none" stroke="#F472B6" strokeWidth="7" strokeLinecap="round" />
                        <circle cx="0" cy="0" r="4.5" fill="#FFD23F" stroke="#241C47" strokeWidth="1.5" />
                      </g>
                    ))}
                    <text x="190" y="266" textAnchor="middle" fontSize="12" fontWeight="800" fill="#EDE9FE">
                      Nucleus · Nuclear Pores · 46 Chromosomes (23 Pairs)
                    </text>
                  </g>
                )}

                {/* LEVEL 2: G-BANDED METAPHASE CHROMOSOME */}
                {zoomIdx === 2 && (
                  <g className="animate-wb-pop">
                    {/* Left & Right Sister Chromatids */}
                    <path d="M 142 38 Q 178 142 142 240" fill="none" stroke="url(#s2-chrom)" strokeWidth="28" strokeLinecap="round" />
                    <path d="M 238 38 Q 202 142 238 240" fill="none" stroke="url(#s2-chrom)" strokeWidth="28" strokeLinecap="round" />
                    {/* Cytogenetic G-bands */}
                    {[62, 92, 184, 214].map((y, idx) => (
                      <g key={idx}>
                        <line x1={idx < 2 ? 139 : 141} y1={y} x2={idx < 2 ? 165 : 167} y2={y} stroke="#831843" strokeWidth="6" opacity="0.65" />
                        <line x1={idx < 2 ? 215 : 213} y1={y} x2={idx < 2 ? 241 : 239} y2={y} stroke="#831843" strokeWidth="6" opacity="0.65" />
                      </g>
                    ))}
                    {/* Telomere protective caps */}
                    <circle cx="142" cy="38" r="10" fill="#FFD23F" stroke="#241C47" strokeWidth="2" />
                    <circle cx="238" cy="38" r="10" fill="#FFD23F" stroke="#241C47" strokeWidth="2" />
                    <circle cx="142" cy="240" r="10" fill="#FFD23F" stroke="#241C47" strokeWidth="2" />
                    <circle cx="238" cy="240" r="10" fill="#FFD23F" stroke="#241C47" strokeWidth="2" />
                    {/* Centromere */}
                    <ellipse cx="190" cy="140" rx="22" ry="12" fill="#38BDF8" stroke="#241C47" strokeWidth="3" />
                    <text x="124" y="42" textAnchor="end" fontSize="10" fontWeight="800" fill="#FDE047">Telomere</text>
                    <text x="248" y="144" fontSize="10" fontWeight="800" fill="#7DD3FC">Centromere</text>
                    <text x="190" y="268" textAnchor="middle" fontSize="12" fontWeight="800" fill="#FBCFE8">
                      Metaphase Chromosome · Coiled DNA + Histones
                    </text>
                  </g>
                )}

                {/* LEVEL 3: CHROMATIN HISTONES UNWINDING INTO DOUBLE HELIX */}
                {zoomIdx === 3 && (
                  <g className="animate-wb-pop">
                    {/* Histone nucleosome spools on left */}
                    {[72, 122].map((cx, idx) => (
                      <g key={idx}>
                        <circle cx={cx} cy={142 + (idx === 0 ? -18 : 18)} r="20" fill="#F472B6" stroke="#241C47" strokeWidth="2.5" />
                        <path
                          d={`M ${cx - 22} ${134 + (idx === 0 ? -18 : 18)} Q ${cx} ${156 + (idx === 0 ? -18 : 18)} ${cx + 22} ${134 + (idx === 0 ? -18 : 18)}`}
                          fill="none"
                          stroke="#FFD23F"
                          strokeWidth="4.5"
                        />
                      </g>
                    ))}
                    <text x="96" y="206" textAnchor="middle" fontSize="10" fontWeight="800" fill="#FBCFE8">Histone Spools</text>

                    {/* Unwound Double Helix waves on right */}
                    <path d="M 146 142 Q 178 72 212 142 T 278 142 T 342 142" fill="none" stroke="#8B5CF6" strokeWidth="7" strokeLinecap="round" />
                    <path d="M 146 142 Q 178 212 212 142 T 278 142 T 342 142" fill="none" stroke="#FB923C" strokeWidth="7" strokeLinecap="round" />
                    {[164, 180, 196, 230, 246, 262, 296, 312, 326].map((x, idx) => {
                      const colors = ['#FFD23F', '#2FA8FF', '#FF4FA3', '#22C58B'];
                      const h = idx % 3 === 1 ? 38 : 22;
                      return (
                        <line key={idx} x1={x} y1={142 - h} x2={x} y2={142 + h} stroke={colors[idx % 4]} strokeWidth="5" strokeLinecap="round" />
                      );
                    })}
                    <text x="190" y="266" textAnchor="middle" fontSize="12" fontWeight="800" fill="#FED7AA">
                      DNA Double Helix Unwinding from Histones (~2 nm wide)
                    </text>
                  </g>
                )}

                {/* LEVEL 4: HIGHLIGHTED GENE LOCUS WITH TRIPLET CODONS */}
                {zoomIdx === 4 && (
                  <g className="animate-wb-pop">
                    {/* Gene spotlight frame */}
                    <rect x="46" y="72" width="288" height="140" rx="18" fill="#22C58B" fillOpacity="0.18" stroke="#22C58B" strokeWidth="3.5" strokeDasharray="8 5" />
                    <text x="190" y="96" textAnchor="middle" fontSize="12" fontWeight="900" fill="#86EFAC">
                      ACTIVE GENE LOCUS (Codes for 1 Protein)
                    </text>
                    {/* Sugar-phosphate rails */}
                    <line x1="60" y1="126" x2="320" y2="126" stroke="#8B5CF6" strokeWidth="6" strokeLinecap="round" />
                    <line x1="60" y1="184" x2="320" y2="184" stroke="#FB923C" strokeWidth="6" strokeLinecap="round" />
                    {/* 9 base-pair gene sequence grouped into 3 triplets */}
                    {['A', 'T', 'G', 'C', 'C', 'A', 'G', 'A', 'A'].map((base, idx) => {
                      const pairMap: Record<string, string> = { A: 'T', T: 'A', C: 'G', G: 'C' };
                      const colMap: Record<string, string> = { A: '#FFD23F', T: '#2FA8FF', C: '#FF4FA3', G: '#22C58B' };
                      const x = 78 + idx * 27 + Math.floor(idx / 3) * 8;
                      return (
                        <g key={idx}>
                          <rect x={x - 9} y="129" width="18" height="23" rx="4" fill={colMap[base]} stroke="#0F172A" strokeWidth="1.5" />
                          <text x={x} y="145" textAnchor="middle" fontSize="11" fontWeight="900" fill="#0F172A">{base}</text>
                          <rect x={x - 9} y="158" width="18" height="23" rx="4" fill={colMap[pairMap[base]]} stroke="#0F172A" strokeWidth="1.5" />
                          <text x={x} y="174" textAnchor="middle" fontSize="11" fontWeight="900" fill="#0F172A">{pairMap[base]}</text>
                        </g>
                      );
                    })}
                    <text x="190" y="266" textAnchor="middle" fontSize="12" fontWeight="800" fill="#BBF7D0">
                      Gene · Specific DNA Segment (ATG · CCA · GAA) → Trait
                    </text>
                  </g>
                )}

                {/* Optical magnification reticle badge */}
                <text x="20" y="26" fontSize="12" fontWeight="900" fontFamily="monospace" fill="#38BDF8">
                  MAG {level.mag}
                </text>
              </svg>

              {/* Smooth Zoom Slider + Quick Level Buttons */}
              <div className="mt-3 space-y-2.5">
                <label className="block">
                  <div className="flex justify-between text-xs font-extrabold text-[#241C47]">
                    <span>Largest (Cell)</span>
                    <span>Smallest (Gene)</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={4}
                    step={1}
                    value={zoomIdx}
                    onChange={(e) => setZoom(parseInt(e.target.value, 10))}
                    aria-label="Zoom level from Cell to Gene"
                    className="w-full accent-[#2FA8FF] mt-1 h-6"
                  />
                </label>

                <div className="grid grid-cols-5 gap-1.5">
                  {LEVELS.map((lv, i) => (
                    <button
                      key={lv.id}
                      type="button"
                      onClick={() => setZoom(i)}
                      className={`min-h-[40px] px-1 rounded-xl border-2 text-[11px] font-extrabold truncate ${
                        zoomIdx === i
                          ? 'bg-[#FFD23F] border-[#241C47] text-[#241C47] shadow-[0_2px_0_#241C47]'
                          : visitedZoom[i]
                          ? 'bg-[#DCFCE7] border-[#0F8F55] text-[#14532D]'
                          : 'bg-white border-[#241C47] text-[#241C47]'
                      }`}
                    >
                      {lv.id === 'chromosome' ? (
                        <>
                          <span className="sm:hidden">Chromo</span>
                          <span className="hidden sm:inline">Chromosome</span>
                        </>
                      ) : (
                        lv.name.split(' ')[0]
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Level Detail Card */}
          <div className="lg:col-span-5 space-y-3.5">
            <div className="wb-card rounded-3xl p-4 sm:p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#58507A]">{level.scaleLabel}</p>
                  <h2 className="text-xl font-extrabold text-[#241C47]">{level.name}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => speakText(`${level.name}. ${level.fact} ${level.analogy}`, true)}
                  aria-label="Read level explanation aloud"
                  className="min-w-[44px] min-h-[44px] rounded-xl border-2 border-[#241C47] bg-[#FFD23F] flex items-center justify-center shrink-0"
                >
                  <Volume2 className="w-5 h-5" />
                </button>
              </div>
              <p className="text-sm text-[#241C47] leading-relaxed">{level.fact}</p>
              <div className="rounded-2xl bg-[#FAF9FF] border border-[#D4CDF0] p-3 text-xs font-bold text-[#241C47]">
                Analogy: {level.analogy}
              </div>
              <div className="rounded-2xl bg-[#EEF6FF] border border-[#BFDBFE] p-3 text-xs font-semibold text-[#0369A1]">
                Human blueprint fact: 46 chromosomes (23 pairs — 22 autosomes + XX or XY) store ~6 feet of coiled DNA inside every body cell.
              </div>
            </div>

            <button
              type="button"
              disabled={!allZoomed && !teacherUnlocked}
              onClick={() => goStep(3)}
              className="wb-btn w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#D91C79] text-white font-extrabold text-base"
            >
              {allZoomed || teacherUnlocked
                ? 'Next: Arrange the Ladder of Life'
                : `Zoom into all 5 levels (${visitedCount}/5) to continue`}
            </button>
          </div>
        </div>
      )}

      {/* STAGE 3: PDF ACTIVITY 3 ("LADDER OF LIFE") + ACTIVITY 4 ("GENE-IUS THOUGHTS") */}
      {step === 3 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Activity 3: Ladder of Life */}
          <div className="lg:col-span-7 wb-card rounded-3xl p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold text-[#0369A1]">Activity 3 · Largest to Smallest</p>
                <h2 className="text-lg font-extrabold text-[#241C47]">The Ladder of Life</h2>
              </div>
              {placed.length > 0 && !orderDone && (
                <button
                  type="button"
                  onClick={() => {
                    setPlaced([]);
                    setOrderMsg({ ok: true, text: 'Start again: tap the LARGEST structure first.' });
                  }}
                  className="min-h-[40px] px-3 rounded-xl border-2 border-[#241C47] bg-white text-xs font-bold flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              )}
            </div>

            <div
              className={`rounded-2xl p-3 border-2 text-sm font-bold ${
                orderMsg.ok
                  ? 'bg-[#EEF6FF] border-[#241C47] text-[#241C47]'
                  : 'bg-[#FFE4EC] border-[#D4235F] text-[#881337]'
              }`}
            >
              {orderMsg.text}
            </div>

            {/* 5 Ladder Slots */}
            <div className="space-y-2">
              {CORRECT_ORDER.map((_, idx) => {
                const filled = placed[idx];
                return (
                  <div
                    key={idx}
                    className={`min-h-[46px] px-3.5 py-2 rounded-2xl border-2 flex items-center justify-between ${
                      filled
                        ? 'bg-[#DCFCE7] border-[#0F8F55] text-[#14532D]'
                        : 'bg-[#FAF9FF] border-dashed border-[#A599D6] text-[#58507A]'
                    }`}
                  >
                    <span className="font-mono text-xs font-extrabold">
                      #{idx + 1} {idx === 0 ? '(Largest)' : idx === 4 ? '(Smallest)' : ''}
                    </span>
                    <span className="font-extrabold text-sm flex items-center gap-1.5">
                      {filled ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-[#0F8F55]" />
                          {filled}
                        </>
                      ) : (
                        'Tap a card below'
                      )}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Shuffled Cards */}
            <div className="flex flex-wrap gap-2">
              {SHUFFLED_CARDS.map((card) => {
                const used = placed.includes(card);
                return (
                  <button
                    key={card}
                    type="button"
                    disabled={used}
                    onClick={() => pickOrderCard(card)}
                    className={`min-h-[46px] px-4 py-2 rounded-2xl border-2 border-[#241C47] font-extrabold text-sm ${
                      used
                        ? 'bg-[#EDE9FE] text-[#58507A] opacity-50'
                        : 'bg-white hover:bg-[#FFD23F] shadow-[0_3px_0_#241C47]'
                    }`}
                  >
                    {card}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Activity 4: Gene-ius Thoughts (All 4 exact PDF starters) */}
          <div className="lg:col-span-5 wb-card rounded-3xl p-4 sm:p-5 space-y-3">
            <p className="text-xs font-extrabold text-[#D91C79]">Activity 4 · Reflection</p>
            <h3 className="text-base font-extrabold text-[#241C47]">Gene-ius Thoughts</h3>
            <p className="text-xs text-[#58507A]">
              Pick a reflection starter from your lesson log, finish the sentence, and save it to your offline Lab Log.
            </p>
            <div className="grid grid-cols-1 gap-1.5">
              {REFLECTION_STARTERS.map((st, idx) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    playTapSfx();
                    setStarterIdx(idx);
                    setSavedReflection(false);
                  }}
                  className={`min-h-[40px] px-3 py-1.5 rounded-xl border-2 text-left text-xs font-bold ${
                    starterIdx === idx
                      ? 'bg-[#FFD23F] border-[#241C47] text-[#241C47]'
                      : 'bg-[#FAF9FF] border-[#D4CDF0] text-[#58507A]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              value={reflection}
              onChange={(e) => {
                setReflection(e.target.value);
                setSavedReflection(false);
              }}
              placeholder="Write your thought here..."
              className="w-full rounded-2xl border-2 border-[#241C47] p-3 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#2FA8FF]"
            />
            <button
              type="button"
              onClick={saveThought}
              disabled={!reflection.trim()}
              className="wb-btn w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#2FA8FF] text-white font-extrabold text-sm"
            >
              {savedReflection ? '✓ Saved to Lab Log' : 'Save Reflection to Lab Log'}
            </button>

            <button
              type="button"
              disabled={!orderDone && !teacherUnlocked}
              onClick={() => goStep(4)}
              className="wb-btn w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#D91C79] text-white font-extrabold text-base mt-2"
            >
              {orderDone || teacherUnlocked
                ? 'Next: Match It Up Quiz'
                : 'Complete the 5-step Ladder to continue'}
            </button>
          </div>
        </div>
      )}

      {/* STAGE 4: EVALUATE QUIZ */}
      {step === 4 && (
        <div className="wb-card rounded-3xl p-4 sm:p-5">
          <QuizPanel
            questions={session.quiz}
            sessionNumber={2}
            onCheer={onCheer}
            onComplete={() => {
              playCelebrationSfx();
              onSessionComplete(2);
              setStep(5);
            }}
          />
        </div>
      )}

      {/* STAGE 5: COMPLETION */}
      {step === 5 && (
        <div className="wb-card rounded-3xl p-6 text-center space-y-3 animate-wb-pop">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#2FA8FF] border-2 border-[#241C47] mx-auto">
            <Sparkles className="w-7 h-7 text-white" />
          </div>
          <h2 className="text-2xl font-extrabold text-[#241C47]">Session 2 Complete!</h2>
          <p className="text-sm text-[#58507A] max-w-md mx-auto">
            You mastered the Ladder of Life from Cell down to Gene! Session 3: From DNA to Protein is now unlocked.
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
