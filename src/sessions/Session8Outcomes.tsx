import { useActivity, integer, stringValue, flag } from '../hooks/useActivity';
import { GrowingTextarea } from '../components/GrowingTextarea';
import { useState } from 'react';
import { ArrowRight, CheckCircle2, LockKeyhole } from 'lucide-react';
import { LessonVoice, LessonTitle, VoiceSwitch } from '../components/LessonVoice';
import { useGuidedCheck } from '../components/GuidedCheck';
import { useLessonVoice } from '../hooks/useLessonVoice';
import { shuffled } from '../lib/shuffle';
import { playErrorSfx, playSuccessSfx } from '../lib/audio';
import { drill, comparisons } from '../lib/outcomes';
import { GeneLab, useGeneLab } from './GeneLab';
import type { SessionComponentProps } from './types';
import './anatomy.css';
import './organization.css';
import './outcomes.css';

const compare = 'Compare your reasoning with a partner. Which effects change health or survival?';

const extension = (
  <details className="discussion text-left">
    <summary>Research assignment</summary>
    <p>
      Choose a mutation or inherited trait, such as cystic fibrosis, sickle cell anemia, a
      cancer-linked change or a silent substitution. Use at least two reliable sources from
      universities, government health agencies or scientific organizations. Write in your own words
      and list your sources.
    </p>
    <ol className="list-decimal pl-5 space-y-2">
      <li>Which gene, DNA sequence or process changes? How?</li>
      <li>How does it affect proteins, cells or the organism?</li>
      <li>Is it harmful, neutral, beneficial or dependent on circumstances? Explain.</li>
      <li>How is it inherited, if known?</li>
      <li>What important or surprising fact did you learn?</li>
    </ol>
  </details>
);

export default function Session8Outcomes(props: SessionComponentProps) {
  const { session, narrationOn, teacherUnlocked, geneBadges, onCheer } = props;
  const [step, setStep] = useState(0);
  const [item, setItem] = useActivity('item', -1, integer(drill.length - 1, -1));
  const [orders] = useState(() => drill.map(() => shuffled(['Harmful', 'Neutral'])));
  const [choice, setChoice] = useActivity('choice', '', stringValue);
  const [note, write] = useActivity('note', '', stringValue);
  const [verified, verify] = useActivity('verified', false, flag);

  const lab = useGeneLab();
  const voice = useLessonVoice(narrationOn, lab.prompt);
  const guide = <LessonVoice voice={voice} on={narrationOn} />;
  const quiz = useGuidedCheck(props, voice, step, setStep, go, extension);

  const allBadges = Object.values(geneBadges).filter(Boolean).length === 4;
  const activityDone = item === drill.length - 1 && verified;
  const max = Math.max(
    props.checkpoint?.unlocked ?? 0,
    teacherUnlocked ? 2 : !allBadges ? 0 : !activityDone ? 1 : 2,
  );

  function go(n: number) {
    if (n === step || (!teacherUnlocked && n > max)) return;
    if (step === 3) quiz.resetScore();
    setStep(n);
    window.scrollTo(0, 0);
    voice.read([lab.prompt, item < 0 ? compare : drill[item][verified ? 2 : 0], quiz.prompt][n]);
  }

  function next(text: string, handler: () => void, disabled = false) {
    return (
      <button className="lesson-next" disabled={disabled} onClick={handler}>
        {text}
        <ArrowRight />
      </button>
    );
  }

  function startItem(i: number) {
    setItem(i);
    setChoice('');
    write('');
    verify(false);
    voice.read(drill[i][0]);
    window.scrollTo(0, 0);
  }

  function check() {
    if (choice !== drill[item][1]) {
      playErrorSfx();
      voice.read('Try again. Does the change reduce health, survival or reproduction?');
      return;
    }
    playSuccessSfx();
    verify(true);
    onCheer(item === 4 ? 'All 5 cases classified!' : 'Great reasoning!');
    voice.read('Correct. ' + drill[item][2]);
    props.onAddLabEntry({
      sessionId: 8,
      sessionTitle: session.title,
      title: 'Case ' + (item + 1) + ' · ' + choice,
      traitOrEffect: drill[item][0],
      notes: note.trim() + '\nEvidence · ' + drill[item][2],
    });
  }

  return (
    <div className="anatomy organization outcomes">
      <div className="flex items-center justify-between gap-2">
        <LessonTitle lesson={{ ...props, cheerMessage: null }} />
        <VoiceSwitch on={narrationOn} toggle={props.onToggleNarration} />
      </div>
      <nav className="org-progress" aria-label="Lesson activities">
        {session.stepLabels.map((v, i) => {
          const locked = !teacherUnlocked && i > max;
          const completed =
            (i === 2 && step === 3) || (i === 0 && allBadges) || (i === 1 && activityDone);
          return (
            <button
              aria-label={v}
              key={v}
              disabled={locked}
              data-done={completed && Math.min(step, 2) !== i}
              aria-current={Math.min(step, 2) === i ? 'step' : undefined}
              onClick={() => go(i)}
            >
              {locked ? (
                <LockKeyhole size={13} />
              ) : completed ? (
                <CheckCircle2 size={14} />
              ) : (
                <b>{i + 1}</b>
              )}
              {v}
            </button>
          );
        })}
      </nav>

      {step === 0 && <GeneLab lab={lab} props={props} voice={voice} finish={() => go(1)} />}

      {step === 1 && (
        <section className="lesson-panel">
          {item < 0 ? (
            <>
              <div className="lesson-heading">
                <h2>Compare the evidence</h2>
              </div>
              <div className="o-compare">
                <div>
                  <strong>Harmful</strong>Disrupts health or function, as in sickle cell anemia or
                  cystic fibrosis.
                </div>
                <div>
                  <strong>Neutral</strong>No clear change in survival or reproduction, as with
                  earlobe shape.
                </div>
              </div>
              {guide}
              {comparisons.map(([title, text]) => (
                <details key={title} className="discussion">
                  <summary>{title}</summary>
                  <p>{text}</p>
                </details>
              ))}
              {next('Classify five cases', () => startItem(0))}
            </>
          ) : (
            <>
              <div className="lesson-heading">
                <h2>Harmful or neutral?</h2>
                <span>{item + 1} of 5</span>
              </div>
              <progress
                className="w-full h-1.5"
                aria-label="Cases classified"
                value={item + Number(verified)}
                max={drill.length}
              />
              <div className="o-banner" key={item}>
                {drill[item][0]}
              </div>
              <div className="o-row" role="group" aria-label="Effect">
                {orders[item].map((v) => (
                  <button
                    key={v}
                    disabled={verified}
                    aria-pressed={choice === v}
                    onClick={() => setChoice(v)}
                  >
                    {v}
                  </button>
                ))}
              </div>
              <label>
                {verified ? 'Your reason' : 'Your reason (required)'}
                <GrowingTextarea
                  required={!verified}
                  readOnly={verified}
                  rows={2}
                  placeholder="What changed and why does it matter?"
                  maxLength={400}
                  value={note}
                  onChange={(e) => write(e.target.value)}
                />
              </label>
              <LessonVoice
                voice={
                  voice.caption === drill[item][0]
                    ? {
                        ...voice,
                        caption: 'Use the protein, cell or habitat as evidence.',
                      }
                    : voice
                }
                on={narrationOn}
              />
              {verified
                ? next(item === 4 ? 'Start final check' : 'Next case', () =>
                    item === 4 ? go(2) : startItem(item + 1),
                  )
                : next('Check and save', check, !choice || !note.trim())}
            </>
          )}
        </section>
      )}
      {quiz.content}
    </div>
  );
}
