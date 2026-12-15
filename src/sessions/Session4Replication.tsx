import { GrowingTextarea } from '../components/GrowingTextarea';
import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, LockKeyhole, RotateCcw } from 'lucide-react';
import { LessonVoice, LessonTitle, VoiceSwitch } from '../components/LessonVoice';
import { GrowthPicture, ReplicationDiagram, sites } from '../components/ReplicationDiagram';
import { useGuidedCheck } from '../components/GuidedCheck';
import { useLessonVoice } from '../hooks/useLessonVoice';
import { playErrorSfx, playSuccessSfx } from '../lib/audio';
import { shuffled } from '../lib/shuffle';
import type { SessionComponentProps } from './types';
import './anatomy.css';
import './organization.css';
import './replication.css';

const claim = 'Every change in DNA changes an organism’s trait.';
const growth =
  'A body is growing and making new cells. How can the new cells keep the same genetic instructions that help determine traits?';
const predictionAnswer =
  'DNA is copied before the cell divides. Each new cell receives a copy of the genetic instructions.';
const result =
  'Two identical DNA molecules. Each keeps one original strand and one new strand. This is called semi-conservative replication.';
const importance =
  'Accurate copies give new cells instructions for growth and repair. Errors can affect traits, but some have no visible effect.';
const enzymes = [
  ['Topoisomerase', 'Topoisomerase relieves twisting ahead of the fork so DNA does not tangle.'],
  ['Helicase', 'Helicase unwinds the helix and separates the two strands at the replication fork.'],
  ['Primase', 'Primase lays down short RNA primers. These give DNA polymerase a starting point.'],
  [
    'DNA polymerase',
    'DNA polymerase adds matching nucleotides to the 3′ end. Both new strands grow from 5′ to 3′.',
  ],
  [
    'DNA ligase',
    'Enzymes replace RNA primers with DNA. Proofreading checks for errors. DNA ligase joins the fragments.',
  ],
];
const prompts = [
  ['What does helicase do?', 'It unwinds the double helix and separates the DNA strands.'],
  [
    'Why is one new strand made in fragments?',
    'The templates run in opposite directions. DNA polymerase builds only from 5′ to 3′, so the lagging strand grows in short Okazaki fragments.',
  ],
  ['What does ligase do?', 'DNA ligase joins the Okazaki fragments into one continuous strand.'],
  ['What is the result of replication?', result],
];
const rubric = [
  [
    'Replication process',
    'Show DNA unzipping and new strands forming.',
    'One step is missing or unclear.',
    'Few recognizable steps.',
  ],
  [
    'Parts and labels',
    'Label original and new strands, base pairs and key enzymes or fragments.',
    'Some missing or incorrect labels.',
    'Few correct labels.',
  ],
  [
    'Scientific accuracy',
    'Show A–T and C–G pairs and two molecules, each with one old and one new strand.',
    'One minor copying or pairing error.',
    'Major scientific errors.',
  ],
  [
    'Uses and importance',
    'Explain how copying instructions supports growth and repair.',
    'One use with limited explanation.',
    'No relevant use explained.',
  ],
  [
    'Clarity and effort',
    'Make the drawing neat, clear and complete.',
    'Mostly understandable.',
    'Difficult to read or incomplete.',
  ],
];

function Assignment() {
  return (
    <details className="discussion text-left">
      <summary>Draw DNA replication · 15 points</summary>
      <p>
        Sketch the three stages. Label the parts, describe what each does and explain why
        replication matters.
      </p>
      {rubric.map(([title, high, mid, low]) => (
        <details key={title}>
          <summary>{title} · 3 points</summary>
          <p>
            <b>3</b> · {high}
          </p>
          <p>
            <b>2</b> · {mid}
          </p>
          <p>
            <b>1</b> · {low}
          </p>
        </details>
      ))}
    </details>
  );
}

function labInstruction(placed: number, built: number) {
  if (placed === 5) return result;
  if (placed === 4 && built < 12) {
    const strand =
      built < 6
        ? 'Leading strand'
        : built < 9
          ? 'Lagging strand, first fragment'
          : 'Lagging strand, second fragment';
    const info =
      built === 0
        ? 'Build continuously toward the fork. '
        : built === 6
          ? 'The templates run in opposite directions. Build short Okazaki fragments away from the fork. '
          : '';
    return strand + '. ' + info + 'Which base pairs with ' + sites[built].template + '?';
  }
  return enzymes[placed][1] + ' Tap the highlighted card or target ' + (placed + 1) + '.';
}

export function Session4Replication(props: SessionComponentProps) {
  const { session, narrationOn, onToggleNarration, onAddLabEntry, teacherUnlocked } = props;
  const [step, setStep] = useState(0);
  const lab = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (step === 2 && window.matchMedia('(max-width: 639px) and (max-height: 720px)').matches) {
      lab.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }, [step]);
  const [votes] = useState(() => shuffled(['Agree', 'Disagree', 'Unsure']));
  const [cards] = useState(() => shuffled(enzymes.map((_, i) => i)));
  const [bases] = useState(() => {
    let previous = -1;
    return sites.map(({ match }) => {
      const choices = shuffled(['A', 'T', 'C', 'G']);
      if (choices.indexOf(match) === previous) choices.push(choices.shift()!);
      previous = choices.indexOf(match);
      return choices;
    });
  });
  const [vote, setVote] = useState('');
  const [reason, setReason] = useState('');
  const [finalVote, setFinalVote] = useState('');
  const [prediction, setPrediction] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [placed, setPlaced] = useState(0);
  const [built, setBuilt] = useState(0);
  const [question, setQuestion] = useState(0);
  const [show, setShow] = useState(false);
  const [responses, setResponses] = useState(prompts.map(() => ''));
  const [logged, setLogged] = useState('');
  const voice = useLessonVoice(
    narrationOn,
    claim + ' Do you agree, disagree or feel unsure? Give one reason.',
  );
  // The opening claim is already printed above the controls. Keep it in the audio.
  const guide = (
    <LessonVoice
      voice={step === 0 ? { ...voice, caption: voice.caption.replace(claim, '').trim() } : voice}
      on={narrationOn}
    />
  );
  const complete = placed === 5;
  const building = placed === 4 && built < 12;
  const stage = placed < 3 ? 0 : placed === 3 || building ? 1 : 2;
  const current = prompts[question];
  const last = question === prompts.length - 1;
  const pollReady = !!vote && !!reason.trim();
  const max = Math.max(props.checkpoint?.unlocked ?? 0, teacherUnlocked
    ? 4
    : !pollReady
      ? 0
      : !revealed
        ? 1
        : !complete
          ? 2
          : !(last && show)
            ? 3
            : 4);

  function poll(revisit = false) {
    return (
      <div className="rep-votes" role="group" aria-label={revisit ? 'Final vote' : 'First vote'}>
        {votes.map((v) => (
          <button
            key={v}
            aria-pressed={(revisit ? finalVote : vote) === v}
            onClick={() => {
              if (revisit) {
                setFinalVote(v);
                voice.read(importance);
              } else {
                setVote(v);
                voice.read(
                  'You chose ' +
                    v +
                    '. Write one reason. You can revisit your vote after the lesson.',
                );
              }
            }}
          >
            {v}
          </button>
        ))}
      </div>
    );
  }
  const record = [
    'First vote: ' + (vote || 'Skipped') + '. ' + reason.trim(),
    'Final vote: ' + finalVote,
    prediction.trim() && 'Prediction: ' + prediction.trim(),
    ...responses.map((r, i) => r.trim() && prompts[i][0] + ' ' + r.trim()),
  ]
    .filter(Boolean)
    .join('\n');
  const revisit = (
    <div className="rep-revisit">
      <h3>Revisit your vote</h3>
      <p>“{claim}”</p>
      {vote && (
        <p>
          <b>Before · {vote}</b>　{reason}
        </p>
      )}
      {poll(true)}
      {finalVote && (
        <>
          <p>
            Some DNA changes leave the amino acid sequence unchanged. A trait can stay the same.
          </p>
          <button
            className="rep-secondary"
            disabled={logged === record}
            onClick={() => {
              onAddLabEntry({
                sessionId: 4,
                sessionTitle: session.title,
                title: 'DNA replication reflection',
                notes: record,
              });
              setLogged(record);
              voice.read('Your reflection is saved in the Lab Log.');
            }}
          >
            {logged === record ? 'Saved to Lab Log' : 'Save reflection to Lab Log'}
          </button>
        </>
      )}
      <Assignment />
    </div>
  );
  const quiz = useGuidedCheck(props, voice, step, setStep, go, revisit);

  function go(n: number) {
    if (step === n || n > max) return;
    if (step === 5) quiz.resetScore();
    setStep(n);
    voice.read(
      [
        claim + ' Give one reason for your choice.',
        revealed ? predictionAnswer : growth,
        labInstruction(placed, built),
        show ? current[1] + (last ? ' ' + importance : '') : current[0],
        quiz.prompt,
      ][n],
    );
    window.scrollTo(0, 0);
  }
  function next(n: number, text: string) {
    return (
      <button className="lesson-next" disabled={n > max} onClick={() => go(n)}>
        {text}
        <ArrowRight />
      </button>
    );
  }
  function dock(index: number) {
    if (complete || building) return;
    if (index !== placed) {
      playErrorSfx();
      voice.read('Find ' + enzymes[placed][0] + ' first. ' + enzymes[placed][1]);
      return;
    }
    playSuccessSfx();
    setPlaced(placed + 1);
    voice.read(labInstruction(placed + 1, built));
  }
  function pair(base: string) {
    const site = sites[built];
    if (base !== site.match) {
      playErrorSfx();
      voice.read(
        'Try again. A pairs with T and C pairs with G. Which base pairs with ' +
          site.template +
          '?',
      );
      return;
    }
    playSuccessSfx();
    setBuilt(built + 1);
    voice.read(labInstruction(placed, built + 1));
  }
  function revealAnswer() {
    setShow(true);
    voice.read(current[1] + (last ? ' ' + importance : ''));
  }
  return (
    <div className="anatomy organization replication">
      <div className="flex items-center justify-between gap-2">
        <LessonTitle lesson={props} />
        <VoiceSwitch on={narrationOn} toggle={onToggleNarration} />
      </div>
      <nav className="org-progress" aria-label="Lesson activities">
        {[...session.stepLabels, 'Check'].map((label, i) => (
          <button
            key={label}
            aria-label={label}
            aria-current={Math.min(4, step) === i ? 'step' : undefined}
            disabled={i > max}
            onClick={() => go(i)}
          >
            {i > max ? (
              <LockKeyhole size={12} />
            ) : i < step ? (
              <CheckCircle2 size={14} />
            ) : (
              <b>{i + 1}</b>
            )}
            {label}
          </button>
        ))}
      </nav>
      {step === 0 && (
        <section className="lesson-panel org-sheet">
          <div className="lesson-heading">
            <h2>DNA’s contributors</h2>
            <span>Opening poll</span>
          </div>
          <blockquote>“{claim}”</blockquote>
          {poll()}
          {guide}
          <label>
            My reason
            <GrowingTextarea
              rows={2}
              value={reason}
              maxLength={400}
              onChange={(e) => setReason(e.target.value)}
              placeholder="I think this because…"
            />
          </label>
          {next(1, 'Make a prediction')}
        </section>
      )}
      {step === 1 && (
        <section className="lesson-panel org-sheet">
          <div className="lesson-heading">
            <h2>Guess the DNA picture</h2>
            <span>Cell division</span>
          </div>
          <GrowthPicture revealed={revealed} />
          {revealed && <p>{growth}</p>}
          {guide}
          {revealed ? (
            <>
              {prediction.trim() && (
                <p>
                  <b>Your prediction</b> · {prediction}
                </p>
              )}
              {next(2, 'Open the replication lab')}
            </>
          ) : (
            <>
              <label>
                My prediction
                <GrowingTextarea
                  rows={2}
                  value={prediction}
                  maxLength={400}
                  onChange={(e) => setPrediction(e.target.value)}
                  placeholder="How could both cells get a copy?"
                />
              </label>
              <button
                className="lesson-next"
                onClick={() => {
                  setRevealed(true);
                  voice.read(predictionAnswer);
                }}
              >
                {prediction.trim() ? 'Compare my prediction' : 'I answered aloud'}
                <ArrowRight />
              </button>
            </>
          )}
        </section>
      )}
      {step === 2 && (
        <section ref={lab} className="lesson-panel org-sheet rep-lab">
          <div className="lesson-heading">
            <h2>
              {complete
                ? 'Two DNA copies'
                : building
                  ? built < 6
                    ? 'Leading strand'
                    : 'Lagging strand'
                  : enzymes[placed][0]}
            </h2>
            <span>{building ? built + ' of 12 bases' : placed + ' of 5 enzymes'}</span>
          </div>
          <ol className="rep-stages">
            {['Unzip', 'Build', 'Seal'].map((name, i) => (
              <li
                key={name}
                aria-current={stage === i ? 'step' : undefined}
                data-done={complete || stage > i}
              >
                {i + 1}　{name}
              </li>
            ))}
          </ol>
          <ReplicationDiagram
            placed={placed}
            built={built}
            enzyme={building ? undefined : enzymes[placed]?.[0]}
            dock={() => dock(placed)}
          />
          {placed >= 4 && (
            <div className="rep-key">
              <span>Original strand</span>
              <span>New strand</span>
            </div>
          )}
          {guide}
          {complete ? (
            <>
              {next(3, 'DNA in everyday life')}
              <button
                className="rep-secondary"
                onClick={() => {
                  setPlaced(0);
                  setBuilt(0);
                  voice.read(labInstruction(0, 0));
                }}
              >
                <RotateCcw size={15} />
                Replay lab
              </button>
            </>
          ) : building ? (
            <div className="rep-votes rep-pairs">
              {bases[built].map((v) => (
                <button key={v} onClick={() => pair(v)}>
                  {v}
                </button>
              ))}
            </div>
          ) : (
            <div className="rep-dock" role="group" aria-label="Enzyme dock">
              {cards.map((i) => (
                <button
                  key={i}
                  disabled={placed > i}
                  data-active={i === placed}
                  onClick={() => dock(i)}
                >
                  {enzymes[i][0]}
                </button>
              ))}
            </div>
          )}
        </section>
      )}
      {step === 3 && (
        <section className="lesson-panel org-sheet">
          <div className="lesson-heading">
            <h2>DNA in everyday life</h2>
            <span>{question + 1} of 4</span>
          </div>
          <progress
            className="w-full h-2"
            aria-label="Discussion progress"
            value={question + Number(show)}
            max={4}
          />
          {show && <h3>{current[0]}</h3>}
          {guide}
          {!show ? (
            <>
              <label>
                Your answer
                <GrowingTextarea
                  rows={3}
                  value={responses[question]}
                  maxLength={400}
                  placeholder="Write here or discuss with a partner."
                  onChange={(e) =>
                    setResponses(responses.map((v, i) => (question === i ? e.target.value : v)))
                  }
                />
              </label>
              <button className="lesson-next" onClick={revealAnswer}>
                Compare answers <ArrowRight />
              </button>
            </>
          ) : (
            <>
              {responses[question].trim() && (
                <p>
                  <b>Your answer</b> · {responses[question]}
                </p>
              )}
              {last ? (
                next(4, 'Start knowledge check')
              ) : (
                <button
                  className="lesson-next"
                  onClick={() => {
                    setQuestion(question + 1);
                    setShow(false);
                    voice.read(prompts[question + 1][0]);
                    window.scrollTo(0, 0);
                  }}
                >
                  Next prompt <ArrowRight />
                </button>
              )}
            </>
          )}
        </section>
      )}
      {quiz.content}
    </div>
  );
}
