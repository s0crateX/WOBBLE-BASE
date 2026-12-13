import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Timer,
  Volume2,
} from 'lucide-react';
import type { SessionComponentProps } from './types';
import {
  CHROMO_CARDS,
  MUTAGEN_SCENARIOS,
  type MutagenCause,
} from '../lib/curriculum';
import type { ChromosomalMutationType } from '../lib/genetics';
import { playErrorSfx, playSuccessSfx, playTapSfx, speakText } from '../lib/audio';
import { QuizPanel, SessionStepper } from '../components/SharedUI';

// Exact PDF p. 35 Activity 2 5-Second Pattern Memory Challenge: ★ ● ▲ ■ ★
const TARGET_PATTERN = ['★', '●', '▲', '■', '★'];
const SYMBOL_PALETTE = [
  { sym: '★', name: 'Star', color: '#FFD23F' },
  { sym: '●', name: 'Circle', color: '#2FA8FF' },
  { sym: '▲', name: 'Triangle', color: '#FF4FA3' },
  { sym: '■', name: 'Square', color: '#22C58B' },
];

const SEGMENT_COLORS: Record<string, string> = {
  A: '#FF4FA3',
  B: '#FFD23F',
  C: '#2FA8FF',
  D: '#22C58B',
  E: '#A78BFA',
  F: '#FB923C',
  X: '#F43F5E',
  Y: '#14B8A6',
};

const CHROMO_BINS: { id: ChromosomalMutationType; label: string; sub: string }[] = [
  { id: 'deletion', label: 'Deletion', sub: 'Missing segment' },
  { id: 'duplication', label: 'Duplication', sub: 'Repeated segment' },
  { id: 'inversion', label: 'Inversion', sub: 'Reversed order (←)' },
  { id: 'translocation', label: 'Translocation', sub: 'From partner chromosome' },
];

const CAUSE_BINS: { id: MutagenCause; label: string }[] = [
  { id: 'radiation', label: 'Radiation' },
  { id: 'chemical', label: 'Chemicals' },
  { id: 'infectious', label: 'Infectious Agents' },
  { id: 'copying', label: 'Copying Errors' },
];

/* High-Detail G-Banded Cytogenetic Chromosome Diagram */
const CytogeneticChromosome: React.FC<{
  label: string;
  segments: string[];
  mutationType?: ChromosomalMutationType;
  highlightForeign?: boolean;
}> = ({ label, segments, mutationType, highlightForeign }) => {
  const isInversion = mutationType === 'inversion';
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-[#58507A]">
        <span>{label}</span>
        <span className="font-mono text-[#241C47]">{segments.length} bands</span>
      </div>
      <div className="flex items-center overflow-x-auto pb-1">
        {/* Left Telomere Cap */}
        <div className="w-3.5 h-11 rounded-l-full bg-[#334155] border-2 border-r-0 border-[#241C47] shrink-0" title="Telomere cap" />
        {segments.map((seg, idx) => {
          const isForeign = highlightForeign && (seg === 'X' || seg === 'Y');
          const isFlippedBand = isInversion && (seg === 'D' || seg === 'C' || seg === 'B');
          return (
            <React.Fragment key={`${seg}-${idx}`}>
              {idx === 2 && (
                <div
                  className="w-4 h-7 mx-0.5 rounded-full bg-[#0F172A] border-2 border-[#38BDF8] shrink-0 flex items-center justify-center"
                  title="Centromere"
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-[#38BDF8]" />
                </div>
              )}
              <div
                className={`min-w-[40px] h-11 px-2 border-y-2 border-r-2 border-[#241C47] font-mono font-extrabold text-sm flex flex-col items-center justify-center shrink-0 relative ${
                  idx === 0 || idx === 2 ? 'border-l-2' : ''
                } ${isForeign ? 'ring-2 ring-[#D91C79] z-10' : ''}`}
                style={{ backgroundColor: SEGMENT_COLORS[seg] || '#E2E8F0', color: '#241C47' }}
              >
                <span className="leading-none">{seg}</span>
                <span className="text-[9px] font-black leading-none mt-0.5 opacity-80">
                  {isFlippedBand ? '←' : isForeign ? '★' : '→'}
                </span>
              </div>
            </React.Fragment>
          );
        })}
        {/* Right Telomere Cap */}
        <div className="w-3.5 h-11 rounded-r-full bg-[#334155] border-2 border-l-0 border-[#241C47] shrink-0" title="Telomere cap" />
      </div>
    </div>
  );
};

export default function Session6Chromosomal({
  session,
  teacherUnlocked,
  narrationOn,
  onAddLabEntry,
  onCheer,
  onSessionComplete,
  onBackToHub,
}: SessionComponentProps) {
  // Stage 1: 5-Second Pattern Memory Hook | Stage 2: G-Banded Card Sort + Observation Note | Stage 3: Mutagen Detective | Stage 4: Quiz | Stage 5: Done
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [maxReached, setMaxReached] = useState(1);

  // Stage 1 Hook: 5-Second Pattern Memory Challenge (PDF Activity 2)
  const [memPhase, setMemPhase] = useState<'ready' | 'memorize' | 'recall' | 'result'>('ready');
  const [countdown, setCountdown] = useState(5);
  const [userPattern, setUserPattern] = useState<string[]>([]);

  // Stage 2: Chromosomal card sort + PDF Step 4 Observation Note
  const [cardIdx, setCardIdx] = useState(0);
  const [sortedCards, setSortedCards] = useState<Record<string, boolean>>({});
  const [cardFeedback, setCardFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [observationNote, setObservationNote] = useState('');
  const [chromoLogged, setChromoLogged] = useState(false);

  // Stage 3: Mutagen detective
  const [mutSolved, setMutSolved] = useState<Record<string, boolean>>({});
  const [mutFeedback, setMutFeedback] = useState<Record<string, { ok: boolean; text: string }>>({});

  useEffect(() => {
    if (memPhase !== 'memorize') return;
    if (countdown <= 0) {
      setMemPhase('recall');
      return;
    }
    const t = window.setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [memPhase, countdown]);

  const startMemoryTest = () => {
    playTapSfx();
    setUserPattern([]);
    setCountdown(5);
    setMemPhase('memorize');
  };

  const tapMemorySymbol = (sym: string) => {
    if (memPhase !== 'recall' || userPattern.length >= TARGET_PATTERN.length) return;
    playTapSfx();
    const next = [...userPattern, sym];
    setUserPattern(next);
    if (next.length === TARGET_PATTERN.length) {
      setMemPhase('result');
      const exact = next.every((s, i) => s === TARGET_PATTERN[i]);
      if (exact) {
        playSuccessSfx();
        onCheer('Flawless copy — 0 errors!');
      } else {
        onCheer('Aha! Copying errors happen fast!');
      }
    }
  };

  const activeCard = CHROMO_CARDS[cardIdx];
  const sortedCount = Object.keys(sortedCards).length;
  const allCardsSorted = sortedCount >= CHROMO_CARDS.length;

  const mutSolvedCount = Object.keys(mutSolved).length;
  const allMutSolved = mutSolvedCount >= MUTAGEN_SCENARIOS.length;

  const handleSortCard = (choice: ChromosomalMutationType) => {
    if (sortedCards[activeCard.id]) return;
    if (choice === activeCard.type) {
      playSuccessSfx();
      setSortedCards((prev) => ({ ...prev, [activeCard.id]: true }));
      setCardFeedback({ ok: true, text: activeCard.explanation });
      onCheer(`Sorted into ${choice}!`);
      if (narrationOn) speakText(activeCard.explanation);
    } else {
      playErrorSfx();
      setCardFeedback({ ok: false, text: `Clue: ${activeCard.clue}` });
      onCheer('Look closely at the G-band arrows and colors!');
    }
  };

  const handleSaveChromoLog = () => {
    playSuccessSfx();
    setChromoLogged(true);
    onAddLabEntry({
      sessionId: 6,
      sessionTitle: session.title,
      title: 'Chromosomal Mutation Card Sort & Observation',
      originalDna: 'A-B-C-D-E-F',
      mutatedDna: 'Del: ABDEF | Dup: ABCBCDEF | Inv: ADCBEF | Trans: ABCXYF',
      traitOrEffect: observationNote.trim() || 'Classified Deletion, Duplication, Inversion, and Translocation accurately.',
    });
    onCheer('Saved to Lab Log!');
  };

  const handleCausePick = (scenarioId: string, correctCause: MutagenCause, pick: MutagenCause, explanation: string) => {
    if (mutSolved[scenarioId]) return;
    if (pick === correctCause) {
      playSuccessSfx();
      setMutSolved((prev) => ({ ...prev, [scenarioId]: true }));
      setMutFeedback((prev) => ({ ...prev, [scenarioId]: { ok: true, text: explanation } }));
      onCheer('Case solved!');
    } else {
      playErrorSfx();
      setMutFeedback((prev) => ({
        ...prev,
        [scenarioId]: {
          ok: false,
          text: 'Not quite — think about whether this is energy waves, a chemical, a germ/virus, or a cell copying typo.',
        },
      }));
    }
  };

  const goToStep = (next: 1 | 2 | 3 | 4) => {
    playTapSfx();
    setStep(next);
    setMaxReached((m) => Math.max(m, next));
  };

  const matchCount = userPattern.filter((s, i) => s === TARGET_PATTERN[i]).length;

  return (
    <div className="space-y-4">
      <SessionStepper
        labels={session.stepLabels}
        currentStep={step}
        maxReachedStep={maxReached}
        teacherUnlocked={teacherUnlocked}
        onSelectStep={goToStep}
      />

      {/* STAGE 1: PDF ACTIVITY 2 — 5-SECOND PATTERN MEMORY CHALLENGE (★ ● ▲ ■ ★) */}
      {step === 1 && (
        <div className="wb-card p-4 sm:p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#2FA8FF]">
                Warm-Up Hook · Activity 2: 5-Second Pattern Memory
              </p>
              <h2 className="text-lg sm:text-xl font-extrabold text-[#241C47]">
                Can you copy a 5-band chromosome pattern without a mistake?
              </h2>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#EEF6FF] border-2 border-[#241C47] flex items-center justify-center shrink-0">
              <Timer className="w-5 h-5 text-[#0369A1]" />
            </div>
          </div>

          {memPhase === 'ready' && (
            <div className="rounded-2xl bg-[#EEF6FF] border-2 border-[#241C47] p-5 text-center space-y-3">
              <p className="text-sm font-bold text-[#241C47] max-w-md mx-auto">
                You will get exactly <strong>5 seconds</strong> to memorize a 5-symbol chromosome pattern. Then it vanishes and you must rebuild it from memory!
              </p>
              <button
                type="button"
                onClick={startMemoryTest}
                className="wb-btn min-h-[48px] px-6 py-3 rounded-2xl bg-[#2FA8FF] text-white font-extrabold text-base inline-flex items-center gap-2"
              >
                <Eye className="w-5 h-5" />
                Start 5-Second Study!
              </button>
            </div>
          )}

          {memPhase === 'memorize' && (
            <div className="rounded-2xl bg-[#0F172A] border-2 border-[#241C47] p-5 text-center space-y-4 animate-wb-pop">
              <div className="flex items-center justify-between text-xs font-mono font-extrabold text-[#38BDF8]">
                <span>MEMORIZE THIS PATTERN!</span>
                <span>{countdown}s left</span>
              </div>
              <div className="h-2.5 w-full bg-[#1E293B] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#FFD23F] transition-all duration-700"
                  style={{ width: `${(countdown / 5) * 100}%` }}
                />
              </div>
              <div className="flex items-center justify-center gap-2 sm:gap-3">
                {TARGET_PATTERN.map((sym, idx) => {
                  const meta = SYMBOL_PALETTE.find((p) => p.sym === sym)!;
                  return (
                    <div
                      key={idx}
                      className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border-2 border-white font-extrabold text-2xl flex items-center justify-center text-[#0F172A]"
                      style={{ backgroundColor: meta.color }}
                    >
                      {sym}
                    </div>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setMemPhase('recall')}
                className="text-xs font-bold text-[#94A3B8] underline"
              >
                I memorized it — hide early!
              </button>
            </div>
          )}

          {memPhase === 'recall' && (
            <div className="rounded-2xl bg-[#FAF9FF] border-2 border-[#241C47] p-4 space-y-4">
              <p className="text-sm font-extrabold text-[#241C47] text-center">
                Tap the 5 symbols in the exact order you saw ({userPattern.length}/5):
              </p>
              <div className="flex items-center justify-center gap-2">
                {TARGET_PATTERN.map((_, idx) => {
                  const picked = userPattern[idx];
                  const meta = SYMBOL_PALETTE.find((p) => p.sym === picked);
                  return (
                    <div
                      key={idx}
                      className="w-12 h-12 rounded-2xl border-2 border-[#241C47] font-extrabold text-xl flex items-center justify-center"
                      style={{ backgroundColor: meta ? meta.color : '#FFFFFF' }}
                    >
                      {picked ?? idx + 1}
                    </div>
                  );
                })}
              </div>
              <div className="grid grid-cols-4 gap-2 max-w-sm mx-auto">
                {SYMBOL_PALETTE.map((item) => (
                  <button
                    key={item.sym}
                    type="button"
                    onClick={() => tapMemorySymbol(item.sym)}
                    className="wb-btn min-h-[54px] rounded-2xl text-2xl font-extrabold text-[#241C47] flex flex-col items-center justify-center"
                    style={{ backgroundColor: item.color }}
                    aria-label={item.name}
                  >
                    <span>{item.sym}</span>
                    <span className="text-[10px] font-sans font-bold">{item.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {memPhase === 'result' && (
            <div className="rounded-2xl bg-[#F0FDF4] border-2 border-[#0F8F55] p-4 space-y-3 animate-wb-pop">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-sm text-[#14532D]">
                  Result: {matchCount}/5 bands matched!
                </span>
                <button
                  type="button"
                  onClick={startMemoryTest}
                  className="text-xs font-extrabold underline flex items-center gap-1 text-[#241C47]"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Try Again
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-bold">
                <div className="bg-white rounded-xl border border-[#241C47] p-2.5">
                  <span className="text-[#58507A] block mb-1">Original Pattern:</span>
                  <span className="text-lg tracking-widest">{TARGET_PATTERN.join(' ')}</span>
                </div>
                <div className="bg-white rounded-xl border border-[#241C47] p-2.5">
                  <span className="text-[#D91C79] block mb-1">Your Copy:</span>
                  <span className="text-lg tracking-widest">{userPattern.join(' ')}</span>
                </div>
              </div>
              <p className="text-xs font-semibold text-[#241C47]">
                Notice how easily segments can get <strong>missing, duplicated, reversed, or swapped</strong> when cells copy giant chromosomes! Let&apos;s inspect real chromosomal mutations next.
              </p>
            </div>
          )}

          <button
            type="button"
            disabled={memPhase !== 'result' && !teacherUnlocked}
            onClick={() => goToStep(2)}
            className="wb-btn w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#D91C79] text-white font-extrabold text-base flex items-center justify-center gap-2"
          >
            {memPhase === 'result' || teacherUnlocked
              ? 'Next: G-Banded Chromosome Card Sort'
              : 'Finish the 5-Second Memory Test to continue'}
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* STAGE 2: HIGH-DETAIL G-BANDED CHROMOSOMAL CARD SORT + OBSERVATION PROMPT */}
      {step === 2 && (
        <div className="wb-card p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#2FA8FF]">
                Explore · Activity 3: Chromosomal Mutation Card Sort
              </p>
              <h2 className="text-lg sm:text-xl font-extrabold text-[#241C47]">
                Compare G-Banded Cytogenetic Chromosomes
              </h2>
            </div>
            <span className="font-mono font-extrabold text-sm tabular-nums text-[#241C47]">
              {sortedCount} / {CHROMO_CARDS.length} sorted
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {CHROMO_CARDS.map((card, i) => {
              const done = !!sortedCards[card.id];
              const active = i === cardIdx;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => {
                    playTapSfx();
                    setCardIdx(i);
                    setCardFeedback(
                      done ? { ok: true, text: card.explanation } : null,
                    );
                  }}
                  className={`min-h-[44px] rounded-xl border-2 border-[#241C47] font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1 ${
                    active
                      ? 'bg-[#FFD23F] shadow-[0_2px_0_#241C47]'
                      : done
                      ? 'bg-[#DCFCE7]'
                      : 'bg-[#FAF9FF]'
                  }`}
                >
                  <span>Card {i + 1}</span>
                  {done && <CheckCircle2 className="w-3.5 h-3.5 text-[#0F8F55]" />}
                </button>
              );
            })}
          </div>

          {/* High-Detail Cytogenetic Specimen Stage */}
          <div className="bg-[#F6F5FF] border-2 border-[#241C47] rounded-2xl p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#241C47]">
                Specimen Card #{cardIdx + 1} · Notice telomere caps, centromere &amp; band arrows
              </span>
              <button
                type="button"
                onClick={() =>
                  speakText(
                    `Compare the normal chromosome A B C D E F with the mutated chromosome ${activeCard.mutated.join(' ')}. ${activeCard.clue}`,
                    true,
                  )
                }
                aria-label="Read specimen clue aloud"
                className="min-w-[40px] min-h-[40px] rounded-xl border-2 border-[#241C47] bg-white hover:bg-[#FFD23F] flex items-center justify-center shrink-0"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>

            <CytogeneticChromosome label="Normal Chromosome #1" segments={activeCard.normal} />
            {activeCard.type === 'translocation' && (
              <CytogeneticChromosome label="Partner Chromosome #2 (Donor)" segments={['W', 'X', 'Y', 'Z']} highlightForeign />
            )}
            <CytogeneticChromosome
              label="Mutated Chromosome #1"
              segments={activeCard.mutated}
              mutationType={activeCard.type}
              highlightForeign
            />

            <div className="grid grid-cols-2 gap-2 pt-1">
              {CHROMO_BINS.map((bin) => {
                const solvedThis = sortedCards[activeCard.id] && activeCard.type === bin.id;
                return (
                  <button
                    key={bin.id}
                    type="button"
                    disabled={!!sortedCards[activeCard.id]}
                    onClick={() => handleSortCard(bin.id)}
                    className={`min-h-[56px] px-3 py-2 rounded-2xl border-2 border-[#241C47] text-left transition-all ${
                      solvedThis
                        ? 'bg-[#22C58B] text-[#241C47]'
                        : 'bg-white hover:bg-[#FFD23F] text-[#241C47]'
                    }`}
                  >
                    <span className="block font-extrabold text-sm">{bin.label}</span>
                    <span className="block text-[11px] font-semibold text-[#58507A]">
                      {bin.sub}
                    </span>
                  </button>
                );
              })}
            </div>

            {cardFeedback && (
              <div
                className={`rounded-xl border-2 p-3 text-sm font-bold flex flex-wrap items-center justify-between gap-2 ${
                  cardFeedback.ok
                    ? 'bg-[#DCFCE7] border-[#0F8F55] text-[#14532D]'
                    : 'bg-[#FFE4EC] border-[#D4235F] text-[#881337]'
                }`}
              >
                <span>{cardFeedback.text}</span>
                {cardFeedback.ok && cardIdx < CHROMO_CARDS.length - 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      playTapSfx();
                      const nextI = cardIdx + 1;
                      setCardIdx(nextI);
                      setCardFeedback(
                        sortedCards[CHROMO_CARDS[nextI].id]
                          ? { ok: true, text: CHROMO_CARDS[nextI].explanation }
                          : null,
                      );
                    }}
                    className="px-3 py-1.5 rounded-xl bg-white border-2 border-[#241C47] text-xs font-extrabold text-[#241C47]"
                  >
                    Next Card →
                  </button>
                )}
              </div>
            )}
          </div>

          {/* PDF Step 4 Observation Note */}
          {allCardsSorted && (
            <div className="rounded-2xl bg-[#EEF6FF] border-2 border-[#241C47] p-3.5 space-y-2">
              <label className="block text-xs font-extrabold text-[#241C47]">
                Observation Note (PDF Step 4): How can you quickly tell Inversion apart from Translocation?
              </label>
              <input
                type="text"
                value={observationNote}
                onChange={(e) => {
                  setObservationNote(e.target.value);
                  setChromoLogged(false);
                }}
                placeholder="Example: Inversion flips the same chromosome's bands backwards, while Translocation adds bands from another chromosome..."
                className="w-full rounded-xl border-2 border-[#241C47] px-3 py-2 text-xs sm:text-sm bg-white"
              />
              <button
                type="button"
                onClick={handleSaveChromoLog}
                className="wb-btn w-full min-h-[42px] px-4 py-2 rounded-xl bg-white text-[#241C47] font-bold text-xs sm:text-sm flex items-center justify-center gap-2"
              >
                <BookOpen className="w-4 h-4" />
                {chromoLogged ? '✓ Saved Observation to Lab Log' : 'Save Observation & Chart to Lab Log'}
              </button>
            </div>
          )}

          <button
            type="button"
            disabled={!teacherUnlocked && !allCardsSorted}
            onClick={() => goToStep(3)}
            className="wb-btn w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#D91C79] text-white font-extrabold text-base flex items-center justify-center gap-2"
          >
            {allCardsSorted || teacherUnlocked
              ? 'Next: Classify the Cause (Mutagen Detective)'
              : `Sort all ${CHROMO_CARDS.length} chromosome cards (${sortedCount}/${CHROMO_CARDS.length})`}
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* STAGE 3: ACTIVITY 4 — CLASSIFY THE CAUSE (MUTAGEN DETECTIVE) */}
      {step === 3 && (
        <div className="wb-card p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#D91C79]">
                Elaborate · Activity 4: Classify the Cause!
              </p>
              <h2 className="text-lg sm:text-xl font-extrabold text-[#241C47]">
                Match each real-world scenario to its mutation cause
              </h2>
            </div>
            <span className="font-mono font-extrabold text-sm tabular-nums text-[#241C47]">
              {mutSolvedCount} / {MUTAGEN_SCENARIOS.length} solved
            </span>
          </div>

          <div className="space-y-3">
            {MUTAGEN_SCENARIOS.map((item, idx) => {
              const solved = !!mutSolved[item.id];
              const fb = mutFeedback[item.id];
              return (
                <div
                  key={item.id}
                  className={`border-2 border-[#241C47] rounded-2xl p-3.5 space-y-2.5 ${
                    solved ? 'bg-[#F0FDF4]' : 'bg-[#FAF9FF]'
                  }`}
                >
                  <p className="text-sm sm:text-[15px] font-bold text-[#241C47]">
                    {idx + 1}. {item.scenario}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {CAUSE_BINS.map((bin) => (
                      <button
                        key={bin.id}
                        type="button"
                        disabled={solved}
                        onClick={() =>
                          handleCausePick(item.id, item.cause, bin.id, item.explanation)
                        }
                        className={`min-h-[44px] px-2.5 py-2 rounded-xl border-2 border-[#241C47] text-xs font-extrabold ${
                          solved && item.cause === bin.id
                            ? 'bg-[#22C58B] text-[#241C47]'
                            : 'bg-white hover:bg-[#FFD23F] text-[#241C47]'
                        }`}
                      >
                        {bin.label}
                      </button>
                    ))}
                  </div>

                  {fb && (
                    <div className="space-y-1.5">
                      <p
                        className={`text-xs sm:text-sm font-bold ${
                          fb.ok ? 'text-[#0F8F55]' : 'text-[#D4235F]'
                        }`}
                      >
                        {fb.text}
                      </p>
                      {solved && (
                        <p className="text-xs font-semibold text-[#241C47] bg-white border border-[#0F8F55] rounded-xl px-3 py-2 flex items-start gap-1.5">
                          <ShieldCheck className="w-4 h-4 text-[#0F8F55] shrink-0 mt-0.5" />
                          <span>
                            <strong>DNA Protection:</strong> {item.protection}
                          </span>
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            disabled={!teacherUnlocked && !allMutSolved}
            onClick={() => goToStep(4)}
            className="wb-btn w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#D91C79] text-white font-extrabold text-base flex items-center justify-center gap-2"
          >
            {allMutSolved || teacherUnlocked
              ? 'Next: Session 6 Check'
              : `Solve all ${MUTAGEN_SCENARIOS.length} cases to continue`}
            <ArrowRight className="w-5 h-5" />
          </button>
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
          <h2 className="text-2xl font-extrabold text-[#241C47]">Session 6 Complete!</h2>
          <p className="text-sm sm:text-base text-[#58507A] max-w-md mx-auto">
            You classified chromosomal rearrangements and investigated radiation, chemicals,
            viruses, and DNA copying errors. Session 7 is now unlocked!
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
