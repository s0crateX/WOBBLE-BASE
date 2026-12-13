import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Dna,
  RotateCcw,
  Save,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { QuizPanel, SessionStepper } from '../components/SharedUI';
import {
  CODON_TABLE,
  DNA_BASE_INFO,
  compareTemplateMutation,
  splitCodons,
  transcribeTemplate,
  translateMrna,
  type DnaBase,
} from '../lib/genetics';
import {
  playCelebrationSfx,
  playErrorSfx,
  playSuccessSfx,
  playTapSfx,
  speakText,
  stopSpeaking,
} from '../lib/audio';
import type { SessionComponentProps } from './types';

// Exact template strand from Session 3 PDF: T-A-C G-G-A C-T-T -> mRNA: A-U-G C-C-U G-A-A -> Met-Pro-Glu
const ORIGINAL_TEMPLATE: DnaBase[] = ['T', 'A', 'C', 'G', 'G', 'A', 'C', 'T', 'T'];
const ALL_BASES: DnaBase[] = ['A', 'T', 'C', 'G'];

const PATHWAY_ORDER = ['Chromosome', 'DNA', 'Gene', 'mRNA', 'Protein', 'Visible Trait'];
const PATHWAY_SHUFFLED = ['mRNA', 'Visible Trait', 'DNA', 'Chromosome', 'Protein', 'Gene'];

const CODON_CHALLENGES: { codon: string; anticodon: string; correct: string; options: string[] }[] = [
  { codon: 'AUG', anticodon: 'UAC', correct: 'Met', options: ['Met', 'Pro', 'Val'] },
  { codon: 'CCU', anticodon: 'GGA', correct: 'Pro', options: ['Leu', 'Pro', 'Glu'] },
  { codon: 'GAA', anticodon: 'CUU', correct: 'Glu', options: ['Gly', 'Arg', 'Glu'] },
];

type TraitPreset = 'flower' | 'eye';

export const Session3Protein: React.FC<SessionComponentProps> = ({
  session,
  teacherUnlocked,
  narrationOn,
  onOpenCodonChart,
  onCheer,
  onAddLabEntry,
  onSessionComplete,
  onBackToHub,
}) => {
  // Stage 1: Pathway Hook | Stage 2: Nucleus-to-Ribosome Lab | Stage 3: 1-Base Mutation & Recording Table | Stage 4: Quiz | Stage 5: Done
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [maxStep, setMaxStep] = useState(1);

  // Stage 1 Hook: Connects of DNA to a Visible Trait (PDF Activity 2)
  const [hookTrait, setHookTrait] = useState<'Flower Color' | 'Eye Color' | 'Hair Texture'>('Flower Color');
  const [pathwayPlaced, setPathwayPlaced] = useState<string[]>([]);
  const [pathwayMsg, setPathwayMsg] = useState('Tap the 6 tiles in order from Chromosome all the way to Visible Trait!');

  // Stage 2 Lab: Transcribe + Translate actively at the Ribosome
  const [transcribed, setTranscribed] = useState(false);
  const [translatedCodons, setTranslatedCodons] = useState<Record<number, boolean>>({});
  const [ribosomeFeedback, setRibosomeFeedback] = useState('Step A: Click "Transcribe DNA → mRNA" inside the Nucleus.');

  // Stage 3 Mutate & Record
  const [traitMode, setTraitMode] = useState<TraitPreset>('flower');
  const [mutatedBases, setMutatedBases] = useState<DnaBase[]>([...ORIGINAL_TEMPLATE]);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [recordedCount, setRecordedCount] = useState(0);

  const origSeq = ORIGINAL_TEMPLATE.join('');
  const mutSeq = mutatedBases.join('');
  const origMrna = transcribeTemplate(origSeq);
  const mutMrna = transcribeTemplate(mutSeq);
  const origCodons = splitCodons(origMrna);
  const mutCodons = splitCodons(mutMrna);
  const origAAs = translateMrna(origMrna).proteinChain;
  const mutAAs = translateMrna(mutMrna).proteinChain;

  const impact = compareTemplateMutation(origSeq, mutSeq, 'template').impact;
  const hasMutated = origSeq !== mutSeq;
  const pathwayDone = pathwayPlaced.length === PATHWAY_ORDER.length;
  const translatedCount = Object.keys(translatedCodons).length;
  const ribosomeDone = transcribed && translatedCount >= 3;

  const pickPathwayTile = (tile: string) => {
    if (pathwayPlaced.includes(tile)) return;
    const expected = PATHWAY_ORDER[pathwayPlaced.length];
    if (tile === expected) {
      playSuccessSfx();
      const next = [...pathwayPlaced, tile];
      setPathwayPlaced(next);
      if (next.length === PATHWAY_ORDER.length) {
        setPathwayMsg(`Pathway ignited! That is how DNA guides ${hookTrait.toLowerCase()} through proteins.`);
        onCheer('Central Dogma Unlocked!');
      } else {
        setPathwayMsg(`Locked in ${tile}! What comes after ${tile}?`);
      }
    } else {
      playErrorSfx();
      setPathwayMsg(`Not ${tile} yet — think what directly follows ${pathwayPlaced[pathwayPlaced.length - 1] ?? 'the start'}.`);
    }
  };

  const runTranscription = () => {
    playSuccessSfx();
    setTranscribed(true);
    setRibosomeFeedback('mRNA left the Nucleus! Now match each codon (AUG, CCU, GAA) at the Ribosome using the Codon Chart.');
    onCheer('mRNA Transcribed!');
    if (narrationOn) {
      speakText('Transcription complete! DNA template T A C, G G A, C T T became mRNA A U G, C C U, G A A.');
    }
  };

  const pickCodonMatch = (idx: number, choice: string) => {
    if (!transcribed || translatedCodons[idx]) return;
    const ch = CODON_CHALLENGES[idx];
    if (choice === ch.correct) {
      playSuccessSfx();
      const next = { ...translatedCodons, [idx]: true };
      setTranslatedCodons(next);
      const count = Object.keys(next).length;
      if (count >= 3) {
        setRibosomeFeedback('Polypeptide complete: Met – Pro – Glu folded into an active pigment enzyme!');
        onCheer('Protein Built!');
      } else {
        setRibosomeFeedback(`tRNA (${ch.anticodon}) delivered ${ch.correct} for codon ${ch.codon}! Match the remaining codon.`);
        onCheer(`Matched ${ch.correct}!`);
      }
    } else {
      playErrorSfx();
      setRibosomeFeedback(`Hint: Open the Codon Chart button and look up ${ch.codon} (First base ${ch.codon[0]}, Second ${ch.codon[1]}, Third ${ch.codon[2]}).`);
    }
  };

  const setBaseAt = (index: number, nextBase: DnaBase) => {
    playTapSfx();
    setMutatedBases((prev) => {
      const copy = [...prev];
      copy[index] = nextBase;
      return copy;
    });
    setActiveIdx(null);
    onCheer(`Base #${index + 1} → ${nextBase}`);
  };

  const saveComparison = () => {
    playSuccessSfx();
    onAddLabEntry({
      sessionId: 3,
      sessionTitle: session.title,
      title: `DNA → Protein Run (${traitMode === 'flower' ? 'Hibiscus Flower' : 'Human Iris'})`,
      originalDna: origSeq,
      mutatedDna: mutSeq,
      mrna: mutCodons.join('-'),
      aminoAcids: mutAAs,
      traitOrEffect: `Original ${origAAs.join('-')} → Mutated ${mutAAs.join('-')} (${impact.toUpperCase()} change)`,
    });
    setRecordedCount((c) => c + 1);
    onCheer('Saved to Recording Table!');
  };

  const goStep = (s: 1 | 2 | 3 | 4) => {
    stopSpeaking();
    setStep(s);
    if (s > maxStep) setMaxStep(s);
  };

  const traitSummary = () => {
    if (!hasMutated) {
      return traitMode === 'flower'
        ? { title: 'Vibrant Magenta Hibiscus', detail: 'Active pigment enzyme builds rich pink-magenta petals.', primary: '#EC4899', inner: '#BE185D', accent: '#FDE047' }
        : { title: 'Warm Amber-Brown Iris', detail: 'Normal melanin-synthesis protein produces rich brown iris pigment.', primary: '#92400E', inner: '#451A03', accent: '#F59E0B' };
    }
    if (impact === 'silent') {
      return traitMode === 'flower'
        ? { title: 'Still Vibrant Magenta (Silent!)', detail: 'Base changed, yet the amino acid sequence stayed identical (Met-Pro-Glu)!', primary: '#EC4899', inner: '#BE185D', accent: '#FDE047' }
        : { title: 'Still Amber-Brown Iris (Silent!)', detail: 'Codon redundancy kept the exact same protein and visible eye color.', primary: '#92400E', inner: '#451A03', accent: '#F59E0B' };
    }
    if (impact === 'nonsense') {
      return traitMode === 'flower'
        ? { title: 'Pure White Petals (Early STOP!)', detail: 'Premature STOP cut the pigment enzyme short — no petal pigment produced.', primary: '#F8FAFC', inner: '#CBD5E1', accent: '#FACC15' }
        : { title: 'Pale Ice-Blue Iris (Early STOP!)', detail: 'Truncated enzyme stopped melanin production early, yielding a pale iris.', primary: '#7DD3FC', inner: '#0369A1', accent: '#E0F2FE' };
    }
    return traitMode === 'flower'
      ? { title: 'Soft Lavender Blossom (Altered!)', detail: 'One changed amino acid altered enzyme folding, shifting petal color.', primary: '#A78BFA', inner: '#6D28D9', accent: '#FDE047' }
      : { title: 'Hazel-Emerald Iris (Altered!)', detail: 'Missense amino acid shift slightly modified pigment distribution.', primary: '#10B981', inner: '#065F46', accent: '#FBBF24' };
  };

  const tv = traitSummary();

  return (
    <div className="space-y-4">
      <SessionStepper
        labels={session.stepLabels}
        currentStep={step}
        maxReachedStep={maxStep}
        teacherUnlocked={teacherUnlocked}
        onSelectStep={goStep}
      />

      {/* STAGE 1: PDF ACTIVITY 2 — CONNECTS OF DNA TO A VISIBLE TRAIT */}
      {step === 1 && (
        <div className="wb-card rounded-3xl p-4 sm:p-5 space-y-4">
          <div>
            <p className="text-xs font-extrabold text-[#B45309]">Warm-Up Hook · Activity 2</p>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#241C47]">
              Connect DNA to a Visible Trait
            </h2>
            <p className="text-sm text-[#58507A]">
              Pick a visible trait, then tap the 6 genetic pathway steps in order to trace how DNA shapes it!
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {(['Flower Color', 'Eye Color', 'Hair Texture'] as const).map((tr) => (
              <button
                key={tr}
                type="button"
                onClick={() => {
                  playTapSfx();
                  setHookTrait(tr);
                }}
                className={`min-h-[40px] px-3.5 rounded-xl border-2 text-xs font-extrabold ${
                  hookTrait === tr
                    ? 'bg-[#FFD23F] border-[#241C47] text-[#241C47] shadow-[0_2px_0_#241C47]'
                    : 'bg-white border-[#D4CDF0] text-[#58507A]'
                }`}
              >
                {tr}
              </button>
            ))}
          </div>

          {/* Glowing Pathway Chain */}
          <div className="rounded-2xl bg-[#FAF9FF] border-2 border-[#241C47] p-3.5 space-y-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {PATHWAY_ORDER.map((_, idx) => {
                const val = pathwayPlaced[idx];
                return (
                  <React.Fragment key={idx}>
                    <div
                      className={`min-h-[38px] px-2.5 py-1.5 rounded-xl border-2 text-xs font-extrabold flex items-center gap-1 ${
                        val
                          ? 'bg-[#DCFCE7] border-[#0F8F55] text-[#14532D]'
                          : 'bg-white border-dashed border-[#A599D6] text-[#94A3B8]'
                      }`}
                    >
                      <span>{idx + 1}.</span>
                      <span>{val ?? '???'}</span>
                    </div>
                    {idx < PATHWAY_ORDER.length - 1 && <ArrowRight className="w-3.5 h-3.5 text-[#58507A]" />}
                  </React.Fragment>
                );
              })}
            </div>
            <p className="text-xs font-bold text-[#241C47]">{pathwayMsg}</p>
          </div>

          {/* Shuffled Pathway Tiles */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {PATHWAY_SHUFFLED.map((tile) => {
              const used = pathwayPlaced.includes(tile);
              return (
                <button
                  key={tile}
                  type="button"
                  disabled={used}
                  onClick={() => pickPathwayTile(tile)}
                  className={`min-h-[46px] px-3 py-2 rounded-2xl border-2 border-[#241C47] font-extrabold text-sm ${
                    used
                      ? 'bg-[#EDE9FE] text-[#58507A] opacity-55'
                      : 'bg-white hover:bg-[#FFD23F] shadow-[0_3px_0_#241C47]'
                  }`}
                >
                  {used ? `✓ ${tile}` : tile}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={!pathwayDone && !teacherUnlocked}
            onClick={() => goStep(2)}
            className="wb-btn w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#D91C79] text-white font-extrabold text-base"
          >
            {pathwayDone || teacherUnlocked
              ? 'Next: Run the Ribosome Pipeline'
              : `Connect all 6 steps (${pathwayPlaced.length}/6) to continue`}
          </button>
        </div>
      )}

      {/* STAGE 2: ANIMATED NUCLEUS-TO-RIBOSOME MOLECULAR PIPELINE */}
      {step === 2 && (
        <div className="wb-card rounded-3xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-xs font-extrabold text-[#B45309]">Explore · Activity 3: Transcription &amp; Translation</p>
              <h2 className="text-lg sm:text-xl font-extrabold text-[#241C47]">
                Nucleus → Ribosome Protein Pipeline
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenCodonChart('AUG')}
              className="min-h-[40px] px-3 rounded-xl border-2 border-[#241C47] bg-[#FFD23F] text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4" />
              Codon Chart
            </button>
          </div>

          {/* High-Detail Animated Nucleus-to-Ribosome Diagram */}
          <div className="bg-[#0F172A] border-2 border-[#241C47] rounded-2xl p-2.5">
            <svg
              viewBox="0 0 600 220"
              className="w-full h-auto max-h-[245px]"
              role="img"
              aria-label="Nucleus transcription and Cytoplasm ribosome translation diagram"
            >
              {/* Nucleus compartment (left) */}
              <rect x="10" y="12" width="235" height="196" rx="22" fill="#312E81" stroke="#818CF8" strokeWidth="3" strokeDasharray="8 5" />
              <text x="128" y="34" textAnchor="middle" fontSize="11" fontWeight="900" fill="#C7D2FE">
                NUCLEUS · TRANSCRIPTION
              </text>

              {/* DNA Template Strand */}
              <line x1="28" y1="84" x2="225" y2="84" stroke="#A78BFA" strokeWidth="5" strokeLinecap="round" />
              <text x="28" y="72" fontSize="10" fontWeight="800" fill="#E0E7FF">DNA 3&apos; → 5&apos; Template</text>
              {ORIGINAL_TEMPLATE.map((b, i) => (
                <g key={i}>
                  <rect x={30 + i * 21} y="88" width="17" height="20" rx="4" fill={DNA_BASE_INFO[b].color} />
                  <text x={38.5 + i * 21} y="102" textAnchor="middle" fontSize="10" fontWeight="900" fill="#0F172A">{b}</text>
                </g>
              ))}

              {/* RNA Polymerase bubble */}
              <ellipse cx="128" cy="126" rx="42" ry="18" fill={transcribed ? '#22C58B' : '#F59E0B'} opacity="0.28" stroke={transcribed ? '#4ADE80' : '#FBBF24'} strokeWidth="2" />
              <text x="128" y="130" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#FEF08A">
                RNA Polymerase
              </text>

              {/* Transcribed mRNA emerging out nuclear pore */}
              <line
                x1="28"
                y1="164"
                x2={transcribed ? 570 : 128}
                y2="164"
                stroke="#38BDF8"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={transcribed ? undefined : '6 6'}
              />
              {transcribed &&
                origMrna.split('').map((b, i) => (
                  <g key={i}>
                    <rect x={30 + i * 21} y="148" width="17" height="20" rx="4" fill="#38BDF8" stroke="#0F172A" strokeWidth="1" />
                    <text x={38.5 + i * 21} y="162" textAnchor="middle" fontSize="10" fontWeight="900" fill="#0F172A">{b}</text>
                  </g>
                ))}

              {/* Cytoplasm + Ribosome compartment (right) */}
              <rect x="260" y="12" width="330" height="196" rx="22" fill="#1E293B" stroke="#38BDF8" strokeWidth="2.5" />
              <text x="425" y="34" textAnchor="middle" fontSize="11" fontWeight="900" fill="#7DD3FC">
                CYTOPLASM · RIBOSOME TRANSLATION
              </text>

              {/* Large & Small Ribosome Subunits */}
              <path d="M 308 138 C 308 66, 542 66, 542 138 Z" fill="#475569" stroke="#94A3B8" strokeWidth="2.5" />
              <rect x="318" y="146" width="214" height="36" rx="18" fill="#334155" stroke="#94A3B8" strokeWidth="2.5" />

              {/* 3 Codon docking slots + tRNA + Amino Acid Chain */}
              {CODON_CHALLENGES.map((ch, idx) => {
                const cx = 362 + idx * 63;
                const matched = !!translatedCodons[idx];
                const beadColors = ['#FFD23F', '#FF4FA3', '#22C58B'];
                return (
                  <g key={ch.codon}>
                    {/* mRNA codon box inside ribosome */}
                    <rect x={cx - 24} y="152" width="48" height="24" rx="6" fill={transcribed ? '#0EA5E9' : '#1E293B'} stroke="#E0F2FE" strokeWidth="1.5" />
                    <text x={cx} y="168" textAnchor="middle" fontSize="11" fontWeight="900" fontFamily="monospace" fill="#FFFFFF">
                      {transcribed ? ch.codon : '---'}
                    </text>

                    {/* tRNA cloverleaf & amino acid bead */}
                    {matched && (
                      <g className="animate-wb-pop">
                        <path d={`M ${cx} 148 L ${cx} 114`} stroke="#F472B6" strokeWidth="4" strokeLinecap="round" />
                        <rect x={cx - 18} y="120" width="36" height="16" rx="5" fill="#FCE7F3" stroke="#DB2777" strokeWidth="1.5" />
                        <text x={cx} y="131" textAnchor="middle" fontSize="9" fontWeight="900" fontFamily="monospace" fill="#831843">
                          {ch.anticodon}
                        </text>
                        <circle cx={cx} cy="96" r="16" fill={beadColors[idx]} stroke="#0F172A" strokeWidth="2.5" />
                        <text x={cx} y="100" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#0F172A">
                          {ch.correct}
                        </text>
                        {idx > 0 && translatedCodons[idx - 1] && (
                          <line x1={cx - 47} y1="96" x2={cx - 16} y2="96" stroke="#FEF08A" strokeWidth="4" />
                        )}
                      </g>
                    )}
                  </g>
                );
              })}

              <text x="425" y="198" textAnchor="middle" fontSize="10" fontWeight="800" fill="#CBD5E1">
                {ribosomeDone ? 'Polypeptide Chain Ready: Met – Pro – Glu' : 'Rule: A→U · T→A · C→G · G→C'}
              </text>
            </svg>
          </div>

          <div className="rounded-2xl bg-[#FAF9FF] border-2 border-[#241C47] p-3 text-sm font-bold text-[#241C47]">
            {ribosomeFeedback}
          </div>

          {!transcribed ? (
            <button
              type="button"
              onClick={runTranscription}
              className="wb-btn w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#2FA8FF] text-white font-extrabold text-base flex items-center justify-center gap-2"
            >
              <Dna className="w-5 h-5" />
              Step A: Transcribe DNA (TAC-GGA-CTT) → mRNA
            </button>
          ) : (
            <div className="space-y-3">
              <p className="text-xs font-extrabold text-[#241C47]">
                Step B: Match each mRNA codon to its amino acid (check the Codon Chart if needed):
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {CODON_CHALLENGES.map((ch, idx) => {
                  const solved = !!translatedCodons[idx];
                  return (
                    <div
                      key={ch.codon}
                      className={`rounded-2xl border-2 p-3 space-y-2 ${
                        solved ? 'bg-[#DCFCE7] border-[#0F8F55]' : 'bg-white border-[#241C47]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-extrabold text-sm text-[#241C47]">
                          Codon {idx + 1}: {ch.codon}
                        </span>
                        {solved && <CheckCircle2 className="w-4 h-4 text-[#0F8F55]" />}
                      </div>
                      <p className="text-[11px] font-semibold text-[#58507A]">
                        tRNA anticodon: <span className="font-mono font-bold">{ch.anticodon}</span>
                      </p>
                      <div className="grid grid-cols-3 gap-1">
                        {ch.options.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            disabled={solved}
                            onClick={() => pickCodonMatch(idx, opt)}
                            className={`min-h-[38px] rounded-xl border-2 font-extrabold text-xs ${
                              solved && opt === ch.correct
                                ? 'bg-[#22C58B] border-[#0F8F55] text-white'
                                : 'bg-[#FAF9FF] border-[#241C47] text-[#241C47] hover:bg-[#FFD23F]'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <button
            type="button"
            disabled={!ribosomeDone && !teacherUnlocked}
            onClick={() => goStep(3)}
            className="wb-btn w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#D91C79] text-white font-extrabold text-base"
          >
            {ribosomeDone || teacherUnlocked
              ? 'Next: Mutate 1 Base & Record Effect'
              : `Translate all 3 codons (${translatedCount}/3) to continue`}
          </button>
        </div>
      )}

      {/* STAGE 3: 1-BASE MUTATION TEST + HIGH-DETAIL TRAIT VISUAL + RECORDING TABLE */}
      {step === 3 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-7 wb-card rounded-3xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold text-[#D91C79]">Elaborate · Run 1 vs. Run 2</p>
                <h2 className="text-lg font-extrabold text-[#241C47]">Test a 1-Base Mutation</h2>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => onOpenCodonChart(mutCodons[1] || 'CCU')}
                  className="min-h-[38px] px-2.5 rounded-xl border-2 border-[#241C47] bg-[#FFD23F] text-xs font-extrabold flex items-center gap-1"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Chart
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playTapSfx();
                    setMutatedBases([...ORIGINAL_TEMPLATE]);
                    setActiveIdx(null);
                  }}
                  className="min-h-[38px] px-2.5 rounded-xl border-2 border-[#241C47] bg-white text-xs font-bold flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              </div>
            </div>

            <p className="text-xs text-[#58507A]">
              Tap any DNA base tile below to swap it! Hint: try changing base #6 (<span className="font-mono font-bold">A→G</span> for a <strong>silent</strong> change) vs. base #7 (<span className="font-mono font-bold">C→A</span> for an early <strong>STOP</strong>!).
            </p>

            {/* Editable 9-base Template Strand */}
            <div className="grid grid-cols-9 gap-1 sm:gap-1.5">
              {mutatedBases.map((b, i) => {
                const changed = b !== ORIGINAL_TEMPLATE[i];
                const selected = activeIdx === i;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      playTapSfx();
                      setActiveIdx(selected ? null : i);
                    }}
                    className={`min-h-[48px] rounded-xl border-2 font-mono font-extrabold text-sm sm:text-base flex flex-col items-center justify-center transition-transform active:scale-95 ${
                      selected
                        ? 'border-[#241C47] ring-2 ring-[#FF4FA3] scale-105'
                        : changed
                        ? 'border-[#D91C79] ring-2 ring-[#FFD23F]'
                        : 'border-[#241C47]'
                    }`}
                    style={{ backgroundColor: DNA_BASE_INFO[b].color }}
                    aria-label={`DNA base ${i + 1}: ${b}`}
                  >
                    <span>{b}</span>
                    <span className="text-[9px] font-sans opacity-75">#{i + 1}</span>
                  </button>
                );
              })}
            </div>

            {activeIdx !== null && (
              <div className="rounded-2xl bg-[#FFF0F7] border-2 border-[#241C47] p-3 flex flex-wrap items-center justify-between gap-2 animate-wb-pop">
                <span className="text-xs font-extrabold text-[#241C47]">
                  Replace Base #{activeIdx + 1} ({mutatedBases[activeIdx]}):
                </span>
                <div className="flex gap-1.5">
                  {ALL_BASES.map((baseOpt) => (
                    <button
                      key={baseOpt}
                      type="button"
                      onClick={() => setBaseAt(activeIdx, baseOpt)}
                      className="min-w-[44px] min-h-[42px] rounded-xl border-2 border-[#241C47] font-mono font-extrabold text-sm"
                      style={{ backgroundColor: DNA_BASE_INFO[baseOpt].color }}
                    >
                      {baseOpt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* PDF Activity 3 Live Recording Table */}
            <div className="overflow-x-auto border-2 border-[#241C47] rounded-2xl">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#EDE9FE] border-b-2 border-[#241C47] text-[#241C47]">
                    <th className="p-2 font-extrabold">Run</th>
                    <th className="p-2 font-extrabold">DNA</th>
                    <th className="p-2 font-extrabold">mRNA Codons</th>
                    <th className="p-2 font-extrabold">Amino Acids</th>
                  </tr>
                </thead>
                <tbody className="font-mono bg-white">
                  <tr className="border-b border-[#EDE9FE]">
                    <td className="p-2 font-sans font-extrabold text-[#58507A]">Run 1 (Orig)</td>
                    <td className="p-2 font-bold">{origSeq}</td>
                    <td className="p-2">{origCodons.join(' | ')}</td>
                    <td className="p-2 font-sans font-bold text-[#0F8F55]">{origAAs.join(' – ')}</td>
                  </tr>
                  <tr className={hasMutated ? 'bg-[#FFF7ED]' : ''}>
                    <td className="p-2 font-sans font-extrabold text-[#D91C79]">Run 2 (Edit)</td>
                    <td className="p-2 font-bold">{mutSeq}</td>
                    <td className="p-2">{mutCodons.join(' | ')}</td>
                    <td className="p-2 font-sans font-bold text-[#241C47]">
                      {mutAAs.map((aa, i) => (
                        <span key={i} className={aa !== origAAs[i] ? 'text-[#D91C79] underline' : ''}>
                          {i > 0 ? ' – ' : ''}{aa}
                        </span>
                      ))}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="rounded-xl bg-[#FAF9FF] border border-[#D4CDF0] p-2.5 text-xs font-bold text-[#241C47]">
              Outcome Classification:{' '}
              <span className="uppercase text-[#D91C79]">
                {!hasMutated ? 'Original (Unchanged)' : impact}
              </span>
              {' · '}
              {mutCodons.map((c) => `${c}=${CODON_TABLE[c]?.short ?? '?'}`).join(', ')}
            </div>
          </div>

          {/* Right Column: High-Detail Botanical Hibiscus / Layered Human Iris Macro Visual */}
          <div className="lg:col-span-5 wb-card rounded-3xl p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-extrabold text-[#241C47]">Visible Trait Outcome</h3>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => setTraitMode('flower')}
                  className={`min-h-[36px] px-2.5 rounded-xl border-2 text-xs font-extrabold ${
                    traitMode === 'flower' ? 'bg-[#FFD23F] border-[#241C47]' : 'bg-white border-[#D4CDF0]'
                  }`}
                >
                  Hibiscus
                </button>
                <button
                  type="button"
                  onClick={() => setTraitMode('eye')}
                  className={`min-h-[36px] px-2.5 rounded-xl border-2 text-xs font-extrabold ${
                    traitMode === 'eye' ? 'bg-[#FFD23F] border-[#241C47]' : 'bg-white border-[#D4CDF0]'
                  }`}
                >
                  Eye Iris
                </button>
              </div>
            </div>

            <div className="rounded-2xl bg-[#EEF6FF] border-2 border-[#241C47] p-3 text-center space-y-2">
              <svg viewBox="0 0 220 150" className="w-full h-auto max-h-[155px] mx-auto" role="img" aria-label={tv.title}>
                {traitMode === 'flower' ? (
                  <g>
                    {/* Stem & lush leaves */}
                    <path d="M 110 85 Q 110 120 108 145" stroke="#15803D" strokeWidth="6" strokeLinecap="round" fill="none" />
                    <ellipse cx="80" cy="120" rx="22" ry="10" transform="rotate(-24 80 120)" fill="#22C58B" stroke="#14532D" strokeWidth="2" />
                    <ellipse cx="140" cy="122" rx="22" ry="10" transform="rotate(24 140 122)" fill="#22C58B" stroke="#14532D" strokeWidth="2" />
                    {/* 5 Sculpted Hibiscus Petals with veins */}
                    {[0, 72, 144, 216, 288].map((deg) => (
                      <g key={deg} transform={`translate(110 72) rotate(${deg})`}>
                        <path
                          d="M 0 0 C -22 -14, -26 -46, 0 -54 C 26 -46, 22 -14, 0 0 Z"
                          fill={tv.primary}
                          stroke="#241C47"
                          strokeWidth="2.2"
                        />
                        <path d="M 0 -6 L 0 -38" stroke={tv.inner} strokeWidth="2" opacity="0.45" strokeLinecap="round" />
                      </g>
                    ))}
                    <circle cx="110" cy="72" r="14" fill={tv.inner} stroke="#241C47" strokeWidth="2" />
                    <circle cx="110" cy="72" r="7" fill={tv.accent} />
                  </g>
                ) : (
                  <g>
                    {/* Layered Human Eye & Fibrous Iris */}
                    <path
                      d="M 24 75 Q 110 14 196 75 Q 110 136 24 75 Z"
                      fill="#FFFFFF"
                      stroke="#241C47"
                      strokeWidth="3.5"
                    />
                    <circle cx="110" cy="75" r="38" fill={tv.primary} stroke="#241C47" strokeWidth="2.5" />
                    <circle cx="110" cy="75" r="28" fill="none" stroke={tv.accent} strokeWidth="3" strokeDasharray="3 5" opacity="0.7" />
                    <circle cx="110" cy="75" r="18" fill={tv.inner} />
                    <circle cx="110" cy="75" r="13" fill="#0F172A" />
                    <circle cx="99" cy="64" r="5" fill="#FFFFFF" opacity="0.9" />
                    <circle cx="120" cy="83" r="2.5" fill="#FFFFFF" opacity="0.7" />
                  </g>
                )}
              </svg>
              <p className="font-extrabold text-sm text-[#241C47]">{tv.title}</p>
              <p className="text-xs text-[#58507A] leading-snug">{tv.detail}</p>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={saveComparison}
                disabled={!hasMutated}
                className="wb-btn flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-[#2FA8FF] text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5"
              >
                <Save className="w-4 h-4" />
                {recordedCount > 0 ? `Recorded (${recordedCount})` : 'Save to Lab Log'}
              </button>
              <button
                type="button"
                onClick={() => speakText(`${tv.title}. ${tv.detail}`, true)}
                aria-label="Listen to trait explanation"
                className="min-w-[44px] min-h-[44px] rounded-xl border-2 border-[#241C47] bg-[#FFD23F] flex items-center justify-center shrink-0"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={!hasMutated && !teacherUnlocked}
              onClick={() => goStep(4)}
              className="wb-btn w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#D91C79] text-white font-extrabold text-base"
            >
              {hasMutated || teacherUnlocked
                ? 'Next: Check Your Understanding'
                : 'Mutate at least 1 base above to continue'}
            </button>
          </div>
        </div>
      )}

      {/* STAGE 4: EVALUATE QUIZ */}
      {step === 4 && (
        <div className="wb-card rounded-3xl p-4 sm:p-5">
          <QuizPanel
            questions={session.quiz}
            sessionNumber={3}
            onCheer={onCheer}
            onComplete={() => {
              playCelebrationSfx();
              onSessionComplete(3);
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
          <h2 className="text-2xl font-extrabold text-[#241C47]">Session 3 Complete!</h2>
          <p className="text-sm text-[#58507A] max-w-md mx-auto">
            You traced DNA → mRNA → Protein → Visible Trait and tested real codon mutations! Session 4: DNA Replication Lab is now unlocked.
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
