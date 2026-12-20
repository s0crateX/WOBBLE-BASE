import { useActivity, integer, stringValue, flag, list } from '../hooks/useActivity';
import { LabModel } from '../components/LabModel';
import { ChromosomeCompare, PictureClues } from '../components/ChromosomeCompare';
import { GrowingTextarea } from '../components/GrowingTextarea';
import { useState } from 'react';
import { ArrowRight, CheckCircle2, LockKeyhole } from 'lucide-react';
import { LessonVoice, LessonTitle, VoiceSwitch } from '../components/LessonVoice';
import { MutationPicture } from '../components/MutationPictures';
import { useGuidedCheck } from '../components/GuidedCheck';
import { useLessonVoice } from '../hooks/useLessonVoice';
import { CHROMO_CARDS, MUTAGEN_SCENARIOS } from '../lib/curriculum';
import { shuffled } from '../lib/shuffle';
import { playSuccessSfx, playErrorSfx } from '../lib/audio';
import type { SessionComponentProps } from './types';
import './anatomy.css';
import './organization.css';
import './chromosomes.css';

const bins = [
  ['deletion', 'Missing', 'Deletion'],
  ['duplication', 'Repeated', 'Duplication'],
  ['inversion', 'Reversed', 'Inversion'],
  ['translocation', 'Rearranged', 'Translocation'],
] as const;

const causes = [
  ['radiation', 'Radiation', 'Think of energy carried by rays.'],
  ['chemical', 'Chemicals', 'Think about a substance in the environment.'],
  ['infectious', 'Infectious agents', 'Which group includes viruses?'],
  ['copying', 'Copying errors', 'When did the wrong base appear?'],
] as const;

const sortIntro = 'Which mutation changed the chromosome?';
const observation = 'Which segments changed? Write one observation or share it aloud.';

function banks<T extends readonly (readonly [string, ...string[]])[]>(
  options: T,
  answers: string[],
) {
  let previous = -1;
  return answers.map((answer) => {
    const choices = shuffled(options);
    if (choices.findIndex((v) => v[0] === answer) === previous) choices.push(choices.shift()!);
    previous = choices.findIndex((v) => v[0] === answer);
    return choices;
  });
}

function Questions({ items }: { items: string[] }) {
  return (
    <details className="discussion">
      <summary>Discuss with the class</summary>
      <ol>
        {items.map((q) => (
          <li key={q}>{q}</li>
        ))}
      </ol>
    </details>
  );
}

function useCardSort(props: SessionComponentProps, proceed: () => void) {
  const [pictures, setPictures] = useActivity('pictures', false, flag);
  const [initialOrder] = useState(() => shuffled(CHROMO_CARDS.map((_, i) => i)));
  const [order] = useActivity(
    'deck',
    initialOrder,
    (v): v is number[] =>
      list(integer(initialOrder.length - 1), initialOrder.length)(v) &&
      new Set(v).size === v.length,
    true,
  );
  const deck = order.map((i) => CHROMO_CARDS[i]);
  const [options] = useState(() =>
    banks(
      bins,
      deck.map((c) => c.type),
    ),
  );
  const [index, setIndex] = useActivity('index', 0, integer(deck.length - 1));
  const [attempts, setAttempts] = useActivity<string[][]>(
    'attempts',
    deck.map(() => []),
    list(list(stringValue), deck.length),
  );
  const [note, setNote] = useActivity('note', '', stringValue);
  const [saved, setSaved] = useActivity('saved', '', stringValue);
  const card = deck[index];
  const solved = deck.map((c, i) => attempts[i].includes(c.type));
  const count = solved.filter(Boolean).length;
  const first = deck.filter((c, i) => attempts[i][0] === c.type).length;
  const done = count === deck.length;
  const picked = attempts[index].at(-1);

  function retry(i: number) {
    return (
      'Try again. ' +
      (pictures
        ? 'Compare the length, order and colors of the two rows in each picture.'
        : deck[i].clue)
    );
  }
  function caption(i: number) {
    return solved[i]
      ? deck[i].explanation + (done ? ' ' + observation : '')
      : attempts[i].length
        ? retry(i)
        : pictures
          ? 'Which mutation appears in all four pictures?'
          : sortIntro;
  }
  const voice = useLessonVoice(props.narrationOn, caption(index));
  function visit(i: number) {
    if (i === index) return;
    setIndex(i);
    voice.read(caption(i));
    window.scrollTo(0, 0);
  }
  function choose(type: string) {
    if (solved[index]) return;
    setAttempts(attempts.map((list, i) => (i === index ? [...list, type] : list)));
    if (type === card.type) {
      setPictures(false);
      playSuccessSfx();
      props.onCheer(count === deck.length - 1 ? 'All 4 cards sorted!' : 'Great sort!');
      voice.read(card.explanation + (count === deck.length - 1 ? ' ' + observation : ''));
    } else {
      playErrorSfx();
      voice.read(retry(index));
    }
  }
  function finish() {
    const entry = note.trim() || 'Shared aloud';
    if (saved !== entry) {
      props.onAddLabEntry({
        sessionId: 6,
        sessionTitle: props.session.title,
        title: 'Mutation card sort',
        traitOrEffect: first + ' of 4 on the first try',
        notes:
          deck
            .map(
              (c, i) =>
                'Card ' +
                (i + 1) +
                ' · ' +
                c.normal.join('') +
                ' → ' +
                c.mutated.join('') +
                ' · ' +
                attempts[i].join(' → '),
            )
            .join('\n') +
          '\nObservation · ' +
          entry,
      });
      setSaved(entry);
    }
    proceed();
  }
  return {
    voice,
    done,
    prompt: caption(index),
    view: (
      <section className="lesson-panel org-sheet s6-compact">
        <div className="lesson-heading">
          <h2>Spot the mutation</h2>
          <span>
            {count} of {deck.length} sorted
          </span>
        </div>

        <div className="s6-deck" role="group" aria-label="Chromosome cards">
          {deck.map((c, i) => (
            <button
              key={c.id}
              data-sorted={solved[i]}
              aria-pressed={index === i}
              aria-label={'Card ' + (i + 1) + (solved[i] ? ', sorted' : '')}
              onClick={() => visit(i)}
            >
              {solved[i] && <CheckCircle2 size={12} />}
              {i + 1}
            </button>
          ))}
          {!solved[index] && (
            <button
              className="s6-switch"
              onClick={() => {
                setPictures(!pictures);
                voice.read(pictures ? sortIntro : 'Which mutation appears in all four pictures?');
              }}
            >
              {pictures ? 'Show pair' : '4 pictures'}
            </button>
          )}
        </div>
        <LabModel
          lesson={props}
          title={pictures && !solved[index] ? 'Picture clues' : 'Chromosome pair'}
          model={{
            kind: 'chromosomes',
            card,
            solved: solved[index],
            pictures: pictures && !solved[index],
          }}
          legend={
            pictures && !solved[index]
              ? 'Each pair shows original above and changed below.'
              : 'Original ' +
                card.normal.join('') +
                ' · Changed ' +
                card.mutated.join('') +
                (card.type === 'translocation' ? ' · X and Y came from another chromosome.' : '')
          }
        >
          {pictures && !solved[index] ? (
            <PictureClues card={card} />
          ) : (
            <ChromosomeCompare key={card.id} card={card} reveal={solved[index]} />
          )}
        </LabModel>
        <LessonVoice voice={voice} on={props.narrationOn} />
        {!solved[index] ? (
          <div className="s6-grid">
            {options[index].map(([id, label, name], i) => (
              <button key={id} data-wrong={picked === id} onClick={() => choose(id)}>
                <strong>
                  {'ABCD'[i]}. {label}
                </strong>
                <small>{name}</small>
              </button>
            ))}
          </div>
        ) : !done ? (
          <button className="lesson-next" onClick={() => visit(solved.indexOf(false))}>
            Next unsorted card <ArrowRight />
          </button>
        ) : (
          <>
            <label>
              Observation
              <GrowingTextarea
                maxLength={500}
                rows={2}
                placeholder="Type your observation here"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            <button className="lesson-next" onClick={finish}>
              {note.trim() ? 'Save and continue' : 'Continue to Activity'}
              <ArrowRight />
            </button>
            <Questions
              items={[
                'What changes did you notice in the sequences?',
                'Which card has a missing or repeated segment?',
                'What might cause these changes?',
              ]}
            />
          </>
        )}
        {done && (
          <p className="s6-score">
            {first} correct on the first try · {attempts.flat().length}{' '}
            {attempts.flat().length === 1 ? 'attempt' : 'attempts'}
          </p>
        )}
      </section>
    ),
  };
}

export default function Session6Chromosomal(props: SessionComponentProps) {
  const { session, narrationOn, onToggleNarration, teacherUnlocked, onCheer } = props;
  const [step, setStep] = useState(0);
  const [scenario, setScenario] = useActivity('scenario', 0, integer(MUTAGEN_SCENARIOS.length - 1));
  const [cause, setCause] = useActivity('cause', '', stringValue);
  const [choices] = useState(() =>
    banks(
      causes,
      MUTAGEN_SCENARIOS.map((c) => c.cause),
    ),
  );
  const current = MUTAGEN_SCENARIOS[scenario];
  const correct = cause === current.cause;
  const causeResult = current.explanation + ' ' + current.protection;
  const sort = useCardSort(props, () => go(1));
  const { voice } = sort;
  const quiz = useGuidedCheck(
    props,
    voice,
    step,
    setStep,
    go,
    <details className="discussion text-left">
      <summary>Notebook assignment</summary>
      <p>
        List three situations at home, at school or in your community where you might encounter a
        possible cause of mutations. For each, identify the cause and write one way to protect
        yourself.
      </p>
      <p>
        Use three columns: Situation · Cause (chemical, radiation or infectious agent) · Protection.
      </p>
    </details>,
  );

  const guide = <LessonVoice voice={voice} on={narrationOn} />;
  const last = scenario === MUTAGEN_SCENARIOS.length - 1;
  const activityDone = last && correct;
  const max = Math.max(
    props.checkpoint?.unlocked ?? 0,
    teacherUnlocked ? 2 : !sort.done ? 0 : !activityDone ? 1 : 2,
  );
  const hint = 'Try again. ' + causes.find((c) => c[0] === current.cause)![2];

  function go(next: number) {
    if (step === next || (!teacherUnlocked && next > max)) return;
    if (step === 3) quiz.resetScore();
    setStep(next);
    voice.read(
      [sort.prompt, correct ? causeResult : cause ? hint : current.scenario, quiz.prompt][next],
    );
    window.scrollTo(0, 0);
  }

  function classify(id: string) {
    setCause(id);
    if (id === current.cause) {
      playSuccessSfx();
      onCheer(last ? 'All 4 causes classified!' : 'Nice match!');
      voice.read(causeResult);
    } else {
      playErrorSfx();
      voice.read(hint);
    }
  }

  return (
    <div className="anatomy organization chromosome">
      <div className="flex items-center justify-between gap-2">
        <LessonTitle lesson={{ ...props, cheerMessage: null }} />
        <VoiceSwitch on={narrationOn} toggle={onToggleNarration} />
      </div>
      <nav aria-label="Lesson activities" className="org-progress">
        {session.stepLabels.map((label, i) => {
          const locked = !teacherUnlocked && i > max;
          const completed = [sort.done, activityDone, step === 3][i];
          return (
            <button
              key={label}
              aria-label={label}
              data-done={completed && Math.min(step, 2) !== i}
              aria-current={Math.min(step, 2) === i ? 'step' : undefined}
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

      {step === 0 && sort.view}

      {step === 1 && (
        <section className="lesson-panel org-sheet">
          <div className="lesson-heading">
            <h2>Identify the cause</h2>
            <span>{scenario + 1} of 4</span>
          </div>
          <progress
            className="w-full h-1.5"
            aria-label="Causes identified"
            value={scenario + Number(correct)}
            max={4}
          />
          <LabModel
            illustration
            lesson={props}
            title="Investigate the scene"
            model={{ kind: 'cause', cause: current.cause }}
          >
            <MutationPicture scene={current.cause} />
          </LabModel>
          {cause && <h3>{current.scenario}</h3>}
          {guide}
          {correct ? (
            <button
              className="lesson-next"
              onClick={() => {
                if (last) {
                  go(2);
                  return;
                }
                setScenario(scenario + 1);
                setCause('');
                voice.read(MUTAGEN_SCENARIOS[scenario + 1].scenario);
                window.scrollTo(0, 0);
              }}
            >
              {last ? 'Start knowledge check' : 'Next example'}
              <ArrowRight />
            </button>
          ) : (
            <div className="s6-grid">
              {choices[scenario].map(([id, name], i) => (
                <button key={id} data-wrong={cause === id} onClick={() => classify(id)}>
                  <span>
                    <strong>{'ABCD'[i]}.</strong> {name}
                  </span>
                </button>
              ))}
            </div>
          )}
          <details className="discussion">
            <summary>What can change?</summary>
            <p>
              A mutation changes DNA or chromosomes. Chromosomal mutations can affect the structure
              or number of chromosomes. Changes can occur during copying or after exposure to
              certain outside factors.
            </p>
          </details>
        </section>
      )}
      {quiz.content}
    </div>
  );
}
