import { useQuizChoices } from '../hooks/useQuizChoices';
import './sheets.css';
import React, { useState } from 'react';
import { CheckCircle2, HelpCircle, RotateCcw, Volume2, X } from 'lucide-react';
import type { QuizQuestion } from '../lib/curriculum';
import { playErrorSfx, playSuccessSfx, speakText } from '../lib/audio';

/* ---------- Friendly Wobble Mascot Toast ---------- */
export const WobbleCompanion: React.FC<{ message: string | null }> = ({ message }) => {
  if (!message) return null;
  return (
    <div
      className="fixed right-3 bottom-[74px] lg:bottom-5 z-30 flex items-end gap-2 pointer-events-none animate-wb-pop"
      aria-live="polite"
    >
      <div className="bg-white border border-[#d4d1df] rounded-2xl px-3 py-1.5 text-xs font-bold text-[#241C47] max-w-[190px]">
        {message}
      </div>
      <svg viewBox="0 0 100 100" className="w-11 h-11 shrink-0" aria-hidden="true">
        <path
          d="M50 8C75 8 92 28 90 54 88 78 70 92 50 92 28 92 10 78 10 54 8 28 25 8 50 8Z"
          fill="#FFD23F"
          stroke="#241C47"
          strokeWidth="5"
        />
        <ellipse cx="36" cy="46" rx="6" ry="8" fill="#241C47" />
        <ellipse cx="64" cy="46" rx="6" ry="8" fill="#241C47" />
        <path
          d="M38 64Q50 76 62 64"
          fill="none"
          stroke="#241C47"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <circle cx="25" cy="60" r="6" fill="#FF4FA3" opacity="0.6" />
        <circle cx="75" cy="60" r="6" fill="#FF4FA3" opacity="0.6" />
      </svg>
    </div>
  );
};


const colors = ['#FF4FA3', '#FFD23F', '#2FA8FF', '#22C58B', '#7C5CFF'];
export function ConfettiBurst({burstKey}:{burstKey:number}) {
  const [finished,setFinished]=useState(0);
  React.useEffect(()=>{
    if (!burstKey) return;
    const timer=window.setTimeout(()=>setFinished(burstKey),1650);
    return ()=>window.clearTimeout(timer);
  },[burstKey]);
  if (!burstKey || finished===burstKey) return null;
  return <div key={burstKey} className="wb-burst" aria-hidden="true">
    {Array.from({length:36},(_,i)=>{
      const side=i%2===0?1:-1;
      return <span key={i} style={{
        left:side===1?'0%':'100%',
        backgroundColor:colors[i%colors.length],
        borderRadius:i%4===0?'50%':'2px',
        '--travel':side*(5+(i*11)%41)+'vw',
        '--rise':-(10+(i*17)%37)+'svh',
        '--turn':side*(260+i*13)+'deg',
        animationDelay:(i*43)%190+'ms'
      } as React.CSSProperties}/>;
    })}
  </div>;
}

/* ---------- Session 4-Stage 7E Segmented Stepper (Hook → Lab → Apply → Check) ---------- */
export const SessionStepper: React.FC<{
  labels: [string, string, string, string];
  currentStep: 1 | 2 | 3 | 4 | 5;
  maxReachedStep: number;
  teacherUnlocked: boolean;
  onSelectStep: (s: 1 | 2 | 3 | 4) => void;
}> = ({ labels, currentStep, maxReachedStep, teacherUnlocked, onSelectStep }) => {
  return (
    <div
      className="grid grid-cols-4 gap-1 bg-[#EDE9FE] p-1 rounded-2xl border border-[#d4d1df]"
      role="tablist"
      aria-label="Lesson stages"
    >
      {labels.map((label, idx) => {
        const stepNum = (idx + 1) as 1 | 2 | 3 | 4;
        const active = currentStep === stepNum || (currentStep === 5 && stepNum === 4);
        const completed = currentStep > stepNum || maxReachedStep > stepNum;
        const reachable = teacherUnlocked || stepNum <= maxReachedStep;
        return (
          <button
            key={label}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={!reachable}
            onClick={() => onSelectStep(stepNum)}
            className={`min-h-[44px] px-0.5 sm:px-2 py-1.5 rounded-xl text-[11px] sm:text-xs font-extrabold leading-tight transition-colors flex items-center justify-center gap-1 ${
              active
                ? 'bg-[#FFD23F] text-[#241C47] border border-[#d4d1df]'
                : completed
                ? 'bg-white/85 text-[#0F8F55] border border-[#22C58B] hover:bg-white'
                : reachable
                ? 'text-[#241C47] hover:bg-white/70'
                : 'text-[#58507A]/55 cursor-not-allowed'
            }`}
          >
            {completed && !active && <CheckCircle2 className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />}
            <span className="text-balance">{label}</span>
          </button>
        );
      })}
    </div>
  );
};

/* ---------- Reusable Practice Check Quiz ---------- */
export const QuizPanel: React.FC<{
  questions: QuizQuestion[];
  sessionNumber: number;
  onCheer: (msg: string) => void;
  onComplete: () => void;
}> = ({ questions: source, sessionNumber, onCheer, onComplete }) => {
  const { questions, reshuffle } = useQuizChoices(source, sessionNumber);
  const [solved, setSolved] = useState<Record<number, boolean>>({});
  const [wrongOpt, setWrongOpt] = useState<Record<number, number | null>>({});
  const [feedback, setFeedback] = useState<Record<number, { ok: boolean; text: string }>>({});
  const [streak, setStreak] = useState(0);

  const solvedCount = Object.keys(solved).length;
  const allDone = solvedCount >= questions.length;

  const choose = (qi: number, oi: number) => {
    if (solved[qi]) return;
    const item = questions[qi];
    if (oi === item.answerIndex) {
      playSuccessSfx();
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setSolved((prev) => ({ ...prev, [qi]: true }));
      setWrongOpt((prev) => ({ ...prev, [qi]: null }));
      setFeedback((prev) => ({ ...prev, [qi]: { ok: true, text: item.explanation } }));
      onCheer(nextStreak >= 3 ? `${nextStreak}x Streak! Unstoppable!` : 'Spot on!');
    } else {
      playErrorSfx();
      setStreak(0);
      setWrongOpt((prev) => ({ ...prev, [qi]: oi }));
      setFeedback((prev) => ({ ...prev, [qi]: { ok: false, text: `Hint: ${item.hint}` } }));
      onCheer('Check the hint and retry!');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-[#241C47]">
            Stage 4: Check Your Understanding
          </h2>
          <p className="text-sm text-[#58507A]">
            Practice check aligned to your Grade 9 lesson log — retry any question freely offline.
          </p>
        </div>
        <div className="flex items-center gap-3 text-sm font-extrabold font-mono tabular-nums text-[#241C47]">
          {streak >= 2 && (
            <span className="text-[#D91C79]">{streak}x streak</span>
          )}
          <span>{solvedCount} / {questions.length} correct</span>
        </div>
      </div>

      <div className="space-y-4">
        {questions.map((q, qi) => {
          const isSolved = !!solved[qi];
          const fb = feedback[qi];
          return (
            <div
              key={qi}
              className="bg-white border border-[#d4d1df] rounded-2xl p-4 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="font-bold text-[15px] text-[#241C47] leading-snug">
                  {qi + 1}. {q.prompt}
                </p>
                <button
                  type="button"
                  onClick={() => speakText(q.prompt, true)}
                  aria-label={`Read question ${qi + 1} aloud`}
                  className="min-w-[40px] min-h-[40px] rounded-xl border border-[#d4d1df] flex items-center justify-center bg-[#FAF9FF] hover:bg-[#FFD23F] shrink-0"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2">
                {q.options.map((opt, oi) => {
                  const isCorrectChoice = isSolved && oi === q.answerIndex;
                  const isWrongChoice = wrongOpt[qi] === oi;
                  return (
                    <button
                      key={oi}
                      type="button"
                      onClick={() => choose(qi, oi)}
                      className={`min-h-[46px] w-full text-left px-3.5 py-2.5 rounded-xl border-2 font-semibold text-sm transition-transform active:scale-[0.99] flex items-center justify-between gap-2 ${
                        isCorrectChoice
                          ? 'bg-[#DCFCE7] border-[#0F8F55] text-[#14532D]'
                          : isWrongChoice
                          ? 'bg-[#FFE4EC] border-[#D4235F] text-[#881337] animate-wb-shake'
                          : 'bg-[#FAF9FF] border-[#241C47] text-[#241C47] hover:bg-[#EEF6FF]'
                      }`}
                    >
                      <span>{opt}</span>
                      {isCorrectChoice && <CheckCircle2 className="w-5 h-5 text-[#0F8F55] shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {fb && (
                <p
                  className={`text-sm font-semibold flex items-start gap-1.5 pt-1 ${
                    fb.ok ? 'text-[#0F8F55]' : 'text-[#D4235F]'
                  }`}
                >
                  {fb.ok ? (
                    <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                  ) : (
                    <HelpCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  )}
                  <span>{fb.text}</span>
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button
          type="button"
          disabled={!allDone}
          onClick={onComplete}
          className="wb-btn flex-1 min-h-[48px] px-5 py-3 rounded-2xl bg-[#D91C79] text-white font-extrabold text-base whitespace-nowrap"
        >
          {allDone
            ? `Complete Session ${sessionNumber}`
            : `Answer all ${questions.length} items to finish`}
        </button>
        {solvedCount > 0 && !allDone && (
          <button
            type="button"
            onClick={() => {
              reshuffle();
              setSolved({});
              setWrongOpt({});
              setFeedback({});
              setStreak(0);
            }}
            className="wb-btn min-h-[48px] px-4 py-3 rounded-2xl bg-white text-[#241C47] font-bold text-sm flex items-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
        )}
      </div>
    </div>
  );
};

/* ---------- Mobile Slide-Up Bottom Sheet / Desktop Modal ---------- */
export const BottomSheet: React.FC<{
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ open, title, subtitle, onClose, children }) => {
  const ref = React.useRef<HTMLDialogElement>(null);
  React.useLayoutEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [open]);

  if (!open) return null;
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className="tool-sheet"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="sheet-panel">
        <div className="sheet-heading">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label={'Close ' + title}>
            <X size={18} />
          </button>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </dialog>
  );
};
