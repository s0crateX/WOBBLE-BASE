import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Eye,
  Grid,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react';
import type { SessionComponentProps } from './types';
import { GENE_SCENARIOS, type GeneScenario } from '../lib/curriculum';
import {
  DNA_BASE_INFO,
  compareTemplateMutation,
  splitCodons,
  type DnaBase,
} from '../lib/genetics';
import { playErrorSfx, playSuccessSfx, playTapSfx, speakText } from '../lib/audio';
import { QuizPanel, SessionStepper } from '../components/SharedUI';

const BASES: DnaBase[] = ['A', 'T', 'C', 'G'];

// PDF p. 49 Activity 2: "Mystery Topic" 3-Clue Countdown Reveal
const MYSTERY_CLUES = [
  {
    num: 1,
    tag: 'Clue 1 · The Plot Twist',
    text: 'People assume I am always dangerous, yet most of the time I happen quietly in DNA without helping or harming health at all!',
    color: '#EEF6FF',
  },
  {
    num: 2,
    tag: 'Clue 2 · The Rule Breaker',
    text: 'When I disrupt an important protein, just one typo can bend red blood cells into sickles, clog lung airways with mucus, or break cell-division brakes.',
    color: '#FFF0F7',
  },
  {
    num: 3,
    tag: 'Clue 3 · The Verdict',
    text: 'I explain both serious genetic disorders AND everyday harmless traits like free vs. attached earlobes or fur shade!',
    color: '#FEF3C7',
  },
];

// Exact PDF p. 52 5-scenario Rapid Classification Drill
const RAPID_DRILL = [
  {
    id: 'd1',
    text: 'A silent codon substitution changes GAG to GAA, keeping the exact same amino acid (Glutamic acid).',
    answer: 'Neutral' as const,
    why: 'Because the amino acid did not change, the protein folds and works normally (Neutral).',
  },
  {
    id: 'd2',
    text: 'Altered hemoglobin (HBB) stiffens red blood cells into crescent shapes that block narrow blood vessels.',
    answer: 'Harmful' as const,
    why: 'Blocked blood flow reduces oxygen delivery and causes fatigue and pain (Harmful).',
  },
  {
    id: 'd3',
    text: 'An inherited variation produces attached earlobes instead of free earlobes.',
    answer: 'Neutral' as const,
    why: 'Earlobe attachment neither helps nor harms health or survival (Neutral).',
  },
  {
    id: 'd4',
    text: 'A misfolded CFTR membrane channel traps thick, sticky mucus inside lung airways.',
    answer: 'Harmful' as const,
    why: 'Impaired chloride ion transport harms breathing and digestion (Harmful).',
  },
  {
    id: 'd5',
    text: 'A broken TP53 cell-cycle checkpoint lets damaged cells divide uncontrollably into a tumor.',
    answer: 'Harmful' as const,
    why: 'Loss of cell-division control can lead to cancer (Harmful).',
  },
];

/* ---------- High-Detail Ribbon Protein Folding Visualizer (Zero WebGL Overhead) ---------- */
const ProteinFoldDiagram: React.FC<{ status: 'normal' | 'misfolded' | 'truncated' | 'altered-neutral' }> = ({
  status,
}) => (
  <div className="rounded-xl border-2 border-[#241C47] bg-[#0F172A] overflow-hidden p-1.5">
    <svg viewBox="0 0 220 84" className="w-full max-w-[280px] mx-auto h-[72px] block" role="img" aria-label={`3D ribbon protein folding: ${status}`}>
      <defs>
        <linearGradient id="p8-ok" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="50%" stopColor="#22C58B" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
        <linearGradient id="p8-neu" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id="p8-bad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="100%" stopColor="#E11D48" />
        </linearGradient>
      </defs>
      {status === 'normal' && (
        <g>
          <path d="M18 52 C34 12, 58 12, 74 42 C90 72, 114 72, 130 40 C146 10, 174 16, 198 46" fill="none" stroke="url(#p8-ok)" strokeWidth="10" strokeLinecap="round" />
          <path d="M18 52 C34 12, 58 12, 74 42 C90 72, 114 72, 130 40 C146 10, 174 16, 198 46" fill="none" stroke="#ECFDF5" strokeWidth="2.5" strokeDasharray="6 6" strokeLinecap="round" />
          {[36, 74, 112, 152, 188].map((x, i) => (
            <circle key={i} cx={x} cy={i % 2 === 0 ? 28 : 54} r="5" fill="#FFD23F" stroke="#0F172A" strokeWidth="1.5" />
          ))}
          <text x="110" y="79" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#86EFAC">STABLE 3D FOLD · ACTIVE SITE OPEN</text>
        </g>
      )}
      {status === 'altered-neutral' && (
        <g>
          <path d="M18 50 C36 16, 62 18, 78 42 C94 66, 116 64, 134 38 C150 14, 174 20, 198 44" fill="none" stroke="url(#p8-neu)" strokeWidth="10" strokeLinecap="round" />
          <circle cx="110" cy="54" r="7.5" fill="#FDE047" stroke="#0F172A" strokeWidth="2" />
          <text x="110" y="79" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#FDE68A">MINOR TONE SHIFT · HEALTHY FOLD</text>
        </g>
      )}
      {status === 'misfolded' && (
        <g>
          <path d="M22 58 L56 16 L76 62 L106 18 L128 58 L160 22 L192 52" fill="none" stroke="url(#p8-bad)" strokeWidth="8.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="106" cy="40" r="16" fill="#F43F5E" fillOpacity="0.35" stroke="#FDA4AF" strokeWidth="2" strokeDasharray="4 3" />
          <text x="110" y="79" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#FDA4AF">MISFOLDED CLUMP · FUNCTION LOST</text>
        </g>
      )}
      {status === 'truncated' && (
        <g>
          <path d="M22 48 C40 18, 66 18, 82 44" fill="none" stroke="url(#p8-bad)" strokeWidth="9" strokeLinecap="round" />
          <line x1="98" y1="20" x2="122" y2="56" stroke="#FB7185" strokeWidth="4.5" strokeLinecap="round" />
          <line x1="122" y1="20" x2="98" y2="56" stroke="#FB7185" strokeWidth="4.5" strokeLinecap="round" />
          <text x="164" y="42" textAnchor="middle" fontSize="13" fontWeight="900" fill="#FDA4AF">EARLY STOP</text>
          <text x="110" y="79" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#FDA4AF">INCOMPLETE POLYPEPTIDE CHAIN</text>
        </g>
      )}
    </svg>
  </div>
);

/* ---------- High-Detail Anatomical Live Organism Cross-Sections ---------- */
const OrganismCellScene: React.FC<{
  geneId: GeneScenario['id'];
  status: 'normal' | 'misfolded' | 'truncated' | 'altered-neutral';
}> = ({ geneId, status }) => {
  const disrupted = status === 'misfolded' || status === 'truncated';

  if (geneId === 'HBB') {
    return (
      <div className="rounded-xl border-2 border-[#241C47] bg-[#4C0519] overflow-hidden">
        <svg viewBox="0 0 300 112" className="w-full max-w-[360px] mx-auto h-28 block" role="img" aria-label="Detailed blood capillary with red blood cells">
          {/* Endothelial vessel walls */}
          <rect x="0" y="0" width="300" height="16" fill="#881337" />
          <rect x="0" y="96" width="300" height="16" fill="#881337" />
          <rect x="0" y="16" width="300" height="80" fill="#9F1239" />
          {/* Plasma flow lines */}
          <line x1="12" y1="34" x2="288" y2="34" stroke="#FB7185" strokeWidth="1.5" strokeDasharray="10 14" opacity="0.4" />
          <line x1="24" y1="76" x2="288" y2="76" stroke="#FB7185" strokeWidth="1.5" strokeDasharray="10 14" opacity="0.4" />

          {!disrupted ? (
            <g>
              {/* Smooth biconcave red blood cells + O2 bubbles */}
              {[40, 102, 164, 224, 272].map((x, i) => (
                <g key={x} transform={`translate(${x}, ${i % 2 === 0 ? 44 : 66})`}>
                  <ellipse cx="0" cy="0" rx="18" ry="11.5" fill="#EF4444" stroke="#450A0A" strokeWidth="2" />
                  <ellipse cx="0" cy="0" rx="8.5" ry="4.5" fill="#FCA5A5" opacity="0.85" />
                  <circle cx="14" cy="-12" r="4" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1" />
                </g>
              ))}
              <text x="150" y="12" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#FECDD3">
                SMOOTH O₂ BLOOD FLOW · FLEXIBLE BICONCAVE RBCs
              </text>
            </g>
          ) : (
            <g>
              {/* Narrowing capillary bottleneck + interlocking rigid sickle cells */}
              <path d="M 120 16 Q 160 32 200 16" fill="#881337" />
              <path d="M 120 96 Q 160 80 200 96" fill="#881337" />
              {[68, 124, 142, 158, 174, 148].map((x, i) => (
                <path
                  key={i}
                  d={`M${x} ${30 + (i % 3) * 16} C${x + 19} ${24 + (i % 3) * 16}, ${x + 21} ${50 + (i % 3) * 16}, ${x} ${56 + (i % 3) * 16} C${x + 9} ${46 + (i % 3) * 16}, ${x + 9} ${36 + (i % 3) * 16}, ${x} ${30 + (i % 3) * 16} Z`}
                  fill="#DC2626"
                  stroke="#FEF08A"
                  strokeWidth="1.8"
                />
              ))}
              <rect x="208" y="42" width="82" height="26" rx="8" fill="#FEF08A" stroke="#241C47" strokeWidth="2" />
              <text x="249" y="59" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#9F1239">CLOGGED!</text>
              <text x="150" y="12" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#FEF08A">
                RIGID CRESCENT CELLS BLOCK OXYGEN DELIVERY
              </text>
            </g>
          )}
        </svg>
      </div>
    );
  }

  if (geneId === 'CFTR') {
    return (
      <div className="rounded-xl border-2 border-[#241C47] bg-[#EFF6FF] overflow-hidden">
        <svg viewBox="0 0 300 112" className="w-full max-w-[360px] mx-auto h-28 block" role="img" aria-label="Detailed CFTR lung airway membrane bilayer">
          {/* Mucus layer on top */}
          <rect x="0" y="0" width="300" height={disrupted ? 54 : 24} fill={disrupted ? '#FACC15' : '#BAE6FD'} />
          <text x="150" y={disrupted ? 22 : 16} textAnchor="middle" fontSize="10" fontWeight="900" fill="#241C47">
            {disrupted ? 'THICK STICKY MUCUS TRAPS AIRWAY CILIA' : 'Thin, Hydrated Mucus Layer · Clear Airway'}
          </text>

          {/* Moving airway cilia hairs (upright vs flattened) */}
          {[22, 42, 62, 82, 218, 238, 258, 278].map((x) => (
            <path
              key={x}
              d={disrupted ? `M ${x} 62 Q ${x + 12} 54 ${x + 20} 58` : `M ${x} 62 Q ${x - 3} 42 ${x + 4} 32`}
              fill="none"
              stroke="#0369A1"
              strokeWidth="3"
              strokeLinecap="round"
            />
          ))}

          {/* Phospholipid bilayer membrane */}
          <rect x="0" y="62" width="300" height="28" fill="#DDD6FE" stroke="#241C47" strokeWidth="2" />
          {Array.from({ length: 24 }).map((_, i) => (
            <g key={i}>
              <circle cx={8 + i * 12.5} cy="64" r="3.5" fill="#7C5CFF" />
              <circle cx={8 + i * 12.5} cy="88" r="3.5" fill="#7C5CFF" />
            </g>
          ))}

          {/* Transmembrane CFTR Protein Channel */}
          <rect
            x="122"
            y="52"
            width="56"
            height="48"
            rx="10"
            fill={disrupted ? '#E11D48' : '#10B981'}
            stroke="#241C47"
            strokeWidth="2.5"
          />
          {!disrupted ? (
            <g>
              <rect x="141" y="50" width="18" height="52" fill="#EFF6FF" />
              <circle cx="150" cy="36" r="5.5" fill="#0284C7" stroke="#FFFFFF" strokeWidth="1.5" />
              <circle cx="150" cy="70" r="5.5" fill="#0284C7" stroke="#FFFFFF" strokeWidth="1.5" />
              <circle cx="150" cy="100" r="5.5" fill="#0284C7" stroke="#FFFFFF" strokeWidth="1.5" />
              <text x="188" y="80" fontSize="9.5" fontWeight="900" fill="#0F766E">Cl⁻ Pumping</text>
            </g>
          ) : (
            <g>
              <line x1="134" y1="62" x2="166" y2="88" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
              <line x1="166" y1="62" x2="134" y2="88" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
              <text x="186" y="80" fontSize="9.5" fontWeight="900" fill="#9F1239">Gate Jammed</text>
            </g>
          )}
        </svg>
      </div>
    );
  }

  if (geneId === 'TP53') {
    return (
      <div className="rounded-xl border-2 border-[#241C47] bg-[#0F172A] overflow-hidden">
        <svg viewBox="0 0 300 112" className="w-full max-w-[360px] mx-auto h-28 block" role="img" aria-label="Detailed tissue cell-cycle checkpoint illustration">
          {/* Basement membrane */}
          <rect x="0" y="92" width="300" height="20" fill="#334155" />
          <line x1="0" y1="92" x2="300" y2="92" stroke="#94A3B8" strokeWidth="3" />
          {!disrupted ? (
            <g>
              {[34, 80, 126, 172, 218, 264].map((x) => (
                <g key={x}>
                  <rect x={x - 20} y="46" width="40" height="44" rx="10" fill="#34D399" stroke="#064E3B" strokeWidth="2.5" />
                  <circle cx={x} cy="68" r="8" fill="#065F46" />
                  {/* Glowing p53 checkpoint shield */}
                  <circle cx={x} cy="34" r="6" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1.5" />
                </g>
              ))}
              <text x="150" y="18" textAnchor="middle" fontSize="10" fontWeight="900" fill="#86EFAC">
                p53 CHECKPOINT ACTIVE · REGULATED MONOLAYER TISSUE
              </text>
            </g>
          ) : (
            <g>
              {[
                [66, 76], [98, 78], [130, 74], [164, 78], [196, 76],
                [84, 52], [116, 48], [148, 52], [180, 50],
                [108, 28], [138, 26], [164, 32],
              ].map(([cx, cy], idx) => (
                <g key={idx}>
                  <circle cx={cx} cy={cy} r="15" fill="#F43F5E" stroke="#881337" strokeWidth="2" />
                  <circle cx={cx + 2} cy={cy - 1} r="5.5" fill="#4C0519" />
                </g>
              ))}
              <rect x="206" y="34" width="84" height="36" rx="8" fill="#FEF08A" stroke="#241C47" strokeWidth="2" />
              <text x="248" y="50" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#9F1239">UNCHECKED</text>
              <text x="248" y="63" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#9F1239">TUMOR MASS!</text>
            </g>
          )}
        </svg>
      </div>
    );
  }

  // MC1R Coat Color (Detailed Grassland Habitat)
  const furColor = status === 'altered-neutral' ? '#FDE68A' : '#D97706';
  const furShadow = status === 'altered-neutral' ? '#F59E0B' : '#92400E';
  return (
    <div className="rounded-xl border-2 border-[#241C47] bg-[#ECFDF5] overflow-hidden">
      <svg viewBox="0 0 300 112" className="w-full max-w-[360px] mx-auto h-28 block" role="img" aria-label="Grassland mammal coat pigment variation">
        <rect x="0" y="0" width="300" height="74" fill="#BAE6FD" />
        <circle cx="262" cy="24" r="14" fill="#FDE047" />
        <rect x="0" y="72" width="300" height="40" fill="#4ADE80" />
        {/* Grass tufts */}
        {[24, 58, 224, 268].map((x) => (
          <path key={x} d={`M ${x} 86 L ${x - 4} 70 M ${x} 86 L ${x + 5} 72`} stroke="#15803D" strokeWidth="2.5" strokeLinecap="round" />
        ))}
        {/* Grassland Mammal */}
        <g transform="translate(96, 26)">
          <ellipse cx="48" cy="40" rx="38" ry="22" fill={furColor} stroke="#241C47" strokeWidth="2.5" />
          <path d="M 22 44 Q 48 56 76 44" fill="none" stroke={furShadow} strokeWidth="4" strokeLinecap="round" opacity="0.55" />
          <circle cx="88" cy="28" r="16" fill={furColor} stroke="#241C47" strokeWidth="2.5" />
          <ellipse cx="80" cy="11" rx="6" ry="11" fill={furColor} stroke="#241C47" strokeWidth="2" />
          <circle cx="93" cy="26" r="3" fill="#241C47" />
          <circle cx="101" cy="31" r="2.5" fill="#78350F" />
          <circle cx="10" cy="34" r="7" fill={furColor} stroke="#241C47" strokeWidth="2" />
          <line x1="30" y1="56" x2="28" y2="70" stroke="#241C47" strokeWidth="4" strokeLinecap="round" />
          <line x1="66" y1="56" x2="68" y2="70" stroke="#241C47" strokeWidth="4" strokeLinecap="round" />
        </g>
        <text x="12" y="18" fontSize="10.5" fontWeight="900" fill="#065F46">
          {status === 'altered-neutral'
            ? 'Warm sandy coat · Healthy & Neutral!'
            : 'Standard tan coat · Healthy in grassland'}
        </text>
      </svg>
    </div>
  );
};

export default function Session8Outcomes({
  session,
  teacherUnlocked,
  geneBadges,
  onOpenCodonChart,
  onAddLabEntry,
  onUnlockGeneBadge,
  onCheer,
  onSessionComplete,
  onBackToHub,
}: SessionComponentProps) {
  // Stage 1: Mystery Topic 3-Clue Reveal | Stage 2: 4-Gene Live Lab | Stage 3: PDF 5-Scenario Classifier | Stage 4: Quiz | Stage 5: Mastery
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [maxReached, setMaxReached] = useState(1);

  // Stage 1 Hook (PDF Activity 2: "Mystery Topic" 3-Clue Countdown)
  const [revealedClues, setRevealedClues] = useState<number>(1);
  const [mysterySolved, setMysterySolved] = useState<boolean>(false);
  const [mysteryMsg, setMysteryMsg] = useState<string>('Unlock all 3 clues, then guess today’s mystery science topic!');

  // Stage 2: 4-Gene Lab state
  const [geneIdx, setGeneIdx] = useState(0);
  const activeGene = GENE_SCENARIOS[geneIdx];

  const [dnaMap, setDnaMap] = useState<Record<string, string>>(() => ({
    HBB: GENE_SCENARIOS[0].normalDna,
    CFTR: GENE_SCENARIOS[1].normalDna,
    TP53: GENE_SCENARIOS[2].normalDna,
    MC1R: GENE_SCENARIOS[3].normalDna,
  }));
  const [selectedTile, setSelectedTile] = useState<number>(4);

  const [pickedEffect, setPickedEffect] = useState<'Neutral' | 'Harmful' | null>(null);
  const [pickedReason, setPickedReason] = useState<string | null>(null);
  const [classifyMsg, setClassifyMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Stage 3 Rapid Drill
  const [drillSolved, setDrillSolved] = useState<Record<string, boolean>>({});
  const [drillMsg, setDrillMsg] = useState<Record<string, { ok: boolean; text: string }>>({});

  const currentDna = dnaMap[activeGene.id] || activeGene.normalDna;

  const comparison = useMemo(
    () => compareTemplateMutation(activeGene.normalDna, currentDna, 'coding'),
    [activeGene.normalDna, currentDna],
  );

  const evalResult = useMemo(
    () => activeGene.evaluate(currentDna, comparison.mutatedProtein, comparison.impact),
    [activeGene, currentDna, comparison.mutatedProtein, comparison.impact],
  );

  const unlockedBadgeCount = Object.values(geneBadges).filter(Boolean).length;

  const updateGeneDna = (nextDna: string) => {
    setDnaMap((prev) => ({ ...prev, [activeGene.id]: nextDna }));
    setPickedEffect(null);
    setPickedReason(null);
    setClassifyMsg(null);
  };

  const handleSwapBase = (base: DnaBase) => {
    const arr = currentDna.split('');
    if (selectedTile >= arr.length) return;
    arr[selectedTile] = base;
    playTapSfx();
    updateGeneDna(arr.join(''));
  };

  const handleDeleteBase = () => {
    if (currentDna.length <= 6) return;
    const next = currentDna.slice(0, selectedTile) + currentDna.slice(selectedTile + 1);
    playTapSfx();
    setSelectedTile(Math.min(selectedTile, next.length - 1));
    updateGeneDna(next);
  };

  const handleCheckClassification = () => {
    if (evalResult.classification === 'Normal') {
      playErrorSfx();
      setClassifyMsg({
        ok: false,
        text: 'Apply a mutation first (tap a base or choose a Preset) before classifying its effect!',
      });
      return;
    }
    if (!pickedEffect || !pickedReason) {
      playErrorSfx();
      setClassifyMsg({
        ok: false,
        text: 'Select BOTH an effect (Neutral or Harmful) and the best biological reason.',
      });
      return;
    }

    const correct =
      pickedEffect === evalResult.classification && pickedReason === evalResult.correctReasonId;

    if (correct) {
      playSuccessSfx();
      onUnlockGeneBadge(activeGene.id);
      setClassifyMsg({
        ok: true,
        text: `Badge earned for ${activeGene.id}! ${evalResult.organismSummary}`,
      });
      onCheer(`${activeGene.id} Mastery Badge unlocked!`);
      onAddLabEntry({
        sessionId: 8,
        sessionTitle: session.title,
        title: `${activeGene.name} — ${evalResult.classification} Mutation`,
        originalDna: activeGene.normalDna,
        mutatedDna: currentDna,
        mrna: splitCodons(comparison.mutatedMrna).join('-'),
        aminoAcids: comparison.mutatedProtein,
        traitOrEffect: `${evalResult.classification}: ${evalResult.organismSummary}`,
      });
    } else {
      playErrorSfx();
      setClassifyMsg({
        ok: false,
        text:
          pickedEffect !== evalResult.classification
            ? `Look at the Live Cell View and Protein Folding above — did this mutation disrupt essential health, or leave the organism unharmed?`
            : `You picked ${pickedEffect} correctly! Now pick the reason that matches what happened to the amino acids and protein.`,
      });
    }
  };

  const allDrillDone = Object.keys(drillSolved).length >= RAPID_DRILL.length;

  const goToStep = (next: 1 | 2 | 3 | 4) => {
    playTapSfx();
    setStep(next);
    setMaxReached((m) => Math.max(m, next));
  };

  return (
    <div className="space-y-4">
      <SessionStepper
        labels={session.stepLabels}
        currentStep={step}
        maxReachedStep={maxReached}
        teacherUnlocked={teacherUnlocked}
        onSelectStep={goToStep}
      />

      {/* STAGE 1: PDF ACTIVITY 2 — "MYSTERY TOPIC" 3-CLUE COUNTDOWN REVEAL */}
      {step === 1 && (
        <div className="wb-card p-4 sm:p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#22C58B]">
                Warm-Up Hook · Activity 2: Mystery Topic Reveal
              </p>
              <h2 className="text-lg sm:text-xl font-extrabold text-[#241C47]">
                Crack the 3 Clues to Unlock the Final Lab!
              </h2>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#ECFDF5] border-2 border-[#241C47] flex items-center justify-center shrink-0">
              <HelpCircle className="w-5 h-5 text-[#0F8F55]" />
            </div>
          </div>

          <div className="space-y-2.5">
            {MYSTERY_CLUES.map((clue) => {
              const unlocked = revealedClues >= clue.num;
              return (
                <div
                  key={clue.num}
                  className="rounded-2xl border-2 border-[#241C47] p-3.5 transition-all"
                  style={{ backgroundColor: unlocked ? clue.color : '#FAF9FF' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#241C47]">{clue.tag}</span>
                    {!unlocked && revealedClues === clue.num - 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          playTapSfx();
                          setRevealedClues(clue.num);
                        }}
                        className="min-h-[34px] px-3 rounded-xl border-2 border-[#241C47] bg-[#FFD23F] text-xs font-extrabold flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" /> Reveal Clue #{clue.num}
                      </button>
                    )}
                  </div>
                  <p className={`text-sm mt-1.5 leading-snug ${unlocked ? 'font-bold text-[#241C47]' : 'text-[#94A3B8] italic'}`}>
                    {unlocked ? clue.text : 'Locked — reveal the previous clue first.'}
                  </p>
                </div>
              );
            })}
          </div>

          {revealedClues >= 3 && (
            <div className="rounded-2xl bg-[#FAF9FF] border-2 border-[#241C47] p-3.5 space-y-2.5 animate-wb-pop">
              <p className="text-xs font-extrabold text-[#241C47]">What is our final mystery topic?</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { label: 'Photosynthesis & Respiration', ok: false },
                  { label: 'Harmful & Neutral Effects of Mutations', ok: true },
                  { label: 'Plate Tectonics & Volcanoes', ok: false },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    disabled={mysterySolved}
                    onClick={() => {
                      if (opt.ok) {
                        playSuccessSfx();
                        setMysterySolved(true);
                        setMysteryMsg('Mystery solved! Ready to test HBB, CFTR, TP53, and MC1R in the Live Organism Lab.');
                        onCheer('Mystery Cracked!');
                      } else {
                        playErrorSfx();
                        setMysteryMsg('Re-read Clues 2 & 3: sickle red blood cells, lung mucus, and earlobes!');
                      }
                    }}
                    className={`min-h-[48px] px-3 py-2 rounded-xl border-2 border-[#241C47] text-xs font-extrabold ${
                      mysterySolved && opt.ok ? 'bg-[#22C58B] text-[#241C47]' : 'bg-white hover:bg-[#FFD23F]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <p className="text-xs font-bold text-[#241C47]">{mysteryMsg}</p>
            </div>
          )}

          <button
            type="button"
            disabled={!mysterySolved && !teacherUnlocked}
            onClick={() => goToStep(2)}
            className="wb-btn w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#D91C79] text-white font-extrabold text-base flex items-center justify-center gap-2"
          >
            {mysterySolved || teacherUnlocked
              ? 'Launch 4-Gene Live Organism Lab'
              : 'Reveal all 3 clues & crack the mystery to continue'}
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* STAGE 2: HIGH-END 4-GENE LIVE CHAIN-REACTION LAB */}
      {step === 2 && (
        <div className="space-y-4">
          <div className="wb-card p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#22C58B]">
                  Explore · 4-Gene Live Chain-Reaction Lab
                </p>
                <h2 className="text-lg sm:text-xl font-extrabold text-[#241C47]">
                  DNA → Protein → Live Cell &amp; Organism Simulator
                </h2>
              </div>
              <div className="flex items-center gap-1.5 text-sm font-extrabold text-[#241C47]">
                <Award className="w-4 h-4 text-[#D91C79]" />
                <span className="font-mono tabular-nums">{unlockedBadgeCount}/4 badges</span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {GENE_SCENARIOS.map((g, idx) => {
                const earned = geneBadges[g.id];
                const active = idx === geneIdx;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      playTapSfx();
                      setGeneIdx(idx);
                      setSelectedTile(4);
                      setPickedEffect(null);
                      setPickedReason(null);
                      setClassifyMsg(null);
                    }}
                    className={`min-h-[50px] px-2.5 py-2 rounded-xl border-2 border-[#241C47] text-left transition-all ${
                      active
                        ? 'bg-[#FFD23F] shadow-[0_2px_0_#241C47]'
                        : earned
                        ? 'bg-[#DCFCE7]'
                        : 'bg-[#FAF9FF]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-extrabold text-[#241C47] truncate">
                        {g.shortName}
                      </span>
                      {earned && <Award className="w-4 h-4 text-[#0F8F55] shrink-0" />}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Gene DNA Builder */}
            <div className="bg-[#F6F5FF] border-2 border-[#241C47] rounded-2xl p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-[#241C47]">
                    {activeGene.name}
                  </h3>
                  <p className="text-xs font-semibold text-[#58507A]">{activeGene.organFocus}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onOpenCodonChart(splitCodons(comparison.mutatedMrna)[1] || 'GAG')}
                    className="wb-btn min-h-[38px] px-2.5 py-1 rounded-xl bg-white text-[#241C47] font-bold text-xs flex items-center gap-1"
                  >
                    <Grid className="w-3.5 h-3.5" /> Codons
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playTapSfx();
                      updateGeneDna(activeGene.normalDna);
                    }}
                    className="wb-btn min-h-[38px] px-2.5 py-1 rounded-xl bg-white text-[#241C47] font-bold text-xs flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Reset
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {activeGene.presets.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      playTapSfx();
                      updateGeneDna(preset.dna);
                    }}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl border-2 border-[#241C47] text-xs font-extrabold ${
                      currentDna === preset.dna
                        ? 'bg-[#D91C79] text-white'
                        : 'bg-white text-[#241C47] hover:bg-[#FFD23F]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#58507A]">
                  Coding DNA (5′ → 3′) · Gold outline = Target Codon #2
                </p>
                <div className="flex flex-wrap items-center gap-1">
                  {currentDna.split('').map((ch, idx) => {
                    const info = DNA_BASE_INFO[ch as DnaBase];
                    const inTarget =
                      idx >= activeGene.targetCodonRange[0] &&
                      idx <= activeGene.targetCodonRange[1];
                    const isSelected = idx === selectedTile;
                    return (
                      <React.Fragment key={idx}>
                        {idx > 0 && idx % 3 === 0 && (
                          <span className="text-[#58507A] font-bold text-xs px-0.5">|</span>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            playTapSfx();
                            setSelectedTile(idx);
                          }}
                          className={`w-8 h-10 sm:w-9 rounded-lg border-2 font-mono font-extrabold text-sm flex items-center justify-center ${
                            isSelected
                              ? 'border-[#241C47] ring-3 ring-[#D91C79] -translate-y-0.5'
                              : inTarget
                              ? 'border-[#B45309] ring-2 ring-[#FFD23F]'
                              : 'border-[#241C47]'
                          }`}
                          style={{ backgroundColor: info.color, color: info.textColor }}
                        >
                          {ch}
                        </button>
                      </React.Fragment>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-xs font-bold text-[#58507A]">
                    Edit base #{selectedTile + 1}:
                  </span>
                  {BASES.map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => handleSwapBase(b)}
                      className="wb-btn min-w-[40px] min-h-[40px] rounded-xl font-mono font-extrabold text-xs"
                      style={{
                        backgroundColor: DNA_BASE_INFO[b].color,
                        color: DNA_BASE_INFO[b].textColor,
                      }}
                    >
                      {b}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleDeleteBase}
                    disabled={currentDna.length <= 6}
                    className="wb-btn min-h-[40px] px-2.5 rounded-xl bg-[#FFE4EC] text-[#881337] font-extrabold text-xs flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> DEL
                  </button>
                </div>
              </div>
            </div>

            {/* Live 3-Stage Chain Reaction */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <div className="bg-white border-2 border-[#241C47] rounded-2xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#2FA8FF]">
                    1. mRNA &amp; 3D Protein Ribbon
                  </span>
                  <span className="text-xs font-extrabold uppercase text-[#D91C79]">
                    {comparison.impact}
                  </span>
                </div>
                <div className="font-mono text-xs bg-[#FAF9FF] border border-[#D4CDF0] rounded-xl p-2 space-y-1">
                  <div>
                    <span className="text-[#58507A]">mRNA: </span>
                    <strong className="text-[#241C47]">
                      {splitCodons(comparison.mutatedMrna).join(' · ')}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#58507A]">Chain: </span>
                    <strong className="text-[#241C47]">
                      {comparison.mutatedProtein.join(' – ')}
                    </strong>
                  </div>
                </div>
                <ProteinFoldDiagram status={evalResult.proteinStatus} />
                <p className="text-xs font-semibold text-[#241C47] leading-snug">
                  {evalResult.proteinSummary}
                </p>
              </div>

              <div className="bg-white border-2 border-[#241C47] rounded-2xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#D91C79]">
                    2. Live Anatomical Cell View
                  </span>
                  <button
                    type="button"
                    onClick={() => speakText(evalResult.organismSummary, true)}
                    aria-label="Read organism outcome aloud"
                    className="w-8 h-8 rounded-lg border border-[#241C47] flex items-center justify-center bg-[#FAF9FF]"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <OrganismCellScene geneId={activeGene.id} status={evalResult.proteinStatus} />
                <p className="text-xs font-semibold text-[#241C47] leading-snug">
                  {evalResult.organismSummary}
                </p>
              </div>
            </div>

            {/* Classify Effect Panel to unlock Gene Badge */}
            <div className="bg-[#FFFBEB] border-2 border-[#241C47] rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-[#241C47]">
                  3. Classify this {activeGene.id} mutation to earn its Mastery Badge
                </h3>
                {geneBadges[activeGene.id] && (
                  <span className="text-xs font-extrabold text-[#0F8F55] flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" /> Earned
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {(['Neutral', 'Harmful'] as const).map((eff) => (
                  <button
                    key={eff}
                    type="button"
                    onClick={() => {
                      playTapSfx();
                      setPickedEffect(eff);
                    }}
                    className={`min-h-[44px] rounded-xl border-2 border-[#241C47] font-extrabold text-sm ${
                      pickedEffect === eff
                        ? eff === 'Neutral'
                          ? 'bg-[#2FA8FF] text-[#241C47] shadow-[0_2px_0_#241C47]'
                          : 'bg-[#FF4FA3] text-[#241C47] shadow-[0_2px_0_#241C47]'
                        : 'bg-white text-[#241C47]'
                    }`}
                  >
                    {eff} Effect
                  </button>
                ))}
              </div>

              <div className="space-y-1.5">
                {activeGene.reasonOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      playTapSfx();
                      setPickedReason(opt.id);
                    }}
                    className={`w-full min-h-[44px] px-3 py-2 rounded-xl border-2 text-left text-xs sm:text-sm font-semibold ${
                      pickedReason === opt.id
                        ? 'bg-[#FFD23F] border-[#241C47] text-[#241C47]'
                        : 'bg-white border-[#D4CDF0] text-[#241C47]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleCheckClassification}
                className="wb-btn w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#22C58B] text-[#241C47] font-extrabold text-sm"
              >
                Check Answer &amp; Earn {activeGene.id} Badge
              </button>

              {classifyMsg && (
                <p
                  className={`text-xs sm:text-sm font-bold ${
                    classifyMsg.ok ? 'text-[#0F8F55]' : 'text-[#D4235F]'
                  }`}
                >
                  {classifyMsg.text}
                </p>
              )}
            </div>

            <button
              type="button"
              disabled={!teacherUnlocked && unlockedBadgeCount < 2}
              onClick={() => goToStep(3)}
              className="wb-btn w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#D91C79] text-white font-extrabold text-base flex items-center justify-center gap-2"
            >
              {unlockedBadgeCount >= 2 || teacherUnlocked
                ? 'Next: Neutral vs. Harmful Rapid Check'
                : `Unlock at least 2 Gene Badges first (${unlockedBadgeCount}/4 earned)`}
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* STAGE 3: PDF COMPARISON TABLE + 5-SCENARIO RAPID CLASSIFIER */}
      {step === 3 && (
        <div className="space-y-4">
          {/* PDF pp. 50-51 Quick Comparison Reference Table */}
          <div className="wb-card p-4 sm:p-5 space-y-3">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#0F8F55]">
              Quick Reference · Harmful vs. Neutral Mutations
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-2xl bg-[#FFF0F7] border-2 border-[#241C47] p-3 space-y-1">
                <p className="font-extrabold text-sm text-[#BE185D]">Harmful Mutations</p>
                <p className="text-[#241C47]">Disrupt an essential protein&apos;s shape or function, reducing health or survival.</p>
                <p className="font-bold text-[#58507A]">Examples: Sickle cell anemia (HBB), Cystic fibrosis (CFTR), Cancer risk (TP53).</p>
              </div>
              <div className="rounded-2xl bg-[#EEF6FF] border-2 border-[#241C47] p-3 space-y-1">
                <p className="font-extrabold text-sm text-[#0369A1]">Neutral Mutations (Most Common!)</p>
                <p className="text-[#241C47]">Keep the same amino acid (silent wobble) OR alter a harmless trait with zero impact on survival.</p>
                <p className="font-bold text-[#58507A]">Examples: Silent codon swap (GAG→GAA), free vs. attached earlobes, everyday coat shade.</p>
              </div>
            </div>
          </div>

          <div className="wb-card p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#2FA8FF]">
                  Elaborate · Rapid Field Classification (5 Scenarios)
                </p>
                <h2 className="text-lg sm:text-xl font-extrabold text-[#241C47]">
                  Sort each real-world outcome as Neutral or Harmful
                </h2>
              </div>
              <span className="font-mono font-extrabold text-sm tabular-nums text-[#241C47]">
                {Object.keys(drillSolved).length} / {RAPID_DRILL.length}
              </span>
            </div>

            <div className="space-y-3">
              {RAPID_DRILL.map((item, idx) => {
                const done = !!drillSolved[item.id];
                const fb = drillMsg[item.id];
                return (
                  <div
                    key={item.id}
                    className={`border-2 border-[#241C47] rounded-2xl p-3.5 space-y-2.5 ${
                      done ? 'bg-[#F0FDF4]' : 'bg-[#FAF9FF]'
                    }`}
                  >
                    <p className="text-sm font-bold text-[#241C47]">
                      {idx + 1}. {item.text}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {(['Neutral', 'Harmful'] as const).map((choice) => (
                        <button
                          key={choice}
                          type="button"
                          disabled={done}
                          onClick={() => {
                            if (choice === item.answer) {
                              playSuccessSfx();
                              setDrillSolved((prev) => ({ ...prev, [item.id]: true }));
                              setDrillMsg((prev) => ({
                                ...prev,
                                [item.id]: { ok: true, text: item.why },
                              }));
                              onCheer('Correct!');
                            } else {
                              playErrorSfx();
                              setDrillMsg((prev) => ({
                                ...prev,
                                [item.id]: {
                                  ok: false,
                                  text: 'Think: does this change harm health/survival, or leave health unchanged?',
                                },
                              }));
                            }
                          }}
                          className={`min-h-[44px] rounded-xl border-2 border-[#241C47] font-extrabold text-xs sm:text-sm ${
                            done && item.answer === choice
                              ? 'bg-[#22C58B] text-[#241C47]'
                              : 'bg-white hover:bg-[#FFD23F] text-[#241C47]'
                          }`}
                        >
                          {choice}
                        </button>
                      ))}
                    </div>
                    {fb && (
                      <p
                        className={`text-xs sm:text-sm font-bold ${
                          fb.ok ? 'text-[#0F8F55]' : 'text-[#D4235F]'
                        }`}
                      >
                        {fb.text}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              disabled={!teacherUnlocked && !allDrillDone}
              onClick={() => goToStep(4)}
              className="wb-btn w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#D91C79] text-white font-extrabold text-base flex items-center justify-center gap-2"
            >
              {allDrillDone || teacherUnlocked
                ? 'Next: Final Session 8 Check'
                : `Classify all ${RAPID_DRILL.length} items to continue`}
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* STAGE 4: FINAL EVALUATE QUIZ */}
      {step === 4 && (
        <div className="wb-card p-4 sm:p-5">
          <QuizPanel
            questions={session.quiz}
            sessionNumber={session.id}
            onCheer={onCheer}
            onComplete={() => {
              onSessionComplete(session.id);
              setStep(5);
            }}
          />
        </div>
      )}

      {/* STAGE 5: GRAND MASTERY CELEBRATION */}
      {step === 5 && (
        <div className="wb-card p-6 text-center space-y-4 animate-wb-pop">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#FFD23F] border-2 border-[#241C47] flex items-center justify-center">
            <Sparkles className="w-9 h-9 text-[#241C47]" />
          </div>
          <h2 className="text-2xl font-extrabold text-[#241C47]">
            All 8 WOBBLE BASE Sessions Mastered!
          </h2>
          <p className="text-sm sm:text-base text-[#58507A] max-w-md mx-auto">
            You completed DNA structure, organization, transcription, replication, point and
            chromosomal mutations, beneficial adaptations, and the 4-Gene Live Lab ({unlockedBadgeCount}
            /4 Gene Mastery Badges). Open your Lab Log to export or print your summary!
          </p>
          <button
            type="button"
            onClick={onBackToHub}
            className="wb-btn min-h-[48px] px-6 py-3 rounded-2xl bg-[#22C58B] text-[#241C47] font-extrabold text-base"
          >
            Return to Session Hub
          </button>
        </div>
      )}
    </div>
  );
}
