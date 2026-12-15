import { GrowingTextarea } from './GrowingTextarea';
import { useQuizChoices } from '../hooks/useQuizChoices';
import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Trophy } from 'lucide-react';
import { LessonVoice, type Voice } from './LessonVoice';
import { playSuccessSfx, playErrorSfx } from '../lib/audio';
import type { SessionComponentProps } from '../sessions/types';

export function useGuidedCheck(
  { session, checkpoint, onCheckpoint, narrationOn, onSessionComplete, onBackToHub }: SessionComponentProps,
  voice: Voice,
  step: number,
  setStep: (step: 5) => void,
  go: (step: 0 | 1 | 2 | 3 | 4) => void,
  extension?: React.ReactNode,
  illustrate?: (prompt: string) => { visual: React.ReactNode; caption: string } | undefined,
) {
  const [index, setIndex] = useState(checkpoint?.question ?? 0);
  const [wrong, setWrong] = useState<number | null>(null);
  const [missed, setMissed] = useState<number[]>(checkpoint?.missed ?? []);
  const restoring = useRef(checkpoint?.step ?? 0);

  // Use each lesson's normal navigation to initialize its activity and narration.
  useLayoutEffect(() => {
    if (!checkpoint || step === 5) return;
    if (restoring.current && step === 0) {
      go(restoring.current);
      return;
    }
    restoring.current = 0;
    if (checkpoint.step !== step || checkpoint.question !== index || checkpoint.missed !== missed) {
      onCheckpoint({
        step: step as typeof checkpoint.step,
        unlocked: Math.max(checkpoint.unlocked, step),
        question: index, missed, open: true,
      });
    }
  }, [checkpoint, step, index, missed, onCheckpoint, go]);
  const [correct, setCorrect] = useState(false);
  const written = session.id === 3 || session.id === 4;
  const [draft, setDraft] = useState('');
  const [revealed, setRevealed] = useState(false);
  const { questions, reshuffle } = useQuizChoices(session.quiz, session.id, step === 4);
  const question = questions[index];
  const total = questions.length;
  const score = total - missed.length;
  const readQuestion = (i: number) => questions[i].prompt;
  function choose(i: number) {
    if (correct) return;
    if (i === question.answerIndex) {
      setWrong(null);
      setCorrect(true);
      playSuccessSfx();
      voice.read('Correct! ' + question.explanation);
    } else {
      setWrong(i);
      setMissed((prev) => (prev.includes(index) ? prev : [...prev, index]));
      playErrorSfx();
      voice.read('Try again. ' + question.hint);
    }
  }
  function advance() {
    if (!correct) return;
    setDraft('');
    setRevealed(false);
    window.scrollTo(0, 0);
    if (index + 1 < total) {
      setIndex(index + 1);
      setCorrect(false);
      voice.read(readQuestion(index + 1));
    } else {
      onSessionComplete(session.id);
      setStep(5);
      setIndex(0);
      setCorrect(false);
      setWrong(null);
      voice.read('Session complete! ' + session.thinkPrompt);
    }
  }
  const illustration = step === 4 ? illustrate?.(question.prompt) : undefined;
  const guide = (
    <LessonVoice
      voice={
        illustration && !correct && wrong === null
          ? { ...voice, caption: illustration.caption }
          : voice
      }
      on={narrationOn}
    />
  );

  return {
    prompt: correct ? question.explanation : wrong !== null ? question.hint : readQuestion(index),
    resetScore: () => {
      setMissed([]);
      reshuffle();
    },
    content: (
      <>
        {step === 4 && (
          <section className="lesson-panel lesson-check max-w-2xl mx-auto">
            <div className="lesson-heading">
              <h2>
                {question.matching
                  ? 'Match It Up!'
                  : written
                    ? session.id === 3
                      ? 'Fill in the blank'
                      : 'Short answer'
                    : 'Knowledge check'}
              </h2>
              <span>
                {index + 1} of {total}
              </span>
            </div>
            <progress
              aria-label="Questions solved"
              className="w-full accent-[#7651db] h-2"
              max={total}
              value={index + Number(correct)}
            />
            {illustration?.visual}
            {!illustration && (correct || wrong !== null) && (
              <h3 className="font-bold">{question.prompt}</h3>
            )}
            {question.matching && <p>Match each description to a letter. Use each term once.</p>}
            {guide}
            {written && !revealed && (
              <>
                <label className="text-sm font-semibold">
                  {session.id === 3
                    ? 'Complete the sentence here or on paper.'
                    : 'Write your answer here or on a quarter sheet of paper.'}
                  <GrowingTextarea
                    className="mt-2 w-full rounded-xl border border-purple-300 p-3 text-base font-normal"
                    rows={3}
                    maxLength={400}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="My answer…"
                  />
                </label>
                <button className="lesson-next" onClick={() => setRevealed(true)}>
                  {draft.trim() ? 'Compare my answer' : 'I wrote it on paper'} <ArrowRight />
                </button>
              </>
            )}
            {written && revealed && (
              <>
                {draft.trim() && <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">My answer · {draft.trim()}</p>}
                {!correct && (
                  <p>
                    Compare your answer and select the best match. Only your selection is scored.
                  </p>
                )}
              </>
            )}
            {(!written || revealed) && (
              <div className="lesson-choices single">
                {question.options.map((opt, i) => (
                  <button
                    key={i}
                    disabled={
                      correct ||
                      (question.matching &&
                        questions.slice(0, index).some((q) => q.answerIndex === i))
                    }
                    data-result={
                      correct && i === question.answerIndex
                        ? 'correct'
                        : wrong === i
                          ? 'wrong'
                          : undefined
                    }
                    onClick={() => choose(i)}
                  >
                    <b>{'ABCDE'[i]}</b>
                    {opt}
                    {correct && i === question.answerIndex && <CheckCircle2 size={18} />}
                  </button>
                ))}
              </div>
            )}
            {correct && (
              <button className="lesson-next" onClick={advance}>
                {index + 1 === total ? 'Finish session' : 'Next question'} <ArrowRight />
              </button>
            )}
          </section>
        )}
        {step === 5 && (
          <section className="lesson-panel lesson-complete max-w-xl mx-auto text-center">
            <div className="lesson-medal">
              <Trophy size={32} />
            </div>
            <h2>Session {session.id} complete!</h2>
            <p className="font-bold">
              {total} of {total} correct · {score} on the first try
            </p>
            {guide}
            {session.id === 8 ? (
              <p className="font-bold text-[#5138ad]">
                You’ve reached the end of all eight sessions.
              </p>
            ) : (
              <p className="text-sm">
                Session {session.id + 1} is unlocked.{' '}
                {
                  [
                    'Explore how DNA, genes and chromosomes fit together.',
                    'Next, see how cells use DNA instructions to make proteins.',
                    'Next, explore how cells copy DNA before dividing.',
                    'Next, explore what happens when a DNA base changes.',
                    'Next, explore chromosome changes and the causes of mutations.',
                    'Next, explore when a mutation can be beneficial.',
                    'Next, compare harmful and neutral effects of mutations.',
                  ][session.id - 1]
                }
              </p>
            )}
            {extension}
            <button className="lesson-next" onClick={onBackToHub}>
              Back to sessions <ArrowRight />
            </button>
          </section>
        )}
      </>
    ),
  };
}
