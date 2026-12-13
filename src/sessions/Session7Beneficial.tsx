import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Grid,
  RefreshCw,
  Scale,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type { SessionComponentProps } from './types';
import { BENEFICIAL_CASES } from '../lib/curriculum';
import {
  DNA_BASE_INFO,
  compareTemplateMutation,
  splitCodons,
  transcribeTemplate,
  type DnaBase,
} from '../lib/genetics';
import { playSuccessSfx, playTapSfx, speakText } from '../lib/audio';
import { QuizPanel, SessionStepper } from '../components/SharedUI';

const NORMAL_TEMPLATE = 'TACGGACTT'; // mRNA: AUG-CCU-GAA -> Met - Pro - Glu
const BASES: DnaBase[] = ['A', 'T', 'C', 'G'];

type ClaimVote = 'Agree' | 'Disagree' | 'Unsure';

const WOBBLE_PRESETS = [
  {
    id: 'normal',
    label: 'Normal (TAC-GGA-CTT)',
    dna: 'TACGGACTT',
    note: 'Baseline sequence: Met – Pro – Glu',
  },
  {
    id: 'wobble',
    label: 'Silent Wobble (GGA → GGG)',
    dna: 'TACGGGCTT',
    note: '3rd base changed (CCU → CCC), yet STILL codes for Proline!',
  },
  {
    id: 'missense',
    label: 'Trait Shift (GGA → GTA)',
    dna: 'TACGTACTT',
    note: 'Middle base changed (CCU → CAU): Proline becomes Histidine!',
  },
  {
    id: 'stop',
    label: 'Early Stop (CTT → ATT)',
    dna: 'TACGGAATT',
    note: 'GAA becomes UAA (STOP), cutting the polypeptide chain short.',
  },
];

function mrnaToTrna(mrna: string): string {
  const map: Record<string, string> = { A: 'U', U: 'A', C: 'G', G: 'C' };
  return mrna
    .split('')
    .map((ch) => map[ch] || ch)
    .join('');
}

export default function Session7Beneficial({
  session,
  teacherUnlocked,
  onOpenCodonChart,
  onAddLabEntry,
  onCheer,
  onSessionComplete,
  onBackToHub,
}: SessionComponentProps) {
  // Stage 1: Can We Trust This Claim Poll | Stage 2: WOBBLE BASE 3-Codon Comparator | Stage 3: 4 Real-Life Cases + Stand | Stage 4: Quiz | Stage 5: Done
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [maxReached, setMaxReached] = useState(1);

  // Stage 1 Hook (PDF Activity 2: "Can We Trust This Claim?")
  const [claimVote, setClaimVote] = useState<ClaimVote | null>(null);
  const [claimReason, setClaimReason] = useState('');

  // Stage 2: WOBBLE BASE comparator
  const [mutatedTemplate, setMutatedTemplate] = useState<string>('TACGGGCTT');
  const [selectedBaseIdx, setSelectedBaseIdx] = useState<number>(5);
  const [testedSilent, setTestedSilent] = useState(true);
  const [testedChange, setTestedChange] = useState(false);

  // Stage 3: Environment switcher + PDF "Mutation in Real Life" Stand
  const [caseIdx, setCaseIdx] = useState(0);
  const [envChoice, setEnvChoice] = useState<'A' | 'B'>('A');
  const [visitedEnvs, setVisitedEnvs] = useState<Record<string, { A?: boolean; B?: boolean }>>({
    lactase: { A: true },
  });
  const [savedCaseIds, setSavedCaseIds] = useState<Record<string, boolean>>({});
  const [realLifeStand, setRealLifeStand] = useState<'Agree' | 'Disagree' | null>(null);

  const normalMrna = useMemo(() => transcribeTemplate(NORMAL_TEMPLATE), []);
  const comparison = useMemo(
    () => compareTemplateMutation(NORMAL_TEMPLATE, mutatedTemplate, 'template'),
    [mutatedTemplate],
  );

  const applyTemplate = (next: string) => {
    setMutatedTemplate(next);
    const cmp = compareTemplateMutation(NORMAL_TEMPLATE, next, 'template');
    if (cmp.impact === 'silent') setTestedSilent(true);
    if (cmp.impact === 'missense' || cmp.impact === 'nonsense') setTestedChange(true);
  };

  const handleSwapBase = (base: DnaBase) => {
    const arr = mutatedTemplate.split('');
    arr[selectedBaseIdx] = base;
    const next = arr.join('');
    playTapSfx();
    applyTemplate(next);
  };

  const activeCase = BENEFICIAL_CASES[caseIdx];
  const activeEnv = envChoice === 'A' ? activeCase.envA : activeCase.envB;

  const markVisited = (id: string, env: 'A' | 'B') => {
    setVisitedEnvs((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || {}), [env]: true },
    }));
  };

  const fullyExploredCount = BENEFICIAL_CASES.filter(
    (c) => visitedEnvs[c.id]?.A && visitedEnvs[c.id]?.B,
  ).length;

  const handleSelectCase = (idx: number) => {
    playTapSfx();
    setCaseIdx(idx);
    setEnvChoice('A');
    markVisited(BENEFICIAL_CASES[idx].id, 'A');
  };

  const handleFlipEnv = (env: 'A' | 'B') => {
    playTapSfx();
    setEnvChoice(env);
    markVisited(activeCase.id, env);
    if (env === 'B') {
      onCheer('Environment flipped — notice how the verdict changed!');
    }
  };

  const handleSaveCaseToLog = () => {
    playSuccessSfx();
    setSavedCaseIds((prev) => ({ ...prev, [activeCase.id]: true }));
    onAddLabEntry({
      sessionId: 7,
      sessionTitle: session.title,
      title: `Adaptation Case: ${activeCase.title}`,
      originalDna: activeCase.dnaChange,
      traitOrEffect: `${activeCase.envA.name}: ${activeCase.envA.verdict} (${activeCase.envA.fitnessPct}%) vs. ${activeCase.envB.name}: ${activeCase.envB.verdict} (${activeCase.envB.fitnessPct}%)`,
      notes: activeCase.proteinTrait,
    });
    onCheer(`Saved ${activeCase.title} to Lab Log!`);
  };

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

      {/* STAGE 1: PDF ACTIVITY 2 — "CAN WE TRUST THIS CLAIM?" */}
      {step === 1 && (
        <div className="wb-card p-4 sm:p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#B45309]">
                Warm-Up Hook · Activity 2: Can We Trust This Claim?
              </p>
              <h2 className="text-lg sm:text-xl font-extrabold text-[#241C47]">
                Evaluate this viral science claim before testing evidence
              </h2>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#FEF3C7] border-2 border-[#241C47] flex items-center justify-center shrink-0">
              <Scale className="w-5 h-5 text-[#B45309]" />
            </div>
          </div>

          <div className="rounded-2xl bg-[#FFFBEB] border-2 border-[#241C47] p-4 text-center space-y-1">
            <p className="text-xs font-extrabold uppercase text-[#B45309]">Headline Claim</p>
            <p className="text-lg sm:text-xl font-extrabold text-[#241C47]">
              &ldquo;All mutations are harmful.&rdquo;
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(['Agree', 'Disagree', 'Unsure'] as ClaimVote[]).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  playTapSfx();
                  setClaimVote(opt);
                  onCheer(`Stance logged: ${opt}`);
                }}
                className={`min-h-[48px] rounded-2xl border-2 border-[#241C47] font-extrabold text-sm ${
                  claimVote === opt
                    ? 'bg-[#FFD23F] text-[#241C47] shadow-[0_3px_0_#241C47]'
                    : 'bg-white hover:bg-[#FAF9FF]'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>

          {claimVote && (
            <div className="rounded-2xl bg-[#FAF9FF] border-2 border-[#241C47] p-3.5 space-y-2 animate-wb-pop">
              <p className="text-xs font-bold text-[#241C47]">
                {claimVote === 'Disagree'
                  ? 'Great scientific skepticism! Many mutations are neutral, and some actually improve survival in specific environments.'
                  : 'Good hypothesis to test! Next, let’s examine Wobble codons and 4 real-life cases (milk digestion, malaria resistance, HIV resistance, nylon-eating bacteria).'}
              </p>
              <input
                type="text"
                value={claimReason}
                onChange={(e) => setClaimReason(e.target.value)}
                placeholder="Optional: Write one sentence explaining your vote..."
                className="w-full rounded-xl border-2 border-[#D4CDF0] px-3 py-2 text-xs sm:text-sm bg-white"
              />
            </div>
          )}

          <button
            type="button"
            disabled={!claimVote && !teacherUnlocked}
            onClick={() => goToStep(2)}
            className="wb-btn w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#D91C79] text-white font-extrabold text-base flex items-center justify-center gap-2"
          >
            {claimVote || teacherUnlocked
              ? 'Next: WOBBLE BASE 3-Codon Comparator'
              : 'Cast your vote above to unlock the Lab'}
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* STAGE 2: WOBBLE BASE 3-CODON COMPARATOR (PDF ACTIVITY 3) */}
      {step === 2 && (
        <div className="wb-card p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#D91C79]">
                Explore · Activity 3: WOBBLE BASE 3-Codon Comparator
              </p>
              <h2 className="text-lg sm:text-xl font-extrabold text-[#241C47]">
                Compare Normal vs. Mutated DNA → mRNA → tRNA → Protein
              </h2>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onOpenCodonChart(splitCodons(comparison.mutatedMrna)[1] || 'CCU')}
                className="wb-btn min-h-[40px] px-3 py-1.5 rounded-xl bg-[#EEF6FF] text-[#241C47] font-bold text-xs flex items-center gap-1.5 whitespace-nowrap"
              >
                <Grid className="w-3.5 h-3.5" /> Codon Chart
              </button>
              <button
                type="button"
                onClick={() =>
                  speakText(
                    'Test the wobble base effect! Try changing the third letter of the second codon, then try changing the middle letter to see how proteins shift.',
                    true,
                  )
                }
                aria-label="Read instructions aloud"
                className="min-w-[40px] min-h-[40px] rounded-xl border-2 border-[#241C47] bg-[#FAF9FF] hover:bg-[#FFD23F] flex items-center justify-center"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {WOBBLE_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  playTapSfx();
                  applyTemplate(p.dna);
                }}
                className={`min-h-[48px] px-3 py-2 rounded-xl border-2 border-[#241C47] text-left transition-all ${
                  mutatedTemplate === p.dna
                    ? 'bg-[#FFD23F] shadow-[0_2px_0_#241C47]'
                    : 'bg-[#FAF9FF] hover:bg-[#EEF6FF]'
                }`}
              >
                <span className="block text-xs sm:text-sm font-extrabold text-[#241C47]">
                  {p.label}
                </span>
                <span className="block text-[11px] font-semibold text-[#58507A]">{p.note}</span>
              </button>
            ))}
          </div>

          {/* Interactive Mutated Template Editor */}
          <div className="bg-[#F6F5FF] border-2 border-[#241C47] rounded-2xl p-3.5 space-y-3">
            <div className="flex items-center justify-between text-xs font-extrabold text-[#241C47]">
              <span>TAP ANY BASE IN THE MUTATED TEMPLATE (3′ → 5′)</span>
              <button
                type="button"
                onClick={() => {
                  playTapSfx();
                  applyTemplate(NORMAL_TEMPLATE);
                }}
                className="text-xs font-bold underline flex items-center gap-1"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Reset
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {mutatedTemplate.split('').map((ch, idx) => {
                const info = DNA_BASE_INFO[ch as DnaBase];
                const diff = ch !== NORMAL_TEMPLATE[idx];
                const isSelected = idx === selectedBaseIdx;
                const isWobblePos = idx % 3 === 2;
                return (
                  <React.Fragment key={idx}>
                    {idx > 0 && idx % 3 === 0 && (
                      <span className="text-[#58507A] font-extrabold px-0.5">|</span>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        playTapSfx();
                        setSelectedBaseIdx(idx);
                      }}
                      className={`w-9 h-12 sm:w-10 rounded-xl border-2 font-mono font-extrabold text-sm flex flex-col items-center justify-center ${
                        isSelected
                          ? 'border-[#241C47] ring-3 ring-[#D91C79]'
                          : isWobblePos
                          ? 'border-[#0369A1]'
                          : 'border-[#241C47]'
                      }`}
                      style={{ backgroundColor: info.color, color: info.textColor }}
                    >
                      <span>{ch}</span>
                      <span className="text-[8px] font-sans font-black leading-none">
                        {diff ? 'EDIT' : isWobblePos ? 'WOB' : ''}
                      </span>
                    </button>
                  </React.Fragment>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-[#58507A]">
                Change base #{selectedBaseIdx + 1}:
              </span>
              {BASES.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => handleSwapBase(b)}
                  className="wb-btn min-w-[44px] min-h-[44px] rounded-xl font-mono font-extrabold text-sm"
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

          {/* 2-Column Visual Comparison Chart (PDF p. 42) */}
          <div className="overflow-x-auto border-2 border-[#241C47] rounded-2xl">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead className="bg-[#EEF6FF] text-[#241C47]">
                <tr>
                  <th className="p-2.5 border-b-2 border-[#241C47] font-extrabold">Stage</th>
                  <th className="p-2.5 border-b-2 border-[#241C47] font-extrabold">Normal</th>
                  <th className="p-2.5 border-b-2 border-[#241C47] font-extrabold">Mutated</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-[#EDE9FE] font-mono">
                <tr>
                  <td className="p-2.5 font-sans font-bold text-[#58507A]">DNA (3′→5′)</td>
                  <td className="p-2.5 font-bold">{splitCodons(NORMAL_TEMPLATE).join(' - ')}</td>
                  <td className="p-2.5 font-bold text-[#D91C79]">
                    {splitCodons(mutatedTemplate).join(' - ')}
                  </td>
                </tr>
                <tr>
                  <td className="p-2.5 font-sans font-bold text-[#58507A]">mRNA (5′→3′)</td>
                  <td className="p-2.5 font-bold">{splitCodons(normalMrna).join(' - ')}</td>
                  <td className="p-2.5 font-bold">
                    {splitCodons(comparison.mutatedMrna).join(' - ')}
                  </td>
                </tr>
                <tr>
                  <td className="p-2.5 font-sans font-bold text-[#58507A]">tRNA Anticodon</td>
                  <td className="p-2.5">{splitCodons(mrnaToTrna(normalMrna)).join(' - ')}</td>
                  <td className="p-2.5">
                    {splitCodons(mrnaToTrna(comparison.mutatedMrna)).join(' - ')}
                  </td>
                </tr>
                <tr className="bg-[#FAF9FF]">
                  <td className="p-2.5 font-sans font-bold text-[#241C47]">Polypeptide</td>
                  <td className="p-2.5 font-extrabold text-[#0F8F55]">
                    {comparison.originalProtein.join(' – ')}
                  </td>
                  <td
                    className={`p-2.5 font-extrabold ${
                      comparison.impact === 'silent' || comparison.impact === 'identical'
                        ? 'text-[#0F8F55]'
                        : 'text-[#D91C79]'
                    }`}
                  >
                    {comparison.mutatedProtein.join(' – ')}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div
            className={`rounded-2xl border-2 p-3.5 text-sm font-bold ${
              comparison.impact === 'silent'
                ? 'bg-[#DCFCE7] border-[#0F8F55] text-[#14532D]'
                : comparison.impact === 'identical'
                ? 'bg-[#FAF9FF] border-[#D4CDF0] text-[#58507A]'
                : 'bg-[#FFF4F8] border-[#D91C79] text-[#241C47]'
            }`}
          >
            {comparison.summary}
          </div>

          <button
            type="button"
            disabled={!teacherUnlocked && !(testedSilent && testedChange)}
            onClick={() => goToStep(3)}
            className="wb-btn w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#D91C79] text-white font-extrabold text-base flex items-center justify-center gap-2"
          >
            {testedSilent && testedChange
              ? 'Next: Explore 4 Real-Life Environments'
              : teacherUnlocked
              ? 'Next: Explore 4 Real-Life Environments'
              : 'Try both a Silent Wobble AND a Trait Shift preset first'}
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* STAGE 3: 4 REAL-LIFE ADAPTATION CASES + PDF "MUTATION IN REAL LIFE" STAND */}
      {step === 3 && (
        <div className="space-y-4">
          <div className="wb-card p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#22C58B]">
                  Elaborate · Environment Switcher (4 Real-Life Cases)
                </p>
                <h2 className="text-lg sm:text-xl font-extrabold text-[#241C47]">
                  Why a mutation&apos;s value depends on surroundings
                </h2>
              </div>
              <span className="font-mono font-extrabold text-sm tabular-nums text-[#241C47]">
                {fullyExploredCount} / {BENEFICIAL_CASES.length} compared
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {BENEFICIAL_CASES.map((c, idx) => {
                const bothDone = visitedEnvs[c.id]?.A && visitedEnvs[c.id]?.B;
                const active = idx === caseIdx;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleSelectCase(idx)}
                    className={`min-h-[52px] px-2.5 py-2 rounded-xl border-2 border-[#241C47] text-left transition-all ${
                      active
                        ? 'bg-[#FFD23F] shadow-[0_2px_0_#241C47]'
                        : bothDone
                        ? 'bg-[#DCFCE7]'
                        : 'bg-[#FAF9FF]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-extrabold text-[#241C47] leading-tight">
                        {c.title}
                      </span>
                      {bothDone && <CheckCircle2 className="w-3.5 h-3.5 text-[#0F8F55] shrink-0" />}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="bg-[#F6F5FF] border-2 border-[#241C47] rounded-2xl p-4 space-y-4">
              <div className="space-y-1">
                <div className="text-xs font-bold text-[#58507A]">
                  {activeCase.organism} · {activeCase.secondarySource}
                </div>
                <h3 className="text-lg font-extrabold text-[#241C47]">{activeCase.title}</h3>
                <p className="text-sm text-[#241C47]">
                  <strong>DNA Change:</strong> {activeCase.dnaChange}
                </p>
                <p className="text-sm text-[#58507A]">
                  <strong>Protein / Trait:</strong> {activeCase.proteinTrait}
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#241C47]">
                  Flip the Environment to compare outcomes:
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleFlipEnv('A')}
                    className={`min-h-[48px] px-3 py-2 rounded-xl border-2 border-[#241C47] font-extrabold text-xs sm:text-sm ${
                      envChoice === 'A'
                        ? 'bg-[#22C58B] text-[#241C47] shadow-[0_2px_0_#241C47]'
                        : 'bg-white text-[#241C47]'
                    }`}
                  >
                    {activeCase.envA.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleFlipEnv('B')}
                    className={`min-h-[48px] px-3 py-2 rounded-xl border-2 border-[#241C47] font-extrabold text-xs sm:text-sm ${
                      envChoice === 'B'
                        ? 'bg-[#2FA8FF] text-[#241C47] shadow-[0_2px_0_#241C47]'
                        : 'bg-white text-[#241C47]'
                    }`}
                  >
                    {activeCase.envB.name}
                  </button>
                </div>
              </div>

              <div className="bg-white border-2 border-[#241C47] rounded-2xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-[#241C47] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#D91C79]" />
                    Verdict: {activeEnv.verdict}
                  </span>
                  <span className="font-mono font-extrabold text-sm tabular-nums text-[#241C47]">
                    Survival Edge: {activeEnv.fitnessPct}%
                  </span>
                </div>
                <div className="h-3.5 w-full bg-[#EDE9FE] rounded-full border-2 border-[#241C47] overflow-hidden">
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${activeEnv.fitnessPct}%`,
                      backgroundColor:
                        activeEnv.verdict === 'Beneficial'
                          ? '#22C58B'
                          : activeEnv.verdict === 'Costly'
                          ? '#F43F5E'
                          : '#2FA8FF',
                    }}
                  />
                </div>
                <p className="text-sm font-semibold text-[#241C47] leading-snug">
                  {activeEnv.outcome}
                </p>
              </div>

              <button
                type="button"
                onClick={handleSaveCaseToLog}
                className="wb-btn w-full min-h-[44px] px-4 py-2 rounded-xl bg-white text-[#241C47] font-bold text-xs sm:text-sm flex items-center justify-center gap-2"
              >
                <BookOpen className="w-4 h-4" />
                {savedCaseIds[activeCase.id]
                  ? `Saved ${activeCase.title} to Lab Log`
                  : `Record ${activeCase.title} in Lab Log`}
              </button>
            </div>
          </div>

          {/* PDF p. 44 Activity: "Mutation in Real Life" Agree/Disagree Stand */}
          <div className="wb-card p-4 sm:p-5 space-y-3 bg-[#ECFDF5]">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#0F8F55]">
              Activity · Mutation in Real Life (Take a Stand!)
            </p>
            <p className="text-sm font-extrabold text-[#241C47]">
              &ldquo;A beneficial mutation is only an advantage when the environment rewards it — if surroundings change, the exact same mutation can become neutral or costly.&rdquo;
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(['Agree', 'Disagree'] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    playSuccessSfx();
                    setRealLifeStand(opt);
                    onAddLabEntry({
                      sessionId: 7,
                      sessionTitle: session.title,
                      title: 'Mutation in Real Life Stand',
                      traitOrEffect: `Voted ${opt} on environment-dependent adaptation (Opening claim vote: ${claimVote ?? 'Skipped'}).`,
                    });
                    onCheer(opt === 'Agree' ? 'Spot-on scientific insight!' : 'Re-check the flipped environments!');
                  }}
                  className={`min-h-[44px] rounded-xl border-2 border-[#241C47] font-extrabold text-sm ${
                    realLifeStand === opt ? 'bg-[#FFD23F]' : 'bg-white'
                  }`}
                >
                  {realLifeStand === opt ? `✓ ${opt}` : opt}
                </button>
              ))}
            </div>
            {realLifeStand && (
              <p className="text-xs font-bold text-[#14532D]">
                Evidence check: Lactase persistence helps most in dairy diets, sickle cell trait protects in high-malaria regions, and nylonase only helps around synthetic nylon!
              </p>
            )}

            <button
              type="button"
              disabled={!teacherUnlocked && fullyExploredCount < 2}
              onClick={() => goToStep(4)}
              className="wb-btn w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#D91C79] text-white font-extrabold text-base flex items-center justify-center gap-2"
            >
              {fullyExploredCount >= 2 || teacherUnlocked
                ? 'Next: Session 7 Check'
                : `Flip both environments on at least 2 cases (${fullyExploredCount}/2)`}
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
          <h2 className="text-2xl font-extrabold text-[#241C47]">Session 7 Complete!</h2>
          <p className="text-sm sm:text-base text-[#58507A] max-w-md mx-auto">
            You saw how wobble redundancy buffers silent swaps and how real-life beneficial
            mutations depend on the organism&apos;s environment. Final Session 8 is now unlocked!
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
