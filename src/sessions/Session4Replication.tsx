import React, { useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  RotateCcw,
  Sparkles,
  Volume2,
} from 'lucide-react';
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

type EnzymeId = 'topo' | 'helicase' | 'primase' | 'polymerase' | 'ligase';
type PollChoice = 'Agree' | 'Disagree' | 'Unsure';

interface EnzymeDef {
  id: EnzymeId;
  name: string;
  stage: 'Unzip' | 'Build' | 'Seal';
  order: number;
  color: string;
  role: string;
  spotX: number;
  spotY: number;
}

const ENZYMES: EnzymeDef[] = [
  {
    id: 'topo',
    name: 'Topoisomerase',
    stage: 'Unzip',
    order: 1,
    color: '#2FA8FF',
    role: 'Relieves twisting tension ahead of the replication fork so the double helix does not tangle.',
    spotX: 82,
    spotY: 130,
  },
  {
    id: 'helicase',
    name: 'Helicase',
    stage: 'Unzip',
    order: 2,
    color: '#0D9488',
    role: 'Unwinds the double helix and breaks hydrogen bonds between A=T and C≡G to open the Y-fork.',
    spotX: 196,
    spotY: 130,
  },
  {
    id: 'primase',
    name: 'Primase',
    stage: 'Build',
    order: 3,
    color: '#FF8A2B',
    role: 'Lays down short RNA primers to mark exact starting points on both template strands.',
    spotX: 306,
    spotY: 74,
  },
  {
    id: 'polymerase',
    name: 'DNA Polymerase',
    stage: 'Build',
    order: 4,
    color: '#7C5CFF',
    role: 'Adds complementary DNA bases 5′→3′ — continuously on the Leading strand and in Okazaki fragments on the Lagging strand.',
    spotX: 392,
    spotY: 186,
  },
  {
    id: 'ligase',
    name: 'DNA Ligase',
    stage: 'Seal',
    order: 5,
    color: '#FF4FA3',
    role: 'Glues Okazaki fragments together into a smooth, sealed backbone — completing two semi-conservative DNA molecules!',
    spotX: 486,
    spotY: 186,
  },
];

const LEADING_TEMPLATE: DnaBase[] = ['A', 'T', 'G', 'C', 'C', 'A'];
const LAGGING_TEMPLATE: DnaBase[] = ['T', 'A', 'C', 'G', 'G', 'T'];
const BASE_CHOICES: DnaBase[] = ['A', 'T', 'C', 'G'];

export const Session4Replication: React.FC<SessionComponentProps> = ({
  session,
  teacherUnlocked,
  narrationOn,
  onCheer,
  onAddLabEntry,
  onSessionComplete,
  onBackToHub,
}) => {
  // Stage 1: Contributors Poll Hook | Stage 2: High-Detail Replication Fork | Stage 3: Build 5'->3' Strands | Stage 4: 6-Item PDF Quiz | Stage 5: Done + Poll Revisit
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [maxStep, setMaxStep] = useState(1);

  // Stage 1 Hook (PDF Activity 1 & Activity 2)
  const [initialPoll, setInitialPoll] = useState<PollChoice | null>(null);
  const [growthAnswered, setGrowthAnswered] = useState<boolean>(false);
  const [growthFeedback, setGrowthFeedback] = useState<string>('');
  const [revisitPoll, setRevisitPoll] = useState<PollChoice | null>(null);

  // Stage 2 Fork Lab state
  const [docked, setDocked] = useState<EnzymeId[]>([]);
  const [selectedEnzyme, setSelectedEnzyme] = useState<EnzymeId | null>(null);
  const [forkMsg, setForkMsg] = useState<{ ok: boolean; text: string }>({
    ok: true,
    text: 'Select an enzyme from the dock below, then tap its glowing target spot on the DNA fork (Start with #1 Topoisomerase).',
  });

  // Stage 3 DNA Polymerase Builder state (Leading + Lagging Okazaki)
  const [strandMode, setStrandMode] = useState<'leading' | 'lagging'>('leading');
  const [builtLeading, setBuiltLeading] = useState<DnaBase[]>([]);
  const [builtLagging, setBuiltLagging] = useState<DnaBase[]>([]);
  const [buildMsg, setBuildMsg] = useState('Tap the matching complementary base (A↔T, C↔G) in the 5′ → 3′ direction!');

  const allDocked = docked.length >= ENZYMES.length;
  const activeTemplate = strandMode === 'leading' ? LEADING_TEMPLATE : LAGGING_TEMPLATE;
  const activeBuilt = strandMode === 'leading' ? builtLeading : builtLagging;
  const leadingComplete = builtLeading.length >= LEADING_TEMPLATE.length;
  const laggingComplete = builtLagging.length >= LAGGING_TEMPLATE.length;
  const builderReady = leadingComplete || laggingComplete;
  const currentStage = docked.length < 2 ? 'Unzip' : docked.length < 4 ? 'Build' : 'Seal';

  const handleSpotClick = (target: EnzymeDef) => {
    if (docked.includes(target.id)) return;
    const expectedOrder = docked.length + 1;

    if (!selectedEnzyme) {
      playErrorSfx();
      setForkMsg({ ok: false, text: 'Tap an enzyme button in the Enzyme Dock first, then tap its glowing ring on the fork.' });
      return;
    }

    const chosen = ENZYMES.find((e) => e.id === selectedEnzyme)!;
    if (chosen.id !== target.id) {
      playErrorSfx();
      setForkMsg({ ok: false, text: `${chosen.name} works at a different spot on the fork. Try its matching target ring!` });
      return;
    }

    if (chosen.order !== expectedOrder) {
      playErrorSfx();
      const needed = ENZYMES[expectedOrder - 1];
      setForkMsg({ ok: false, text: `Sequence matters! Step #${expectedOrder} (${needed.name}) must act before ${chosen.name}.` });
      return;
    }

    playSuccessSfx();
    const next = [...docked, chosen.id];
    setDocked(next);
    setSelectedEnzyme(null);
    setForkMsg({ ok: true, text: `${chosen.name} docked! ${chosen.role}` });
    onCheer(`${chosen.stage}: ${chosen.name}!`);
    if (narrationOn) speakText(`${chosen.name}. ${chosen.role}`);
  };

  const addBase = (choice: DnaBase) => {
    const idx = activeBuilt.length;
    if (idx >= activeTemplate.length) return;
    const needed = DNA_BASE_INFO[activeTemplate[idx]].pair;
    if (choice === needed) {
      playSuccessSfx();
      const next = [...activeBuilt, choice];
      if (strandMode === 'leading') setBuiltLeading(next);
      else setBuiltLagging(next);

      if (next.length === activeTemplate.length) {
        setBuildMsg(
          strandMode === 'leading'
            ? 'Leading strand synthesized continuously 5′→3′! Try switching to the Lagging strand (Okazaki fragments) too!'
            : 'Okazaki fragments synthesized 5′→3′ and sealed by Ligase! Both daughter helices are semi-conservative.',
        );
        onCheer(strandMode === 'leading' ? 'Leading Strand Complete!' : 'Okazaki Fragments Complete!');
      } else {
        setBuildMsg(`Snapped ${activeTemplate[idx]}–${choice} (${DNA_BASE_INFO[choice].hBonds} H-bonds)! Match #${next.length + 1}: ${activeTemplate[next.length]}.`);
      }
    } else {
      playErrorSfx();
      setBuildMsg(`Oops! Template base ${activeTemplate[idx]} pairs with ${needed}, not ${choice}.`);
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

      {/* STAGE 1: PDF ACTIVITY 1 ("DNA'S CONTRIBUTORS" POLL) + ACTIVITY 2 GROWTH PREDICTION */}
      {step === 1 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-6 wb-card rounded-3xl p-4 sm:p-5 space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold text-[#0F8F55]">Activity 1 · Opening Claim Poll</p>
                <h2 className="text-lg font-extrabold text-[#241C47]">DNA&apos;s Contributors</h2>
              </div>
              <ClipboardCheck className="w-6 h-6 text-[#0F8F55] shrink-0" />
            </div>
            <p className="text-sm font-bold text-[#241C47] bg-[#ECFDF5] border-2 border-[#241C47] rounded-2xl p-3.5">
              &ldquo;Every change in DNA changes an organism&apos;s trait.&rdquo;
            </p>
            <p className="text-xs text-[#58507A]">
              Cast your initial vote! We will revisit your answer at the end of the replication lab.
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(['Agree', 'Disagree', 'Unsure'] as PollChoice[]).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    playTapSfx();
                    setInitialPoll(opt);
                    onCheer(`Voted ${opt}!`);
                  }}
                  className={`min-h-[46px] rounded-2xl border-2 border-[#241C47] font-extrabold text-sm ${
                    initialPoll === opt
                      ? 'bg-[#FFD23F] text-[#241C47] shadow-[0_3px_0_#241C47]'
                      : 'bg-white hover:bg-[#FAF9FF]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
            {initialPoll && (
              <p className="text-xs font-bold text-[#0F8F55]">
                ✓ Prediction saved: {initialPoll}. Keep testing as you build DNA copies!
              </p>
            )}
          </div>

          <div className="lg:col-span-6 wb-card rounded-3xl p-4 sm:p-5 space-y-3.5">
            <p className="text-xs font-extrabold text-[#0369A1]">Activity 2 · Engage Scenario</p>
            <h2 className="text-lg font-extrabold text-[#241C47]">
              Why Must Cells Copy DNA Before Dividing?
            </h2>
            <p className="text-sm text-[#58507A]">
              Imagine your skin healing a small scratch or your body growing taller by making millions of new cells. What must happen to the DNA inside each cell first?
            </p>
            <div className="space-y-2">
              {[
                {
                  text: 'Split the DNA in half so each new cell only gets half the instructions',
                  ok: false,
                  reply: 'If cells split DNA in half without copying, new cells would lose half their genes!',
                },
                {
                  text: 'Make an exact duplicate of DNA so every new cell gets a complete instruction set',
                  ok: true,
                  reply: 'Exactly right! Cells perform DNA Replication before division so every daughter cell inherits complete genetic instructions.',
                },
              ].map((choice, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    if (choice.ok) {
                      playSuccessSfx();
                      setGrowthAnswered(true);
                      onCheer('Ready to Replicate!');
                    } else {
                      playErrorSfx();
                    }
                    setGrowthFeedback(choice.reply);
                  }}
                  className={`min-h-[48px] w-full text-left px-3.5 py-2.5 rounded-2xl border-2 font-bold text-xs sm:text-sm ${
                    choice.ok && growthAnswered
                      ? 'bg-[#DCFCE7] border-[#0F8F55] text-[#14532D]'
                      : 'bg-[#FAF9FF] border-[#241C47] hover:bg-[#EEF6FF]'
                  }`}
                >
                  {choice.text}
                </button>
              ))}
            </div>
            {growthFeedback && (
              <p className="text-xs font-bold text-[#241C47] bg-[#FAF9FF] border border-[#D4CDF0] rounded-xl p-3">
                {growthFeedback}
              </p>
            )}
            <button
              type="button"
              disabled={(!initialPoll || !growthAnswered) && !teacherUnlocked}
              onClick={() => goStep(2)}
              className="wb-btn w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#D91C79] text-white font-extrabold text-base"
            >
              {initialPoll && growthAnswered
                ? 'Launch DNA Replication Fork Lab'
                : 'Vote in Poll & Answer Growth Check to continue'}
            </button>
          </div>
        </div>
      )}

      {/* STAGE 2: HIGH-DETAIL ANIMATED MOLECULAR REPLICATION FORK */}
      {step === 2 && (
        <div className="wb-card rounded-3xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-extrabold text-[#0F8F55]">Explore · Activity 3: Unzip, Build, and Seal</p>
              <h2 className="text-lg sm:text-xl font-extrabold text-[#241C47]">
                Molecular Replication Fork · Stage: {currentStage}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-extrabold text-[#241C47]">
                {docked.length} / 5 docked
              </span>
              {docked.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setDocked([]);
                    setSelectedEnzyme(null);
                    setForkMsg({ ok: true, text: 'Fork reset! Start with #1 Topoisomerase ahead of the Y-fork.' });
                  }}
                  className="min-h-[36px] px-2.5 rounded-xl border-2 border-[#241C47] bg-white text-xs font-bold flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* High-Detail Sculpted Molecular Fork SVG */}
          <div className="bg-[#0F172A] border-2 border-[#241C47] rounded-2xl p-2 sm:p-3">
            <svg
              viewBox="0 0 560 275"
              className="w-full h-auto max-h-[300px]"
              role="img"
              aria-label="Detailed molecular DNA replication fork with sculpted enzyme docking spots"
            >
              {/* Stage headers */}
              <text x="112" y="20" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#7DD3FC">1. UNZIP</text>
              <text x="330" y="20" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#FDE047">2. BUILD (5&apos;→3&apos;)</text>
              <text x="495" y="20" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#F9A8D4">3. SEAL</text>

              {/* Original Parent Double Helix (Left stem — Indigo Template Strands) */}
              <path d="M 24 114 Q 58 92 92 114 T 162 114 T 196 130" fill="none" stroke="#818CF8" strokeWidth="7" strokeLinecap="round" />
              <path d="M 24 146 Q 58 168 92 146 T 162 146 T 196 130" fill="none" stroke="#6366F1" strokeWidth="7" strokeLinecap="round" />
              {/* Intact H-bond rungs on parent stem */}
              {[42, 64, 114, 138, 170].map((x, idx) => (
                <line key={idx} x1={x} y1="116" x2={x} y2="144" stroke="#38BDF8" strokeWidth="3" strokeDasharray="3 3" />
              ))}
              <text x="20" y="102" fontSize="10" fontWeight="900" fill="#C7D2FE">3&apos; Parent</text>
              <text x="20" y="168" fontSize="10" fontWeight="900" fill="#C7D2FE">5&apos; Parent</text>

              {/* Unzipped Leading Template (Upper Fork) */}
              <path d="M 196 130 C 242 66, 330 58, 530 58" fill="none" stroke="#818CF8" strokeWidth="8" strokeLinecap="round" />
              <text x="536" y="62" fontSize="10" fontWeight="900" fill="#C7D2FE">5&apos;</text>
              {/* Exposed base teeth along upper template */}
              {[256, 282, 308, 334, 360, 386, 412, 438, 464, 490].map((x, idx) => (
                <line key={idx} x1={x} y1="62" x2={x} y2="78" stroke={['#FFD23F', '#2FA8FF', '#FF4FA3', '#22C58B'][idx % 4]} strokeWidth="4" strokeLinecap="round" />
              ))}

              {/* Unzipped Lagging Template (Lower Fork) */}
              <path d="M 196 130 C 242 194, 330 212, 530 212" fill="none" stroke="#6366F1" strokeWidth="8" strokeLinecap="round" />
              <text x="536" y="216" fontSize="10" fontWeight="900" fill="#C7D2FE">3&apos;</text>
              {/* Exposed base teeth along lower template */}
              {[256, 282, 308, 334, 360, 386, 412, 438, 464, 490].map((x, idx) => (
                <line key={idx} x1={x} y1="208" x2={x} y2="192" stroke={['#2FA8FF', '#FFD23F', '#22C58B', '#FF4FA3'][idx % 4]} strokeWidth="4" strokeLinecap="round" />
              ))}

              {/* RNA Primers (appear when Primase docked) */}
              {docked.includes('primase') && (
                <g className="animate-wb-pop">
                  <rect x="292" y="80" width="44" height="9" rx="4" fill="#FF8A2B" stroke="#FEF08A" strokeWidth="1.5" />
                  <rect x="336" y="182" width="36" height="9" rx="4" fill="#FF8A2B" stroke="#FEF08A" strokeWidth="1.5" />
                  <rect x="444" y="182" width="36" height="9" rx="4" fill="#FF8A2B" stroke="#FEF08A" strokeWidth="1.5" />
                  <text x="314" y="102" textAnchor="middle" fontSize="9" fontWeight="900" fill="#FDBA74">RNA Primer</text>
                </g>
              )}

              {/* New Daughter Strands in Bright Emerald (appear when Polymerase docked) */}
              {docked.includes('polymerase') && (
                <g className="animate-wb-pop">
                  {/* Continuous Leading Daughter Strand (5' -> 3') */}
                  <line x1="252" y1="84" x2="514" y2="84" stroke="#22C58B" strokeWidth="8" strokeLinecap="round" />
                  <text x="395" y="104" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#4ADE80">
                    Leading Strand (Continuous 5&apos; → 3&apos;)
                  </text>

                  {/* Lagging Strand Okazaki Fragments (#1 and #2 with visible gap until Ligase seals) */}
                  <line x1="262" y1="186" x2="372" y2="186" stroke="#22C58B" strokeWidth="8" strokeLinecap="round" />
                  <line
                    x1={docked.includes('ligase') ? '372' : '392'}
                    y1="186"
                    x2="514"
                    y2="186"
                    stroke="#22C58B"
                    strokeWidth="8"
                    strokeLinecap="round"
                  />
                  {!docked.includes('ligase') && (
                    <text x="382" y="176" textAnchor="middle" fontSize="9" fontWeight="900" fill="#FDA4AF">NICK</text>
                  )}
                  <text x="316" y="232" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#86EFAC">Okazaki #1</text>
                  <text x="454" y="232" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#86EFAC">Okazaki #2</text>
                </g>
              )}

              {/* Ligase Sealed Glow */}
              {docked.includes('ligase') && (
                <g className="animate-wb-pop">
                  <rect x="364" y="178" width="38" height="16" rx="8" fill="#FF4FA3" fillOpacity="0.38" stroke="#FF4FA3" strokeWidth="2.5" />
                  <text x="280" y="260" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#86EFAC">
                    Semi-Conservative Complete: 2 Identical DNA Copies (1 Indigo Original + 1 Emerald New)!
                  </text>
                </g>
              )}

              {/* Interactive Sculpted Enzyme Target Spots */}
              {ENZYMES.map((ez) => {
                const isDone = docked.includes(ez.id);
                const isNext = !isDone && docked.length + 1 === ez.order;
                return (
                  <g
                    key={ez.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`Dock spot ${ez.order} for ${ez.name}`}
                    className="cursor-pointer"
                    onClick={() => handleSpotClick(ez)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSpotClick(ez);
                      }
                    }}
                  >
                    {isNext && (
                      <circle cx={ez.spotX} cy={ez.spotY} r="30" fill={ez.color} fillOpacity="0.22" stroke={ez.color} strokeWidth="2" strokeDasharray="5 4" />
                    )}
                    {/* Distinct sculpted silhouette per enzyme when docked */}
                    {isDone && ez.id === 'helicase' ? (
                      <polygon
                        points={`${ez.spotX - 24},${ez.spotY} ${ez.spotX - 10},${ez.spotY - 22} ${ez.spotX + 18},${ez.spotY - 22} ${ez.spotX + 26},${ez.spotY} ${ez.spotX + 18},${ez.spotY + 22} ${ez.spotX - 10},${ez.spotY + 22}`}
                        fill={ez.color}
                        stroke="#FFFFFF"
                        strokeWidth="2.5"
                      />
                    ) : (
                      <circle
                        cx={ez.spotX}
                        cy={ez.spotY}
                        r={isDone ? 22 : 21}
                        fill={isDone ? ez.color : '#1E293B'}
                        stroke={isDone ? '#FFFFFF' : isNext ? '#FFD23F' : '#64748B'}
                        strokeWidth="3"
                        strokeDasharray={isDone ? undefined : '5 3'}
                      />
                    )}
                    <text
                      x={ez.spotX}
                      y={ez.spotY + 5}
                      textAnchor="middle"
                      fontSize="13"
                      fontWeight="900"
                      fill="#FFFFFF"
                    >
                      {isDone ? '✓' : ez.order}
                    </text>
                    <text
                      x={ez.spotX}
                      y={ez.spotY + 37}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="900"
                      fill="#E2E8F0"
                    >
                      {isDone ? ez.name : `Spot ${ez.order}`}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div
            className={`rounded-2xl p-3.5 border-2 font-bold text-sm flex items-start justify-between gap-2 ${
              forkMsg.ok
                ? 'bg-[#FAF9FF] border-[#241C47] text-[#241C47]'
                : 'bg-[#FFE4EC] border-[#D4235F] text-[#881337]'
            }`}
          >
            <span>{forkMsg.text}</span>
            <button
              type="button"
              onClick={() => speakText(forkMsg.text, true)}
              aria-label="Read enzyme feedback"
              className="min-w-[40px] min-h-[40px] rounded-xl border-2 border-[#241C47] bg-[#FFD23F] flex items-center justify-center shrink-0"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </div>

          {/* Enzyme Dock */}
          <div>
            <p className="text-xs font-extrabold text-[#241C47] mb-2">
              Enzyme Dock (select an enzyme, then tap its numbered target on the fork):
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {ENZYMES.map((ez) => {
                const isDone = docked.includes(ez.id);
                const isSel = selectedEnzyme === ez.id;
                return (
                  <button
                    key={ez.id}
                    type="button"
                    disabled={isDone}
                    onClick={() => {
                      playTapSfx();
                      setSelectedEnzyme(ez.id);
                      setForkMsg({
                        ok: true,
                        text: `${ez.name} selected (${ez.stage} stage). Now tap Spot #${ez.order} on the replication fork!`,
                      });
                    }}
                    className={`min-h-[52px] px-2.5 py-2 rounded-2xl border-2 border-[#241C47] font-extrabold text-xs text-center flex flex-col items-center justify-center gap-0.5 ${
                      isDone
                        ? 'bg-[#DCFCE7] text-[#14532D] opacity-65'
                        : isSel
                        ? 'bg-[#FFD23F] text-[#241C47] shadow-[0_3px_0_#241C47]'
                        : 'bg-white hover:bg-[#EEF6FF]'
                    }`}
                  >
                    <span className="flex items-center gap-1">
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-[#241C47] shrink-0"
                        style={{ backgroundColor: ez.color }}
                      />
                      {ez.name}
                    </span>
                    <span className="text-[10px] font-bold text-[#58507A]">
                      {isDone ? 'Docked ✓' : ez.stage}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            disabled={!allDocked && !teacherUnlocked}
            onClick={() => goStep(3)}
            className="wb-btn w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#D91C79] text-white font-extrabold text-base"
          >
            {allDocked || teacherUnlocked
              ? 'Next: Be the DNA Polymerase (5′→3′)'
              : `Dock all 5 enzymes (${docked.length}/5) to continue`}
          </button>
        </div>
      )}

      {/* STAGE 3: BE THE DNA POLYMERASE (LEADING & LAGGING 5'->3' BUILDER) */}
      {step === 3 && (
        <div className="wb-card rounded-3xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-extrabold text-[#7C5CFF]">Elaborate · Complementary Base Pairing</p>
              <h2 className="text-lg sm:text-xl font-extrabold text-[#241C47]">
                Be the DNA Polymerase (5′ → 3′)
              </h2>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => {
                  playTapSfx();
                  setStrandMode('leading');
                }}
                className={`min-h-[38px] px-3 rounded-xl border-2 text-xs font-extrabold ${
                  strandMode === 'leading'
                    ? 'bg-[#FFD23F] border-[#241C47] text-[#241C47]'
                    : 'bg-white border-[#D4CDF0] text-[#58507A]'
                }`}
              >
                Leading {leadingComplete ? '✓' : ''}
              </button>
              <button
                type="button"
                onClick={() => {
                  playTapSfx();
                  setStrandMode('lagging');
                }}
                className={`min-h-[38px] px-3 rounded-xl border-2 text-xs font-extrabold ${
                  strandMode === 'lagging'
                    ? 'bg-[#FFD23F] border-[#241C47] text-[#241C47]'
                    : 'bg-white border-[#D4CDF0] text-[#58507A]'
                }`}
              >
                Lagging (Okazaki) {laggingComplete ? '✓' : ''}
              </button>
            </div>
          </div>

          {/* Template vs Newly Synthesized Strand */}
          <div className="rounded-2xl bg-[#EEF6FF] border-2 border-[#241C47] p-4 space-y-3">
            <div>
              <p className="text-[11px] font-extrabold text-[#58507A] mb-1">
                {strandMode === 'leading'
                  ? 'Original Template Strand (3′ → 5′)'
                  : 'Lagging Template Segment (3′ → 5′ · Okazaki Fragment)'}
              </p>
              <div className="grid grid-cols-6 gap-1.5">
                {activeTemplate.map((b, i) => (
                  <div
                    key={i}
                    className={`min-h-[46px] rounded-xl border-2 flex items-center justify-center font-mono font-extrabold text-base ${
                      i === activeBuilt.length ? 'border-[#D91C79] ring-2 ring-[#FFD23F]' : 'border-[#241C47]'
                    }`}
                    style={{ backgroundColor: DNA_BASE_INFO[b].color }}
                  >
                    {b}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <p className="text-[11px] font-extrabold text-[#0F8F55] mb-1">
                New Daughter Strand (Built 5′ → 3′)
              </p>
              <div className="grid grid-cols-6 gap-1.5">
                {activeTemplate.map((_, i) => {
                  const placedBase = activeBuilt[i];
                  return (
                    <div
                      key={i}
                      className={`min-h-[46px] rounded-xl border-2 flex items-center justify-center font-mono font-extrabold text-base ${
                        placedBase
                          ? 'border-[#0F8F55] bg-[#DCFCE7] text-[#14532D]'
                          : 'border-dashed border-[#A599D6] bg-white text-[#94A3B8]'
                      }`}
                    >
                      {placedBase ?? '?'}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <p className="text-sm font-bold text-[#241C47] bg-[#FAF9FF] border-2 border-[#241C47] rounded-2xl p-3">
            {buildMsg}
          </p>

          <div className="grid grid-cols-4 gap-2">
            {BASE_CHOICES.map((b) => (
              <button
                key={b}
                type="button"
                disabled={activeBuilt.length >= activeTemplate.length}
                onClick={() => addBase(b)}
                className="wb-btn min-h-[52px] rounded-2xl font-mono font-extrabold text-lg text-[#241C47]"
                style={{ backgroundColor: DNA_BASE_INFO[b].color }}
              >
                {b}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={!builderReady && !teacherUnlocked}
            onClick={() => goStep(4)}
            className="wb-btn w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#D91C79] text-white font-extrabold text-base"
          >
            {builderReady || teacherUnlocked
              ? 'Next: Check Your Understanding (6 Items)'
              : `Pair all 6 bases (${activeBuilt.length}/6) to continue`}
          </button>
        </div>
      )}

      {/* STAGE 4: EVALUATE 6-ITEM PDF QUIZ */}
      {step === 4 && (
        <div className="wb-card rounded-3xl p-4 sm:p-5">
          <QuizPanel
            questions={session.quiz}
            sessionNumber={4}
            onCheer={onCheer}
            onComplete={() => {
              playCelebrationSfx();
              onSessionComplete(4);
              setStep(5);
            }}
          />
        </div>
      )}

      {/* STAGE 5: COMPLETION + PDF ACTIVITY 1 POLL REVISIT */}
      {step === 5 && (
        <div className="wb-card rounded-3xl p-5 sm:p-6 space-y-4 animate-wb-pop">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#22C58B] border-2 border-[#241C47] mx-auto">
              <Sparkles className="w-7 h-7 text-white" />
            </div>
            <h2 className="text-2xl font-extrabold text-[#241C47]">Session 4 Complete!</h2>
            <p className="text-sm text-[#58507A] max-w-md mx-auto">
              You mastered Unzip, Build, and Seal and synthesized semi-conservative DNA copies! Session 5: Types of Point Mutations is now unlocked.
            </p>
          </div>

          {/* Revisit Opening Claim (exact PDF p. 22 reflection!) */}
          <div className="rounded-2xl bg-[#FAF9FF] border-2 border-[#241C47] p-4 max-w-lg mx-auto space-y-2.5">
            <p className="text-xs font-extrabold text-[#0369A1]">
              Revisit Your Opening Poll {initialPoll ? `(You started with: ${initialPoll})` : ''}
            </p>
            <p className="text-sm font-bold text-[#241C47]">
              &ldquo;Every change in DNA changes an organism&apos;s trait.&rdquo; — What do you think now?
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(['Agree', 'Disagree', 'Unsure'] as PollChoice[]).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    playTapSfx();
                    setRevisitPoll(opt);
                    onAddLabEntry({
                      sessionId: 4,
                      sessionTitle: session.title,
                      title: 'Replication Claim Revisit',
                      traitOrEffect: `Initial vote: ${initialPoll ?? 'Skipped'} → Final vote: ${opt}. (Silent mutations can change DNA without changing the amino acid or trait!)`,
                    });
                  }}
                  className={`min-h-[42px] rounded-xl border-2 border-[#241C47] font-extrabold text-xs ${
                    revisitPoll === opt ? 'bg-[#FFD23F]' : 'bg-white'
                  }`}
                >
                  {revisitPoll === opt ? `✓ ${opt}` : opt}
                </button>
              ))}
            </div>
            {revisitPoll && (
              <p className="text-xs font-semibold text-[#0F8F55]">
                Key takeaway: <strong>Disagree</strong> — some DNA changes are silent and keep the same amino acid, while others do alter proteins and traits!
              </p>
            )}
          </div>

          <div className="text-center">
            <button
              type="button"
              onClick={onBackToHub}
              className="wb-btn min-h-[48px] px-6 py-3 rounded-2xl bg-[#D91C79] text-white font-extrabold text-base"
            >
              Back to Sessions
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
