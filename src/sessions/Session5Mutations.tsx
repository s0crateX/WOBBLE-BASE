import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FlaskConical,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react';
import type { SessionComponentProps } from './types';
import {
  DNA_BASE_INFO,
  analyzePointMutation,
  type DnaBase,
} from '../lib/genetics';
import { playErrorSfx, playSuccessSfx, playTapSfx, speakText } from '../lib/audio';
import { QuizPanel, SessionStepper } from '../components/SharedUI';

const ORIGINAL_SEQ = 'ATCGGA';
const BASES: DnaBase[] = ['A', 'T', 'C', 'G'];

type CopyMode = 'substitution' | 'insertion' | 'deletion';

// PDF Activity 2: "Spot the Change!" Word Code Hook
const WORD_HOOK_ITEMS: {
  id: string;
  before: string;
  after: string;
  changeLabel: string;
  answer: CopyMode;
  explain: string;
}[] = [
  {
    id: 'w1',
    before: 'S U N',
    after: 'S O N',
    changeLabel: 'U swapped to O (still 3 letters)',
    answer: 'substitution',
    explain: 'Swapping one letter for another is just like a DNA Substitution!',
  },
  {
    id: 'w2',
    before: 'C A T',
    after: 'C A R T',
    changeLabel: 'Extra R squeezed in (3 → 4 letters)',
    answer: 'insertion',
    explain: 'Adding an extra letter is just like a DNA Insertion!',
  },
  {
    id: 'w3',
    before: 'P L A N T',
    after: 'P A N T',
    changeLabel: 'Letter L removed (5 → 4 letters)',
    answer: 'deletion',
    explain: 'Removing a letter is just like a DNA Deletion!',
  },
];

// PDF Activity 3 Step 1: 4 Tap-to-Learn Concept Cards
const CONCEPT_CARDS = [
  {
    id: 'mutation',
    title: 'Mutation',
    summary: 'Any change in the DNA sequence of bases (A, T, C, G) or in a chromosome.',
    color: '#EDE9FE',
  },
  {
    id: 'substitution',
    title: 'Substitution',
    summary: 'One DNA base is SWAPPED for another. Total base count stays the same!',
    color: '#FEF3C7',
  },
  {
    id: 'insertion',
    title: 'Insertion',
    summary: 'One or more extra bases are ADDED, increasing base count & shifting codons (frameshift).',
    color: '#E0F2FE',
  },
  {
    id: 'deletion',
    title: 'Deletion',
    summary: 'One or more bases are REMOVED, shortening the sequence & shifting codons (frameshift).',
    color: '#FCE7F3',
  },
];

interface IdentifyCase {
  id: string;
  original: string;
  mutated: string;
  answer: CopyMode;
  hint: string;
  explanation: string;
}

const IDENTIFY_CASES: IdentifyCase[] = [
  {
    id: 'i1',
    original: 'A T C G G A',
    mutated: 'A T G G G A',
    answer: 'substitution',
    hint: 'Count the letters: both have 6 bases, and base #3 changed from C to G.',
    explanation: 'Substitution — C was swapped for G while total base count stayed 6.',
  },
  {
    id: 'i2',
    original: 'A T C G G A',
    mutated: 'A T C A G G A',
    answer: 'insertion',
    hint: 'Count the letters: 6 became 7 because an extra A squeezed in.',
    explanation: 'Insertion — adding A increased the length from 6 to 7 and shifted later codons.',
  },
  {
    id: 'i3',
    original: 'A T C G G A',
    mutated: 'A T G G A',
    answer: 'deletion',
    hint: 'Count the letters: 6 dropped to 5 because C disappeared.',
    explanation: 'Deletion — removing C shortened the sequence to 5 bases (frameshift!).',
  },
  {
    id: 'i4',
    original: 'G A G',
    mutated: 'G T G',
    answer: 'substitution',
    hint: 'This is the real sickle cell change: A swapped for T, still 3 bases.',
    explanation: 'Substitution — the classic sickle cell mutation swaps A to T inside the GAG codon.',
  },
  {
    id: 'i5',
    original: 'C T A G C T',
    mutated: 'C T A G C C T',
    answer: 'insertion',
    hint: '6 bases grew into 7 bases — an extra C was added near the end.',
    explanation: 'Insertion — inserting one extra C shifted the sequence length from 6 to 7.',
  },
];

// Exact PDF Activity 4 ("I am a Scientist") starters
const SCIENTIST_STARTERS = [
  'As a scientist, I think this single-base change (GAG → GTG) is worth studying because...',
  'A small change in DNA matters because...',
];

function groupTriplets(seq: string): string {
  const chunks: string[] = [];
  for (let i = 0; i < seq.length; i += 3) {
    chunks.push(seq.slice(i, i + 3));
  }
  return chunks.join(' · ');
}

export default function Session5Mutations({
  session,
  teacherUnlocked,
  narrationOn,
  onAddLabEntry,
  onCheer,
  onSessionComplete,
  onBackToHub,
}: SessionComponentProps) {
  // Stage 1: Spot the Change Word Game + 4 Concept Cards | Stage 2: Workbench | Stage 3: Identify + Scientist Reflection | Stage 4: Quiz | Stage 5: Done
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [maxReached, setMaxReached] = useState(1);

  // Stage 1 Hook state
  const [wordSolved, setWordSolved] = useState<Record<string, boolean>>({});
  const [wordFeedback, setWordFeedback] = useState<Record<string, string>>({});
  const [seenConcepts, setSeenConcepts] = useState<Record<string, boolean>>({});

  // Stage 2 Workbench state
  const [activeMode, setActiveMode] = useState<CopyMode>('substitution');
  const [copies, setCopies] = useState<Record<CopyMode, string>>({
    substitution: ORIGINAL_SEQ,
    insertion: ORIGINAL_SEQ,
    deletion: ORIGINAL_SEQ,
  });
  const [selectedIdx, setSelectedIdx] = useState<number>(2);
  const [insertGap, setInsertGap] = useState<number>(3);
  const [tableSaved, setTableSaved] = useState(false);

  // Stage 3 Classifier + Scientist Reflection state
  const [idSolved, setIdSolved] = useState<Record<string, boolean>>({});
  const [idFeedback, setIdFeedback] = useState<Record<string, { ok: boolean; text: string }>>({});
  const [starterIdx, setStarterIdx] = useState(0);
  const [scientistNote, setScientistNote] = useState('');
  const [noteSaved, setNoteSaved] = useState(false);

  const subAnalysis = useMemo(
    () => analyzePointMutation(ORIGINAL_SEQ, copies.substitution),
    [copies.substitution],
  );
  const insAnalysis = useMemo(
    () => analyzePointMutation(ORIGINAL_SEQ, copies.insertion),
    [copies.insertion],
  );
  const delAnalysis = useMemo(
    () => analyzePointMutation(ORIGINAL_SEQ, copies.deletion),
    [copies.deletion],
  );

  const verified: Record<CopyMode, boolean> = {
    substitution: subAnalysis.kind === 'substitution',
    insertion: insAnalysis.kind === 'insertion' && insAnalysis.deltaLength === 1,
    deletion: delAnalysis.kind === 'deletion' && delAnalysis.deltaLength === -1,
  };

  const wordSolvedCount = Object.keys(wordSolved).length;
  const hookComplete = wordSolvedCount >= WORD_HOOK_ITEMS.length;
  const verifiedCount = Number(verified.substitution) + Number(verified.insertion) + Number(verified.deletion);
  const currentSeq = copies[activeMode];
  const currentAnalysis =
    activeMode === 'substitution'
      ? subAnalysis
      : activeMode === 'insertion'
      ? insAnalysis
      : delAnalysis;

  const handleSwapBase = (newBase: DnaBase) => {
    const arr = ORIGINAL_SEQ.split('');
    if (arr[selectedIdx] === newBase) {
      playTapSfx();
      return;
    }
    arr[selectedIdx] = newBase;
    const next = arr.join('');
    setCopies((prev) => ({ ...prev, substitution: next }));
    setTableSaved(false);
    playSuccessSfx();
    onCheer(`Swapped base #${selectedIdx + 1} to ${newBase}!`);
  };

  const handleInsertBase = (newBase: DnaBase) => {
    const next = ORIGINAL_SEQ.slice(0, insertGap) + newBase + ORIGINAL_SEQ.slice(insertGap);
    setCopies((prev) => ({ ...prev, insertion: next }));
    setTableSaved(false);
    playSuccessSfx();
    onCheer(`Inserted ${newBase} — watch the reading frame shift!`);
  };

  const handleDeleteAt = (idx: number) => {
    const next = ORIGINAL_SEQ.slice(0, idx) + ORIGINAL_SEQ.slice(idx + 1);
    setCopies((prev) => ({ ...prev, deletion: next }));
    setTableSaved(false);
    playSuccessSfx();
    onCheer(`Deleted base #${idx + 1} (${ORIGINAL_SEQ[idx]}) — frameshift!`);
  };

  const handleSaveTable = () => {
    playSuccessSfx();
    setTableSaved(true);
    onAddLabEntry({
      sessionId: 5,
      sessionTitle: session.title,
      title: 'Mutation Makers Comparison Table',
      originalDna: ORIGINAL_SEQ,
      mutatedDna: `Sub: ${copies.substitution} | Ins: ${copies.insertion} | Del: ${copies.deletion}`,
      traitOrEffect: 'Substitution keeps 6 bases; Insertion (7) & Deletion (5) cause frameshifts.',
      notes: 'Built and compared all 3 point mutation copies on A T C G G A.',
    });
    onCheer('Comparison table saved to Lab Log!');
  };

  const handleIdentifyChoice = (c: IdentifyCase, choice: CopyMode) => {
    if (idSolved[c.id]) return;
    if (choice === c.answer) {
      playSuccessSfx();
      setIdSolved((prev) => ({ ...prev, [c.id]: true }));
      setIdFeedback((prev) => ({ ...prev, [c.id]: { ok: true, text: c.explanation } }));
      onCheer('Correct mutation type!');
    } else {
      playErrorSfx();
      setIdFeedback((prev) => ({ ...prev, [c.id]: { ok: false, text: `Hint: ${c.hint}` } }));
    }
  };

  const handleSaveScientistNote = () => {
    if (!scientistNote.trim()) return;
    playSuccessSfx();
    setNoteSaved(true);
    onAddLabEntry({
      sessionId: 5,
      sessionTitle: session.title,
      title: 'I am a Scientist — Sickle Cell Reflection',
      originalDna: 'GAG',
      mutatedDna: 'GTG',
      traitOrEffect: `${SCIENTIST_STARTERS[starterIdx]} ${scientistNote.trim()}`,
    });
    onCheer('Reflection saved!');
  };

  const allIdentified = Object.keys(idSolved).length >= IDENTIFY_CASES.length;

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

      {/* STAGE 1: PDF ACTIVITY 2 ("SPOT THE CHANGE!") + 4 CONCEPT CARDS */}
      {step === 1 && (
        <div className="space-y-4">
          <div className="wb-card p-4 sm:p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#D91C79]">
                  Warm-Up Hook · Activity 2: Spot the Change!
                </p>
                <h2 className="text-lg sm:text-xl font-extrabold text-[#241C47]">
                  Word mutations work just like DNA mutations
                </h2>
              </div>
              <span className="font-mono font-extrabold text-xs text-[#241C47] shrink-0">
                {wordSolvedCount}/3
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {WORD_HOOK_ITEMS.map((item) => {
                const done = !!wordSolved[item.id];
                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl border-2 border-[#241C47] p-3.5 space-y-2.5 ${
                      done ? 'bg-[#DCFCE7]' : 'bg-[#FAF9FF]'
                    }`}
                  >
                    <div className="flex items-center justify-center gap-2 font-mono font-extrabold text-base text-[#241C47] bg-white border-2 border-[#241C47] rounded-xl py-2">
                      <span>{item.before}</span>
                      <ArrowRight className="w-4 h-4 text-[#D91C79]" />
                      <span className="text-[#D91C79]">{item.after}</span>
                    </div>
                    <p className="text-[11px] font-bold text-[#58507A] text-center">{item.changeLabel}</p>
                    <div className="grid grid-cols-3 gap-1">
                      {(['substitution', 'insertion', 'deletion'] as const).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          disabled={done}
                          onClick={() => {
                            if (opt === item.answer) {
                              playSuccessSfx();
                              setWordSolved((p) => ({ ...p, [item.id]: true }));
                              setWordFeedback((p) => ({ ...p, [item.id]: item.explain }));
                              onCheer(`Spot on: ${opt}!`);
                            } else {
                              playErrorSfx();
                              setWordFeedback((p) => ({
                                ...p,
                                [item.id]: `Check the letter count: was a letter swapped, added, or removed?`,
                              }));
                            }
                          }}
                          className={`min-h-[38px] px-1 rounded-xl border-2 border-[#241C47] text-[10px] sm:text-[11px] font-extrabold capitalize ${
                            done && opt === item.answer
                              ? 'bg-[#22C58B] text-[#241C47]'
                              : 'bg-white hover:bg-[#FFD23F]'
                          }`}
                        >
                          {opt.slice(0, 3)}.
                        </button>
                      ))}
                    </div>
                    {wordFeedback[item.id] && (
                      <p className={`text-[11px] font-bold ${done ? 'text-[#14532D]' : 'text-[#D4235F]'}`}>
                        {wordFeedback[item.id]}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* PDF Activity 3 Step 1: Tap the 4 concept cards */}
            <div className="space-y-2 pt-2 border-t-2 border-dashed border-[#D4CDF0]">
              <p className="text-xs font-extrabold text-[#241C47]">
                Tap each concept card to review before opening the DNA Workbench:
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {CONCEPT_CARDS.map((card) => {
                  const open = !!seenConcepts[card.id];
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => {
                        playTapSfx();
                        setSeenConcepts((p) => ({ ...p, [card.id]: true }));
                      }}
                      className="min-h-[68px] p-2.5 rounded-2xl border-2 border-[#241C47] text-left transition-transform active:scale-[0.98]"
                      style={{ backgroundColor: open ? card.color : '#FFFFFF' }}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-extrabold text-xs text-[#241C47]">{card.title}</span>
                        {open && <CheckCircle2 className="w-3.5 h-3.5 text-[#0F8F55] shrink-0" />}
                      </div>
                      <p className="text-[10.5px] font-semibold text-[#58507A] mt-1 leading-snug">
                        {open ? card.summary : 'Tap to reveal definition'}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              disabled={!hookComplete && !teacherUnlocked}
              onClick={() => goToStep(2)}
              className="wb-btn w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#D91C79] text-white font-extrabold text-base flex items-center justify-center gap-2"
            >
              {hookComplete || teacherUnlocked
                ? 'Launch Mutation Makers Workbench (A T C G G A)'
                : `Solve all 3 word changes (${wordSolvedCount}/3) to continue`}
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* STAGE 2: MUTATION MAKERS WORKBENCH */}
      {step === 2 && (
        <div className="space-y-4">
          <div className="wb-card p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#D91C79]">
                  Explore · Activity 3: Mutation Makers Workbench
                </p>
                <h2 className="text-lg sm:text-xl font-extrabold text-[#241C47]">
                  Build all 3 point mutations on A T C G G A
                </h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  speakText(
                    'Start with the original sequence A T C G G A. Build a Substitution copy, an Insertion copy, and a Deletion copy, then compare their base counts.',
                    true,
                  )
                }
                aria-label="Read instructions aloud"
                className="min-w-[44px] min-h-[44px] rounded-xl border-2 border-[#241C47] bg-[#FAF9FF] hover:bg-[#FFD23F] flex items-center justify-center shrink-0"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>

            {/* Mode tabs for Copy 1, 2, 3 */}
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'substitution', label: '1. Substitution', short: 'Swap 1' },
                  { id: 'insertion', label: '2. Insertion', short: 'Add +1' },
                  { id: 'deletion', label: '3. Deletion', short: 'Drop -1' },
                ] as const
              ).map((tab) => {
                const isActive = activeMode === tab.id;
                const isDone = verified[tab.id];
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      playTapSfx();
                      setActiveMode(tab.id);
                    }}
                    className={`min-h-[52px] px-2 py-2 rounded-2xl border-2 border-[#241C47] text-left transition-all ${
                      isActive
                        ? 'bg-[#FFD23F] shadow-[0_3px_0_#241C47]'
                        : isDone
                        ? 'bg-[#DCFCE7]'
                        : 'bg-[#FAF9FF] hover:bg-[#EEF6FF]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs sm:text-sm font-extrabold text-[#241C47] truncate">
                        {tab.label}
                      </span>
                      {isDone && <CheckCircle2 className="w-4 h-4 text-[#0F8F55] shrink-0" />}
                    </div>
                    <span className="text-[11px] font-bold text-[#58507A]">{tab.short}</span>
                  </button>
                );
              })}
            </div>

            {/* Original vs Working Sequence */}
            <div className="bg-[#F6F5FF] border-2 border-[#241C47] rounded-2xl p-3.5 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-[#58507A]">
                <span>ORIGINAL DNA (6 bases)</span>
                <span className="font-mono text-[#241C47]">{groupTriplets(ORIGINAL_SEQ)}</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {ORIGINAL_SEQ.split('').map((ch, idx) => {
                  const info = DNA_BASE_INFO[ch as DnaBase];
                  return (
                    <div
                      key={idx}
                      className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl border-2 border-[#241C47] font-mono font-extrabold text-base flex items-center justify-center"
                      style={{ backgroundColor: info.color, color: info.textColor }}
                    >
                      {ch}
                    </div>
                  );
                })}
              </div>

              <div className="border-t-2 border-dashed border-[#D4CDF0] pt-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                  <span className="text-[#241C47] uppercase">
                    {activeMode === 'substitution' && 'Tap a tile, then pick a replacement base'}
                    {activeMode === 'insertion' && 'Tap a + slot, then pick a base to insert'}
                    {activeMode === 'deletion' && 'Tap any base tile to delete it'}
                  </span>
                  <span className="font-mono tabular-nums text-[#241C47]">
                    {currentSeq.length} bases · {groupTriplets(currentSeq)}
                  </span>
                </div>

                {activeMode === 'substitution' && (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {currentSeq.split('').map((ch, idx) => {
                        const info = DNA_BASE_INFO[ch as DnaBase];
                        const changed = ch !== ORIGINAL_SEQ[idx];
                        const selected = idx === selectedIdx;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              playTapSfx();
                              setSelectedIdx(idx);
                            }}
                            aria-label={`Select base ${idx + 1} (${ch})`}
                            className={`w-11 h-11 rounded-xl border-2 font-mono font-extrabold text-base flex items-center justify-center transition-transform ${
                              selected
                                ? 'border-[#241C47] ring-3 ring-[#D91C79] -translate-y-0.5'
                                : 'border-[#241C47]'
                            }`}
                            style={{ backgroundColor: info.color, color: info.textColor }}
                          >
                            {ch}
                            {changed && <span className="sr-only"> changed</span>}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-[#58507A]">
                        Swap position #{selectedIdx + 1} ({ORIGINAL_SEQ[selectedIdx]}) to:
                      </span>
                      {BASES.map((b) => (
                        <button
                          key={b}
                          type="button"
                          onClick={() => handleSwapBase(b)}
                          disabled={ORIGINAL_SEQ[selectedIdx] === b}
                          className="wb-btn min-w-[44px] min-h-[44px] rounded-xl font-mono font-extrabold text-sm disabled:opacity-40"
                          style={{
                            backgroundColor: DNA_BASE_INFO[b].color,
                            color: DNA_BASE_INFO[b].textColor,
                          }}
                        >
                          {b}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {activeMode === 'insertion' && (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-1">
                      {ORIGINAL_SEQ.split('').map((ch, idx) => {
                        const info = DNA_BASE_INFO[ch as DnaBase];
                        return (
                          <React.Fragment key={idx}>
                            <button
                              type="button"
                              onClick={() => {
                                playTapSfx();
                                setInsertGap(idx);
                              }}
                              aria-label={`Insert before base ${idx + 1}`}
                              className={`min-w-[30px] h-11 rounded-lg border-2 border-dashed flex items-center justify-center text-xs font-extrabold ${
                                insertGap === idx
                                  ? 'bg-[#FFD23F] border-[#241C47] text-[#241C47]'
                                  : 'bg-white border-[#7C5CFF] text-[#7C5CFF]'
                              }`}
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                            <div
                              className="w-10 h-11 rounded-xl border-2 border-[#241C47] font-mono font-extrabold text-base flex items-center justify-center"
                              style={{ backgroundColor: info.color, color: info.textColor }}
                            >
                              {ch}
                            </div>
                          </React.Fragment>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => {
                          playTapSfx();
                          setInsertGap(ORIGINAL_SEQ.length);
                        }}
                        aria-label="Insert at end"
                        className={`min-w-[30px] h-11 rounded-lg border-2 border-dashed flex items-center justify-center text-xs font-extrabold ${
                          insertGap === ORIGINAL_SEQ.length
                            ? 'bg-[#FFD23F] border-[#241C47] text-[#241C47]'
                            : 'bg-white border-[#7C5CFF] text-[#7C5CFF]'
                        }`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-[#58507A]">
                        Insert at slot #{insertGap + 1}:
                      </span>
                      {BASES.map((b) => (
                        <button
                          key={b}
                          type="button"
                          onClick={() => handleInsertBase(b)}
                          className="wb-btn min-w-[44px] min-h-[44px] rounded-xl font-mono font-extrabold text-sm"
                          style={{
                            backgroundColor: DNA_BASE_INFO[b].color,
                            color: DNA_BASE_INFO[b].textColor,
                          }}
                        >
                          +{b}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {activeMode === 'deletion' && (
                  <div className="flex flex-wrap items-center gap-2">
                    {ORIGINAL_SEQ.split('').map((ch, idx) => {
                      const info = DNA_BASE_INFO[ch as DnaBase];
                      const isRemoved =
                        delAnalysis.kind === 'deletion' && delAnalysis.changedIndex === idx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleDeleteAt(idx)}
                          aria-label={`Delete base ${idx + 1} (${ch})`}
                          className={`min-w-[46px] min-h-[48px] px-2 rounded-xl border-2 border-[#241C47] font-mono font-extrabold text-base flex flex-col items-center justify-center transition-all ${
                            isRemoved ? 'opacity-35 line-through' : 'hover:-translate-y-0.5'
                          }`}
                          style={{ backgroundColor: info.color, color: info.textColor }}
                        >
                          <span>{ch}</span>
                          <Trash2 className="w-3 h-3" />
                        </button>
                      );
                    })}
                  </div>
                )}

                <div
                  className={`rounded-xl border-2 p-3 text-sm font-semibold flex flex-wrap items-center justify-between gap-2 ${
                    verified[activeMode]
                      ? 'bg-[#DCFCE7] border-[#0F8F55] text-[#14532D]'
                      : 'bg-white border-[#D4CDF0] text-[#58507A]'
                  }`}
                >
                  <span>{currentAnalysis.description}</span>
                  {currentSeq !== ORIGINAL_SEQ && (
                    <button
                      type="button"
                      onClick={() => {
                        playTapSfx();
                        setCopies((prev) => ({ ...prev, [activeMode]: ORIGINAL_SEQ }));
                      }}
                      className="text-xs font-extrabold underline flex items-center gap-1 text-[#241C47]"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Reset copy
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Live Comparison Table from PDF */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-[#241C47]">
                  Live Comparison Table ({verifiedCount}/3 copies built)
                </h3>
                <button
                  type="button"
                  disabled={verifiedCount === 0}
                  onClick={handleSaveTable}
                  className="wb-btn min-h-[40px] px-3 py-1.5 rounded-xl bg-[#EEF6FF] text-[#241C47] font-bold text-xs flex items-center gap-1.5"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  {tableSaved ? 'Saved to Lab Log' : 'Save to Lab Log'}
                </button>
              </div>
              <div className="overflow-x-auto border-2 border-[#241C47] rounded-2xl">
                <table className="w-full text-left text-xs sm:text-sm border-collapse">
                  <thead className="bg-[#EEF6FF] text-[#241C47]">
                    <tr>
                      <th className="p-2.5 border-b-2 border-[#241C47] font-extrabold">Mutation</th>
                      <th className="p-2.5 border-b-2 border-[#241C47] font-extrabold">Sequence</th>
                      <th className="p-2.5 border-b-2 border-[#241C47] font-extrabold">Count</th>
                      <th className="p-2.5 border-b-2 border-[#241C47] font-extrabold">Frame</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-[#EDE9FE]">
                    <tr>
                      <td className="p-2.5 font-bold text-[#241C47]">Original</td>
                      <td className="p-2.5 font-mono font-bold">{groupTriplets(ORIGINAL_SEQ)}</td>
                      <td className="p-2.5 font-mono tabular-nums">6</td>
                      <td className="p-2.5 text-[#58507A]">Normal</td>
                    </tr>
                    {(
                      [
                        { key: 'substitution', name: 'Substitution', an: subAnalysis },
                        { key: 'insertion', name: 'Insertion', an: insAnalysis },
                        { key: 'deletion', name: 'Deletion', an: delAnalysis },
                      ] as const
                    ).map((row) => (
                      <tr key={row.key} className={verified[row.key] ? 'bg-[#F0FDF4]' : ''}>
                        <td className="p-2.5 font-bold text-[#241C47]">{row.name}</td>
                        <td className="p-2.5 font-mono font-bold">
                          {verified[row.key] ? groupTriplets(copies[row.key]) : 'Build above'}
                        </td>
                        <td className="p-2.5 font-mono tabular-nums font-bold">
                          {verified[row.key] ? row.an.mutatedLength : '—'}
                        </td>
                        <td className="p-2.5 font-semibold">
                          {verified[row.key]
                            ? row.an.frameshift
                              ? 'Frameshift!'
                              : 'Same frame'
                            : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <button
              type="button"
              disabled={!teacherUnlocked && verifiedCount < 3}
              onClick={() => {
                if (narrationOn) {
                  speakText('Great modeling! Now classify each point mutation and reflect like a scientist.');
                }
                goToStep(3);
              }}
              className="wb-btn w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#D91C79] text-white font-extrabold text-base flex items-center justify-center gap-2"
            >
              {verifiedCount >= 3 || teacherUnlocked
                ? 'Next: Identify & I am a Scientist'
                : `Build all 3 copies first (${verifiedCount}/3)`}
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* STAGE 3: WHICH MUTATION IS IT? + PDF ACTIVITY 4 ("I AM A SCIENTIST" SICKLE CELL REFLECTION) */}
      {step === 3 && (
        <div className="space-y-4">
          <div className="wb-card p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#2FA8FF]">
                  Elaborate · Which Mutation Is It?
                </p>
                <h2 className="text-lg sm:text-xl font-extrabold text-[#241C47]">
                  Compare each DNA pair and classify the edit
                </h2>
              </div>
              <span className="font-mono font-extrabold text-sm tabular-nums text-[#241C47]">
                {Object.keys(idSolved).length} / {IDENTIFY_CASES.length} solved
              </span>
            </div>

            <div className="space-y-3">
              {IDENTIFY_CASES.map((c, idx) => {
                const done = !!idSolved[c.id];
                const fb = idFeedback[c.id];
                return (
                  <div
                    key={c.id}
                    className={`border-2 border-[#241C47] rounded-2xl p-3.5 space-y-2.5 ${
                      done ? 'bg-[#F0FDF4]' : 'bg-[#FAF9FF]'
                    }`}
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-sm">
                      <div className="bg-white border-2 border-[#D4CDF0] rounded-xl px-3 py-2">
                        <span className="text-[11px] font-sans font-bold text-[#58507A] block">
                          #{idx + 1} Original ({c.original.replace(/\s/g, '').length} bases)
                        </span>
                        <span className="font-extrabold text-[#241C47] tracking-widest">
                          {c.original}
                        </span>
                      </div>
                      <div className="bg-white border-2 border-[#241C47] rounded-xl px-3 py-2">
                        <span className="text-[11px] font-sans font-bold text-[#D91C79] block">
                          Mutated ({c.mutated.replace(/\s/g, '').length} bases)
                        </span>
                        <span className="font-extrabold text-[#241C47] tracking-widest">
                          {c.mutated}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {(['substitution', 'insertion', 'deletion'] as const).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          disabled={done}
                          onClick={() => handleIdentifyChoice(c, opt)}
                          className={`min-h-[44px] px-2 py-2 rounded-xl border-2 border-[#241C47] text-xs sm:text-sm font-extrabold capitalize ${
                            done && c.answer === opt
                              ? 'bg-[#22C58B] text-[#241C47]'
                              : 'bg-white text-[#241C47] hover:bg-[#FFD23F]'
                          }`}
                        >
                          {opt}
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
          </div>

          {/* PDF Activity 4: "I am a Scientist" Sickle Cell Reflection */}
          <div className="wb-card p-4 sm:p-5 space-y-3 bg-[#FFF4F8]">
            <div className="flex items-start gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#FFD23F] border-2 border-[#241C47] flex items-center justify-center shrink-0">
                <FlaskConical className="w-5 h-5 text-[#241C47]" />
              </div>
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#D91C79]">
                  Activity 4 · I am a Scientist (Sickle Cell Case)
                </p>
                <h3 className="text-base font-extrabold text-[#241C47]">
                  One Base Swap (<span className="font-mono">GAG → GTG</span>) Reshapes Red Blood Cells
                </h3>
                <p className="text-xs text-[#58507A] mt-0.5">
                  Changing just one letter swaps Glutamic acid to Valine in hemoglobin. Pick a starter from your lesson log and save your scientific reflection!
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SCIENTIST_STARTERS.map((st, idx) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    playTapSfx();
                    setStarterIdx(idx);
                    setNoteSaved(false);
                  }}
                  className={`min-h-[42px] px-3 py-2 rounded-xl border-2 text-left text-xs font-bold ${
                    starterIdx === idx
                      ? 'bg-[#FFD23F] border-[#241C47] text-[#241C47]'
                      : 'bg-white border-[#D4CDF0] text-[#58507A]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <textarea
              rows={2}
              value={scientistNote}
              onChange={(e) => {
                setScientistNote(e.target.value);
                setNoteSaved(false);
              }}
              placeholder="Write your scientific explanation here..."
              className="w-full rounded-2xl border-2 border-[#241C47] p-3 text-sm bg-white"
            />
            <button
              type="button"
              disabled={!scientistNote.trim()}
              onClick={handleSaveScientistNote}
              className="wb-btn w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#2FA8FF] text-white font-extrabold text-sm"
            >
              {noteSaved ? '✓ Saved Reflection to Lab Log' : 'Save "I am a Scientist" Note'}
            </button>

            <button
              type="button"
              disabled={!teacherUnlocked && !allIdentified}
              onClick={() => goToStep(4)}
              className="wb-btn w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#D91C79] text-white font-extrabold text-base flex items-center justify-center gap-2"
            >
              {allIdentified || teacherUnlocked
                ? 'Next: Session 5 Check'
                : `Solve all ${IDENTIFY_CASES.length} pairs above to continue`}
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* STAGE 4: EVALUATE QUIZ */}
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

      {/* STAGE 5: COMPLETION */}
      {step === 5 && (
        <div className="wb-card p-6 text-center space-y-4 animate-wb-pop">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#DCFCE7] border-2 border-[#241C47] flex items-center justify-center">
            <Sparkles className="w-8 h-8 text-[#0F8F55]" />
          </div>
          <h2 className="text-2xl font-extrabold text-[#241C47]">Session 5 Complete!</h2>
          <p className="text-sm sm:text-base text-[#58507A] max-w-md mx-auto">
            You modeled Substitution, Insertion, and Deletion on DNA and saw why adding or removing
            bases shifts the reading frame. Session 6 is now unlocked!
          </p>
          <button
            type="button"
            onClick={onBackToHub}
            className="wb-btn min-h-[48px] px-6 py-3 rounded-2xl bg-[#FFD23F] text-[#241C47] font-extrabold text-base"
          >
            Return to Session Hub
          </button>
        </div>
      )}
    </div>
  );
}
