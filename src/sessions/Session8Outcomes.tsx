import { GrowingTextarea } from '../components/GrowingTextarea';
import { useState, useEffect } from 'react';
import { ArrowRight, CheckCircle2, LockKeyhole, Timer, Brain, Lightbulb } from 'lucide-react';
import { LessonVoice, LessonTitle, VoiceSwitch } from '../components/LessonVoice';
import { useGuidedCheck } from '../components/GuidedCheck';
import { useLessonVoice } from '../hooks/useLessonVoice';
import { shuffled } from '../lib/shuffle';
import { playErrorSfx, playSuccessSfx } from '../lib/audio';
import { clues, recall, drill, comparisons } from '../lib/outcomes';
import { GeneLab, intro } from './GeneLab';
import type { SessionComponentProps } from './types';
import './anatomy.css';
import './organization.css';
import './outcomes.css';

const reveal =
  'The effects of mutations! A change can be helpful, harmful or neutral. Look for evidence about what changes in the organism.';
const compare =
  'Compare the evidence with a partner. Listen to their explanation before deciding which effects are harmful or neutral.';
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
  const { session, narrationOn, teacherUnlocked } = props;
  const [step, setStep] = useState(0);
  const [max, unlock] = useState(teacherUnlocked ? 4 : (props.checkpoint?.unlocked ?? 0));
  const [q, setQ] = useState(0);
  const [answers] = useState(() => recall.map((r) => shuffled(r.slice(1))));
  const [picked, pick] = useState('');
  const correct = picked === recall[q][1];
  const [time, tick] = useState(0);
  const [running, run] = useState(false);
  const [item, setItem] = useState(-1);
  const [orders] = useState(() => drill.map(() => shuffled(['Harmful', 'Neutral'])));
  const [choice, setChoice] = useState('');
  const [note, write] = useState('');
  const [verified, verify] = useState(false);
  const voice = useLessonVoice(narrationOn, recall[0][0]);
  const guide = <LessonVoice voice={voice} on={narrationOn} />;
  const quiz = useGuidedCheck(props, voice, step, setStep, go, extension);
  const clue = Math.floor(time / 20);
  function mysteryText(t: number) {
    return t === 63
      ? reveal
      : t >= 60
        ? 'Share your guess on the count of three.'
        : clues[Math.floor(t / 20)];
  }
  function jump(t: number) {
    tick(t);
    if (t === 63) run(false);
    if (t % 20 === 0 || t === 63) voice.read(mysteryText(t));
  }
  useEffect(() => {
    if (step !== 1 || !running || voice.status === 'paused') return;
    const timer = window.setTimeout(() => jump(time + 1), 1000);
    const pauseWhenHidden = () => {
      if (document.hidden && time < 60) run(false);
    };
    document.addEventListener('visibilitychange', pauseWhenHidden);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', pauseWhenHidden);
    };
  }, [step, running, time, voice.status === 'paused']);
  function go(n: number) {
    if (n === step) return;
    if (step === 5) quiz.resetScore();
    if (n === 1) run(time < 63);
    else run(false);
    setStep(n);
    unlock(Math.max(n, max));
    window.scrollTo(0, 0);
    voice.read(
      [
        recall[q][0],
        mysteryText(time),
        intro,
        item < 0 ? compare : drill[item][verified ? 2 : 0],
        quiz.prompt,
      ][n],
    );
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
        <LessonTitle lesson={props} />
        <VoiceSwitch on={narrationOn} toggle={props.onToggleNarration} />
      </div>
      <nav className="org-progress" aria-label="Lesson activities">
        {[...session.stepLabels, 'Check'].map((v, i) => (
          <button
            aria-label={v}
            key={v}
            disabled={i > max}
            aria-current={Math.min(step, 4) === i ? 'step' : undefined}
            onClick={() => go(i)}
          >
            {i > max ? (
              <LockKeyhole size={12} />
            ) : i < step ? (
              <CheckCircle2 size={14} />
            ) : (
              <b>{i + 1}</b>
            )}
            {v}
          </button>
        ))}
      </nav>
      {step === 0 && (
        <section className="lesson-panel">
          <div className="lesson-heading">
            <h2>Quick recall</h2>
            <span>{q + 1} of 3</span>
          </div>
          <div className="o-banner" key={q}>
            <Brain size={38} />
            <strong>{recall[q][0]}</strong>
          </div>
          <div className="o-list">
            {answers[q].map((v, i) => (
              <button
                key={v}
                disabled={correct}
                aria-pressed={picked === v}
                data-result={picked === v ? (correct ? 'yes' : 'no') : undefined}
                onClick={() => {
                  pick(v);
                  if (v === recall[q][1]) {
                    playSuccessSfx();
                    voice.read('Correct. ' + v);
                  } else {
                    playErrorSfx();
                    voice.read(
                      'Try again. ' +
                        [
                          'Think about genetic material.',
                          'Think about survival and reproduction.',
                          'Which trait provides an extra source of nutrients?',
                        ][q],
                    );
                  }
                }}
              >
                <b>{'ABC'[i]}</b>
                {v}
              </button>
            ))}
          </div>
          <LessonVoice
            voice={
              picked
                ? voice
                : {
                    ...voice,
                    caption: 'Choose the best answer. Share your thinking with a partner.',
                  }
            }
            on={narrationOn}
          />
          {correct &&
            next(q === 2 ? 'Start the mystery' : 'Next recall', () => {
              if (q === 2) go(1);
              else {
                setQ(q + 1);
                pick('');
                voice.read(recall[q + 1][0]);
              }
            })}
        </section>
      )}
      {step === 1 && (
        <section className="lesson-panel">
          <div className="lesson-heading">
            <h2>Mystery topic</h2>
            <span>
              {time === 63 ? 'Revealed' : time >= 60 ? 'Together' : 'Clue ' + (clue + 1) + ' of 3'}
            </span>
          </div>
          <div className="o-mystery">
            <div
              key={time >= 60 ? time : clue}
              className="o-clock"
              style={{
                background:
                  'conic-gradient(#ffdb72 ' +
                  (time >= 60 ? 100 : (20 - (time % 20)) * 5) +
                  '%,#443f74 0)',
              }}
            >
              <strong>
                {time === 63 ? <Lightbulb size={40} /> : time >= 60 ? 63 - time : 20 - (time % 20)}
              </strong>
            </div>
            <h2>
              {time === 63
                ? 'Mutation effects'
                : time >= 60
                  ? 'Say your guess!'
                  : ['The plot twist', 'The rule breaker', 'The verdict'][clue]}
            </h2>
            <div className="o-bars">
              {clues.map((v, i) => (
                <i key={v} data-active={i <= clue} />
              ))}
            </div>
          </div>
          {guide}
          {time < 60 && (
            <>
              <p>Keep your guess secret until the 3–2–1 countdown.</p>
              <div className="o-row">
                <button onClick={() => run(!running)}>
                  <Timer size={16} />
                  {running ? 'Pause timer' : 'Resume timer'}
                </button>
                <button
                  onClick={() => {
                    jump((clue + 1) * 20);
                    run(true);
                  }}
                >
                  {clue === 2 ? 'Count down' : 'Next clue'}
                </button>
              </div>
            </>
          )}
          {time === 63 && (
            <>
              {next('Open gene lab', () => go(2))}
              <button
                className="o-link"
                onClick={() => {
                  jump(0);
                  run(true);
                }}
              >
                Replay clues
              </button>
            </>
          )}
        </section>
      )}
      {step === 2 && <GeneLab props={props} voice={voice} finish={() => go(3)} />}
      {step === 3 && (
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
              <div className="o-banner" key={item}>
                {drill[item][0]}
              </div>
              <div className="o-row">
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
                Give one quick reason
                <GrowingTextarea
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
                        caption:
                          'Use evidence about the protein, cell or habitat. Compare your reason with the explanation after checking.',
                      }
                    : voice
                }
                on={narrationOn}
              />
              {verified
                ? next(item === 4 ? 'Start final check' : 'Next case', () =>
                    item === 4 ? go(4) : startItem(item + 1),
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
