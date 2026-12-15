import { GrowingTextarea } from '../components/GrowingTextarea';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  LockKeyhole,
  RotateCcw,
  Square,
  Star,
  Timer,
  Triangle,
  Undo2,
} from 'lucide-react';
import { LessonVoice, LessonTitle, VoiceSwitch, type Voice } from '../components/LessonVoice';
import { MutationPicture } from '../components/MutationPictures';
import { useGuidedCheck } from '../components/GuidedCheck';
import { useLessonVoice } from '../hooks/useLessonVoice';
import { CHROMO_CARDS, MUTAGEN_SCENARIOS, type ChromoCard } from '../lib/curriculum';
import { shuffled } from '../lib/shuffle';
import { playSuccessSfx, playErrorSfx, playTapSfx } from '../lib/audio';
import type { SessionComponentProps } from './types';
import './anatomy.css';
import './organization.css';
import './chromosomes.css';

const recall = [
  [
    'DNA is found only in the hair.',
    false,
    'DNA is found in almost all human cells, not just in hair.',
    'cells',
  ],
  [
    'DNA contains genetic information that helps determine our traits.',
    true,
    'DNA carries instructions that help determine traits such as eye color and hair type.',
    'helix',
  ],
  [
    'A mutation means that DNA never changes.',
    false,
    'A mutation is a change in DNA or chromosomes.',
    'change',
  ],
] as const;
const shapes = [
  { name: 'Star', Icon: Star, color: '#ffda69' },
  { name: 'Circle', Icon: Circle, color: '#83d8ff' },
  { name: 'Triangle', Icon: Triangle, color: '#ff99c6' },
  { name: 'Square', Icon: Square, color: '#72e2bc' },
];
const pattern = [0, 1, 2, 3, 0];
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
const watch =
  'Study five symbols for five seconds. When they disappear, rebuild the pattern from memory.';
const remember = 'Tap five symbols in order. You can use a symbol more than once.';
const sortIntro = 'Compare the rows. Which bin describes the change?';
const observation = 'Which blocks changed? Write or share one observation.';

function useCompactPanel(page: string | number) {
  const panel = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (window.matchMedia('(max-width: 639px) and (max-height: 690px)').matches) {
      panel.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }, [page]);
  return panel;
}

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

function Shape({ id }: { id: number }) {
  const { Icon, color } = shapes[id];
  return <Icon aria-hidden="true" strokeWidth={1.6} color={color} fill={color} />;
}
function Pattern({ values, compare = false }: { values: number[]; compare?: boolean }) {
  return (
    <div
      className="s6-pattern"
      role="img"
      aria-label={values.map((id) => shapes[id].name).join(', ') || 'Empty pattern'}
    >
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} data-mismatch={compare && values[i] !== pattern[i]}>
          {values[i] === undefined ? i + 1 : <Shape id={values[i]} />}
        </span>
      ))}
    </div>
  );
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

function useMemory(voice: Voice, enabled: boolean, active: boolean, proceed: () => void) {
  const [phase, setPhase] = useState<'ready' | 'watch' | 'recall' | 'compare'>('ready');
  const [choices] = useState(() => shuffled([0, 1, 2, 3]));
  const [values, setValues] = useState<number[]>([]);
  const [seconds, setSeconds] = useState(5);
  const [completed, setCompleted] = useState(false);
  const [deadline, setDeadline] = useState(0);
  const { read } = voice;
  const watching = phase === 'watch';
  const panel = useCompactPanel(active ? phase : 'inactive');
  const matched = values.filter((v, i) => pattern[i] === v).length;
  const result =
    matched === 5
      ? 'All five symbols match. How could a change affect the pattern?'
      : matched + ' of 5 match. Look at the outlined positions. Which symbols changed?';
  const prompt = phase === 'compare' ? result : phase === 'recall' ? remember : watch;
  function start() {
    voice.stop();
    setValues([]);
    setSeconds(5);
    setDeadline(performance.now() + 5000);
    setPhase('watch');
  }
  useEffect(() => {
    if (!watching) return;
    function tick() {
      const remaining = Math.max(0, Math.ceil((deadline - performance.now()) / 1000));
      setSeconds(remaining);
      if (!remaining) {
        window.clearInterval(timer);
        setPhase('recall');
        read(remember);
      }
    }
    const timer = window.setInterval(tick, 100);
    return () => window.clearInterval(timer);
  }, [watching, deadline, read]);
  function compare() {
    setCompleted(true);
    setPhase('compare');
    read(result);
    if (matched === 5) playSuccessSfx();
    else playTapSfx();
  }
  return {
    completed,
    watching,
    prompt,
    view: (
      <section ref={panel} className="lesson-panel org-sheet s6-compact">
        <div className="lesson-heading">
          <h2>Copy the pattern</h2>
          <span>
            {watching
              ? seconds + ' seconds'
              : phase === 'ready'
                ? '5 seconds'
                : phase === 'compare'
                  ? matched + ' of 5 match'
                  : values.length + ' of 5'}
          </span>
        </div>
        <div className="s6-board">
          {watching || phase === 'compare' ? (
            <>
              <span>Original pattern</span>
              <Pattern values={pattern} />
            </>
          ) : null}
          {watching ? (
            <progress aria-label="Seconds remaining" max={5} value={seconds} />
          ) : (
            <>
              <span>{phase === 'ready' ? 'Five hidden symbols' : 'Your pattern'}</span>
              <Pattern values={values} compare={phase === 'compare'} />
            </>
          )}
        </div>
        {!watching && <LessonVoice voice={voice} on={enabled} />}
        {phase === 'ready' && (
          <button className="lesson-next" onClick={start}>
            <Timer />
            Start 5 seconds
          </button>
        )}
        {phase === 'recall' && (
          <>
            <div className="s6-palette">
              {choices.map((id) => (
                <button
                  key={id}
                  aria-label={shapes[id].name}
                  onClick={() => {
                    setValues([...values, id]);
                    playTapSfx();
                  }}
                  disabled={values.length === 5}
                >
                  <Shape id={id} />
                  <small>{shapes[id].name}</small>
                </button>
              ))}
            </div>
            <div className="s6-actions">
              <button
                className="s6-quiet"
                disabled={!values.length}
                onClick={() => setValues(values.slice(0, -1))}
              >
                <Undo2 size={16} />
                Undo
              </button>
              <button className="lesson-next" disabled={values.length !== 5} onClick={compare}>
                Compare <ArrowRight />
              </button>
            </div>
          </>
        )}
        {phase === 'compare' && (
          <>
            <Questions
              items={[
                'Did you copy the exact pattern?',
                'Which positions were different?',
                'What might happen if one part of a pattern changes?',
              ]}
            />
            <button className="lesson-next" onClick={proceed}>
              Sort chromosome cards <ArrowRight />
            </button>
            <button className="s6-quiet" onClick={start}>
              <RotateCcw size={16} />
              Try again
            </button>
          </>
        )}
      </section>
    ),
  };
}

const colors: Record<string, string> = {
  A: '#91dcff',
  B: '#ffca75',
  C: '#ff9fc6',
  D: '#87e8c3',
  E: '#c4b0ff',
  F: '#ffe786',
  X: '#f9ad93',
  Y: '#93e4ec',
};
function Bands({ card, reveal }: { card: ChromoCard; reveal: boolean }) {
  const [start, end] = {
    deletion: [2, 3],
    duplication: [1, 3],
    inversion: [1, 4],
    translocation: [3, 5],
  }[card.type];
  const missing = card.type === 'deletion';
  const repeated = card.type === 'duplication';
  const width = Math.max(card.normal.length, card.mutated.length);
  return (
    <div className="s6-board">
      {[card.normal, card.mutated].map((row, r) => {
        const aligned = [...row];
        if (reveal && missing && r) aligned.splice(start, 0, '');
        if (reveal && repeated && !r) aligned.splice(end, 0, '', '');
        return (
          <div key={r}>
            <div className="s6-label">
              <strong>{r ? 'Changed chromosome' : 'Normal chromosome'}</strong>
              <span>{row.length} blocks</span>
            </div>
            <div
              className="s6-bands"
              style={{ gridTemplateColumns: 'repeat(' + width + ', minmax(0,1fr))' }}
              role="img"
              aria-label={
                row.join(', ') + (r && card.type === 'inversion' ? '. D, C and B point left.' : '')
              }
            >
              {aligned.map((v, i) => {
                const flipped = r === 1 && card.type === 'inversion' && i >= start && i < end;
                const affected = i >= start && i < (repeated && r ? end + 2 : end);
                return (
                  <span
                    key={i}
                    data-changed={reveal && affected}
                    data-empty={!v}
                    style={{ backgroundColor: colors[v] }}
                  >
                    {v}
                    {v && <small>{flipped ? '←' : '→'}</small>}
                  </span>
                );
              })}
            </div>
          </div>
        );
      })}
      {card.type === 'translocation' && <p>Blocks X and Y came from another chromosome.</p>}
    </div>
  );
}
function useCardSort(
  props: SessionComponentProps,
  voice: Voice,
  active: boolean,
  proceed: () => void,
) {
  const [deck] = useState(() => shuffled(CHROMO_CARDS));
  const [options] = useState(() =>
    banks(
      bins,
      deck.map((c) => c.type),
    ),
  );
  const [index, setIndex] = useState(0);
  const panel = useCompactPanel(active ? index : -1);
  const [attempts, setAttempts] = useState<string[][]>(() => deck.map(() => []));
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState('');
  const [shared, setShared] = useState(false);
  const card = deck[index];
  const solved = deck.map((c, i) => attempts[i].includes(c.type));
  const count = solved.filter(Boolean).length;
  const first = deck.filter((c, i) => attempts[i][0] === c.type).length;
  const done = count === deck.length;
  const picked = attempts[index].at(-1);
  function caption(i: number) {
    return solved[i]
      ? deck[i].explanation
      : attempts[i].length
        ? 'Try again. ' + deck[i].clue
        : sortIntro;
  }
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
      playSuccessSfx();
      voice.read(card.explanation + (count === deck.length - 1 ? ' ' + observation : ''));
    } else {
      playErrorSfx();
      voice.read('Try again. ' + card.clue);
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
    setShared(true);
    proceed();
  }
  return {
    shared,
    prompt: caption(index),
    view: (
      <section ref={panel} className="lesson-panel org-sheet s6-compact">
        <div className="lesson-heading">
          <h2>Mutation card sort</h2>
          <span>{count} of 4 sorted</span>
        </div>
        <div className="s6-deck" role="group" aria-label="Chromosome cards">
          {deck.map((c, i) => (
            <button
              key={c.id}
              aria-pressed={index === i}
              aria-label={'Card ' + (i + 1) + (solved[i] ? ', sorted' : '')}
              onClick={() => visit(i)}
            >
              {solved[i] ? <CheckCircle2 size={14} /> : null}Card {i + 1}
            </button>
          ))}
        </div>
        <Bands card={card} reveal={solved[index]} />
        <LessonVoice voice={voice} on={props.narrationOn} />
        {!solved[index] ? (
          <div className="s6-grid">
            {options[index].map(([id, label, name]) => (
              <button key={id} data-wrong={picked === id} onClick={() => choose(id)}>
                <strong>{label}</strong>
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
              Share an observation
              <GrowingTextarea
                maxLength={500}
                rows={2}
                placeholder="Name the blocks that changed, or share aloud."
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            <button className="lesson-next" onClick={finish}>
              {note.trim() ? 'Save observation and continue' : 'I shared my observation aloud'}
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
        <p className="s6-score">
          {first} correct on the first try · {attempts.flat().length}{' '}
          {attempts.flat().length === 1 ? 'attempt' : 'attempts'}
        </p>
      </section>
    ),
  };
}

export default function Session6Chromosomal(props: SessionComponentProps) {
  const { session, narrationOn, onToggleNarration, teacherUnlocked } = props;
  const [step, setStep] = useState(0);
  const [item, setItem] = useState(0);
  const [answer, setAnswer] = useState<boolean | null>(null);
  const [votes] = useState(() => recall.map(() => shuffled([true, false])));
  const [scenario, setScenario] = useState(0);
  const [cause, setCause] = useState('');
  const [choices] = useState(() =>
    banks(
      causes,
      MUTAGEN_SCENARIOS.map((c) => c.cause),
    ),
  );
  const current = MUTAGEN_SCENARIOS[scenario];
  const correct = cause === current.cause;
  const [statement, truth, reason, scene] = recall[item];
  const recallResult = (truth ? 'True. ' : 'False. ') + reason;
  const causeResult = current.explanation + ' ' + current.protection;
  const voice = useLessonVoice(narrationOn, recall[0][0]);
  const memory = useMemory(voice, narrationOn, step === 1, () => go(2));
  const sort = useCardSort(props, voice, step === 2, () => go(3));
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
        Use three columns. Situation · Cause (chemical, radiation or infectious agent) · Protection.
      </p>
    </details>,
  );
  const guide = <LessonVoice voice={voice} on={narrationOn} />;
  const last = scenario === MUTAGEN_SCENARIOS.length - 1;
  const max = Math.max(props.checkpoint?.unlocked ?? 0, teacherUnlocked
    ? 4
    : item < 2 || answer === null
      ? 0
      : !memory.completed
        ? 1
        : !sort.shared
          ? 2
          : !last || !correct
            ? 3
            : 4);
  const hint = 'Try again. ' + causes.find((c) => c[0] === current.cause)![2];
  function go(next: number) {
    if (step === next || memory.watching) return;
    if (step === 5) quiz.resetScore();
    setStep(next);
    voice.read(
      [
        answer === null ? statement : recallResult,
        memory.prompt,
        sort.prompt,
        correct ? causeResult : cause ? hint : current.scenario,
        quiz.prompt,
      ][next],
    );
    window.scrollTo(0, 0);
  }
  function vote(v: boolean) {
    setAnswer(v);
    if (v === truth) playSuccessSfx();
    else playErrorSfx();
    voice.read((v === truth ? 'Correct. ' : 'The answer is ') + recallResult);
  }
  function classify(id: string) {
    setCause(id);
    if (id === current.cause) {
      playSuccessSfx();
      voice.read(causeResult);
    } else {
      playErrorSfx();
      voice.read(hint);
    }
  }
  return (
    <div className="anatomy organization chromosome">
      <div className="flex items-center justify-between gap-2">
        <LessonTitle lesson={props} />
        <VoiceSwitch on={narrationOn} toggle={onToggleNarration} />
      </div>
      <nav aria-label="Lesson activities" className="org-progress">
        {[...session.stepLabels, 'Check'].map((label, i) => (
          <button
            key={label}
            aria-label={label}
            aria-current={Math.min(step, 4) === i ? 'step' : undefined}
            disabled={memory.watching || i > max}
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
            <h2>True or false?</h2>
            <span>{item + 1} of 3</span>
          </div>
          <progress
            className="w-full h-2"
            aria-label="Statements answered"
            value={item + Number(answer !== null)}
            max={3}
          />
          <MutationPicture scene={scene} />
          {answer !== null && <h3>{statement}</h3>}
          {guide}
          <div className="review-votes">
            {votes[item].map((v) => (
              <button
                key={String(v)}
                data-answer={v}
                data-right={answer !== null && v === truth}
                disabled={answer !== null}
                onClick={() => vote(v)}
              >
                {v ? 'True' : 'False'}
              </button>
            ))}
          </div>
          {answer !== null && (
            <button
              className="lesson-next"
              onClick={() => {
                if (item === 2) {
                  go(1);
                  return;
                }
                setItem(item + 1);
                setAnswer(null);
                voice.read(recall[item + 1][0]);
                window.scrollTo(0, 0);
              }}
            >
              {item === 2 ? 'Try the memory challenge' : 'Next statement'} <ArrowRight />
            </button>
          )}
        </section>
      )}
      {step === 1 && memory.view}
      {step === 2 && sort.view}
      {step === 3 && (
        <section className="lesson-panel org-sheet">
          <div className="lesson-heading">
            <h2>Classify the cause!</h2>
            <span>{scenario + 1} of 4</span>
          </div>
          <progress
            className="w-full h-2"
            aria-label="Causes identified"
            value={scenario + Number(correct)}
            max={4}
          />
          <MutationPicture scene={current.cause} />
          {cause && <h3>{current.scenario}</h3>}
          {guide}
          {correct ? (
            <button
              className="lesson-next"
              onClick={() => {
                if (last) {
                  go(4);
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
              {choices[scenario].map(([id, name]) => (
                <button key={id} data-wrong={cause === id} onClick={() => classify(id)}>
                  {name}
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
