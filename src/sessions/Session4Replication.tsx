import { useActivity, integer, stringValue, flag, list } from '../hooks/useActivity';
import { LabModel } from '../components/LabModel';
import { GrowingTextarea } from '../components/GrowingTextarea';
import { useState } from 'react';
import { ArrowRight, CheckCircle2, LockKeyhole, RotateCcw } from 'lucide-react';
import { LessonVoice, LessonTitle, VoiceSwitch } from '../components/LessonVoice';
import { ReplicationDiagram, sites } from '../components/ReplicationDiagram';
import { useGuidedCheck } from '../components/GuidedCheck';
import { useLessonVoice } from '../hooks/useLessonVoice';
import { playErrorSfx, playSuccessSfx } from '../lib/audio';
import { shuffled } from '../lib/shuffle';
import type { SessionComponentProps } from './types';
import './anatomy.css';
import './organization.css';
import './replication.css';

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
    const info =
      built === 0
        ? 'Build continuously toward the fork. '
        : built === 6
          ? 'The templates run in opposite directions. Build short Okazaki fragments away from the fork. '
          : '';
    return info + 'Which base pairs with ' + sites[built].template + '?';
  }
  return enzymes[placed][1] + ' Tap the gold circle or the matching enzyme.';
}

export function Session4Replication(props: SessionComponentProps) {
  const { session, narrationOn, onToggleNarration, onAddLabEntry, teacherUnlocked, onCheer } =
    props;
  const [step, setStep] = useState(0);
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

  const [placed, setPlaced] = useActivity('placed', 0, integer(5));
  const [built, setBuilt] = useActivity('built', 0, integer(12));
  const [question, setQuestion] = useActivity('question', 0, integer(prompts.length - 1));
  const [show, setShow] = useActivity('show', false, flag);
  const [responses, setResponses] = useActivity(
    'responses',
    prompts.map(() => ''),
    list(stringValue, prompts.length),
  );
  const [logged, setLogged] = useActivity('logged', '', stringValue);
  const voice = useLessonVoice(narrationOn, labInstruction(placed, built));
  const guide = <LessonVoice voice={voice} on={narrationOn} />;

  const complete = placed === 5;
  const building = placed === 4 && built < 12;
  const stage = placed < 2 ? 0 : placed < 4 || building ? 1 : 2;
  const current = prompts[question];
  const last = question === prompts.length - 1;
  const activityDone = last && show;

  const max = Math.max(
    props.checkpoint?.unlocked ?? 0,
    teacherUnlocked ? 2 : !complete ? 0 : !activityDone ? 1 : 2,
  );

  const quiz = useGuidedCheck(props, voice, step, setStep, go, <Assignment />);

  function go(n: number) {
    if (step === n || (!teacherUnlocked && n > max)) return;
    if (step === 3) quiz.resetScore();
    setStep(n);
    voice.read(
      [
        labInstruction(placed, built),
        show ? current[1] + (last ? ' ' + importance : '') : current[0],
        quiz.prompt,
      ][n],
    );
    window.scrollTo(0, 0);
  }

  function next(n: number, text: string) {
    return (
      <button className="lesson-next" disabled={!teacherUnlocked && n > max} onClick={() => go(n)}>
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
    const nextPlaced = placed + 1;
    setPlaced(nextPlaced);
    if (nextPlaced === 5) onCheer('Two identical DNA copies!');
    else onCheer(`${enzymes[placed][0]} docked!`);
    voice.read(labInstruction(nextPlaced, built));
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
    const nextBuilt = built + 1;
    setBuilt(nextBuilt);
    if (nextBuilt === 12) onCheer('Strands built! Time to seal.');
    voice.read(labInstruction(placed, nextBuilt));
  }

  function revealAnswer() {
    setShow(true);
    playSuccessSfx();
    voice.read(current[1] + (last ? ' ' + importance : ''));
  }

  const record = responses
    .map((r, i) => r.trim() && prompts[i][0] + ' ' + r.trim())
    .filter(Boolean)
    .join('\n');

  const target =
    !building && !complete ? (
      <button
        key={placed}
        type="button"
        className="rep-target"
        aria-label={'Dock ' + enzymes[placed][0] + ' on DNA'}
        onClick={() => dock(placed)}
      />
    ) : null;
  return (
    <div className="anatomy organization replication">
      <div className="flex items-center justify-between gap-2">
        <LessonTitle lesson={{ ...props, cheerMessage: null }} />
        <VoiceSwitch on={narrationOn} toggle={onToggleNarration} />
      </div>
      <nav className="org-progress" aria-label="Lesson activities">
        {session.stepLabels.map((label, i) => {
          const locked = !teacherUnlocked && i > max;
          const completed = step === 3 || (i === 0 && complete) || (i === 1 && activityDone);
          return (
            <button
              key={label}
              aria-label={label}
              data-done={completed && Math.min(2, step) !== i}
              aria-current={Math.min(2, step) === i ? 'step' : undefined}
              disabled={locked}
              onClick={() => go(i)}
            >
              {locked ? (
                <LockKeyhole size={13} />
              ) : completed ? (
                <CheckCircle2 size={14} />
              ) : (
                <b>{i + 1}</b>
              )}
              {label}
            </button>
          );
        })}
      </nav>

      {step === 0 && (
        <section className="lesson-panel org-sheet rep-lab">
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
          <ol className="rep-stages" aria-label="Replication stages">
            {['Unzip', 'Build', 'Seal'].map((name, i) => (
              <li
                key={name}
                aria-current={!complete && stage === i ? 'step' : undefined}
                data-done={complete || stage > i}
              >
                {name}
              </li>
            ))}
          </ol>
          <LabModel
            target={target}
            lesson={props}
            title={
              complete
                ? 'Replication result'
                : building
                  ? built < 6
                    ? 'Toward the fork →'
                    : built < 9
                      ? '← Fragment 1'
                      : '← Fragment 2'
                  : [
                      'Double helix',
                      'Unwind DNA',
                      'Replication fork',
                      'RNA primers',
                      'Join fragments',
                    ][placed]
            }
            model={{ kind: 'replication', placed, built }}
            legend={
              placed > 0 && placed < 4
                ? ['', 'Purple · Topoisomerase', 'Pink · Helicase', 'Gold · RNA primers'][placed]
                : undefined
            }
          >
            <ReplicationDiagram target={target} placed={placed} built={built} />
          </LabModel>
          {placed >= 4 && (
            <div className="rep-key">
              <span>Original strand</span>
              <span>New strand</span>
              {building && built > 0 && (
                <small>
                  Last pair {sites[built - 1].template}–{sites[built - 1].match}
                </small>
              )}
            </div>
          )}
          {guide}
          {complete ? (
            <div className="rep-finish">
              <button
                className="rep-secondary"
                onClick={() => {
                  window.scrollTo(0, 0);
                  setPlaced(0);
                  setBuilt(0);
                  voice.read(labInstruction(0, 0));
                }}
              >
                <RotateCcw size={15} />
                Replay lab
              </button>
              {next(1, 'Activity')}
            </div>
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
                  aria-current={i === placed ? 'step' : undefined}
                  onClick={() => dock(i)}
                >
                  {enzymes[i][0]}
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {step === 1 && (
        <section className="lesson-panel org-sheet rep-discuss">
          <div className="lesson-heading">
            <h2>Replication review</h2>
            <span>
              {question + 1} of {prompts.length}
            </span>
          </div>
          <progress
            className="w-full h-2"
            aria-label="Discussion progress"
            value={question + Number(show)}
            max={prompts.length}
          />

          {!show ? (
            <>
              {guide}
              <label>
                Your answer (optional)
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
                {responses[question].trim() ? 'Compare answers' : 'Show sample answer'}{' '}
                <ArrowRight />
              </button>
            </>
          ) : (
            <>
              <h3>{current[0]}</h3>
              {responses[question].trim() && (
                <p className="rep-response">
                  <b>Your answer</b>
                  {responses[question]}
                </p>
              )}
              <LessonVoice title="Sample answer" voice={voice} on={narrationOn} />
              {last ? (
                <>
                  {record && (
                    <button
                      type="button"
                      className="rep-secondary"
                      disabled={logged === record}
                      onClick={() => {
                        onAddLabEntry({
                          sessionId: 4,
                          sessionTitle: session.title,
                          title: 'DNA replication notes',
                          notes: record,
                        });
                        setLogged(record);
                        onCheer('Saved to Lab Log!');
                        voice.stop();
                      }}
                    >
                      {logged === record ? 'Saved to Lab Log' : 'Save notes to Lab Log'}
                    </button>
                  )}
                  {next(2, 'Start knowledge check')}
                </>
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
