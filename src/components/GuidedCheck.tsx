import { useActivity, stringValue } from '../hooks/useActivity';
import { useQuizChoices } from '../hooks/useQuizChoices';
import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Trophy } from 'lucide-react';
import { LessonVoice, type Voice } from './LessonVoice';
import { playSuccessSfx, playErrorSfx } from '../lib/audio';
import type { SessionComponentProps } from '../sessions/types';

const cheerPhrases = ['Spot on!', 'Nice work!', 'Great answer!', 'Awesome!'];

export function useGuidedCheck(
  {
    session,
    checkpoint,
    onCheckpoint,
    narrationOn,
    onCheer,
    onSessionComplete,
    onBackToHub,
  }: SessionComponentProps,
  voice: Voice,
  step: number,
  setStep: (step: 3) => void,
  go: (step: 0 | 1 | 2) => void,
  extension?: React.ReactNode,
  illustrate?: (prompt: string) => { visual: React.ReactNode; caption: string } | undefined,
) {
  const [index, setIndex] = useState(checkpoint?.question ?? 0);
  const [answer, setAnswer] = useActivity('quizAnswer', '', stringValue);
  const { questions, reshuffle } = useQuizChoices(session.quiz, session.id, step === 2);
  const question = questions[index];
  const selected = question.options.indexOf(answer);
  const correct = selected === question.answerIndex;
  const wrong = !correct && selected >= 0 ? selected : null;
  const [missed, setMissed] = useState<number[]>(checkpoint?.missed ?? []);
  const restoring = useRef(checkpoint?.step ?? 0);

  // Use each lesson's normal navigation to initialize its activity and narration.
  useLayoutEffect(() => {
    if (!checkpoint || step === 3) return;
    if (restoring.current && step === 0) {
      go(restoring.current);
      return;
    }
    restoring.current = 0;
    if (checkpoint.step !== step || checkpoint.question !== index || checkpoint.missed !== missed) {
      onCheckpoint({
        step: step as typeof checkpoint.step,
        unlocked: Math.max(checkpoint.unlocked, step),
        question: index,
        missed,
        open: true,
      });
    }
  }, [checkpoint, step, index, missed, onCheckpoint, go]);

  const heading = useRef<HTMLHeadingElement>(null);
  const advanceButton = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (step === 2 && correct) advanceButton.current?.focus({ preventScroll: true });
    else heading.current?.focus({ preventScroll: true });
  }, [step, index, correct]);
  const total = questions.length;
  const score = total - missed.length;
  const readQuestion = (i: number) => questions[i].prompt;

  function choose(i: number) {
    if (correct) return;
    setAnswer(question.options[i]);
    if (i === question.answerIndex) {
      playSuccessSfx();
      onCheer(cheerPhrases[index % cheerPhrases.length]);
      voice.read('Correct! ' + question.explanation);
    } else {
      setMissed((prev) => (prev.includes(index) ? prev : [...prev, index]));
      playErrorSfx();
      onCheer('Check the hint and retry!');
      voice.read('Try again. ' + question.hint);
    }
  }

  function advance() {
    if (!correct) return;
    window.scrollTo(0, 0);
    if (index + 1 < total) {
      setIndex(index + 1);
      setAnswer('');
      voice.read(readQuestion(index + 1));
    } else {
      onSessionComplete(session.id);
      setStep(3);
      setIndex(0);
      setAnswer('');
      onCheer('Session complete!');
      voice.read('Session complete! ' + session.thinkPrompt);
    }
  }

  const illustration = step === 2 ? illustrate?.(question.prompt) : undefined;
  const feedbackBelow = session.id >= 2 && session.id <= 8 && (correct || wrong !== null);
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
        {step === 2 && (
          <section className="lesson-panel lesson-check w-full max-w-2xl mx-auto">
            <div className="lesson-heading">
              <h2 ref={heading} tabIndex={-1}>
                Knowledge check
                <span className="sr-only">
                  , question {index + 1} of {total}. {question.prompt}
                </span>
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
            {!feedbackBelow && guide}
            <div className="lesson-choices single">
              {question.options.map((opt, i) => {
                const letter = 'ABCD'[i];
                return (
                  <button
                    key={i}
                    disabled={correct}
                    data-letter={letter}
                    data-result={
                      correct && i === question.answerIndex
                        ? 'correct'
                        : wrong === i
                          ? 'wrong'
                          : undefined
                    }
                    onClick={() => choose(i)}
                  >
                    <b>{letter}</b>
                    {opt}
                    {correct && i === question.answerIndex && <CheckCircle2 size={18} />}
                  </button>
                );
              })}
            </div>
            {feedbackBelow && guide}
            {correct && (
              <button ref={advanceButton} className="lesson-next" onClick={advance}>
                {index + 1 === total ? 'Finish session' : 'Next question'} <ArrowRight />
              </button>
            )}
          </section>
        )}
        {step === 3 && (
          <section className="lesson-panel lesson-complete w-full max-w-xl mx-auto text-center">
            <div className="lesson-medal">
              <Trophy size={32} />
            </div>
            <h2 ref={heading} tabIndex={-1}>
              Session {session.id} complete!
            </h2>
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
