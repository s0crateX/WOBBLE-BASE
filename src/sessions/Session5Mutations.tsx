import { useActivity, integer, stringValue, list, optional } from '../hooks/useActivity';
import { LabModel } from '../components/LabModel';
import { GrowingTextarea } from '../components/GrowingTextarea';
import { useRef, useState, type ReactNode } from 'react';
import { ArrowRight, CheckCircle2, LockKeyhole, Pencil, BookOpen, ArrowUp } from 'lucide-react';
import { LessonVoice, LessonTitle, VoiceSwitch, type Voice } from '../components/LessonVoice';
import { useLessonVoice } from '../hooks/useLessonVoice';
import { useGuidedCheck } from '../components/GuidedCheck';
import { playSuccessSfx, playErrorSfx } from '../lib/audio';
import { shuffled, shuffleQuiz } from '../lib/shuffle';
import {
  cases,
  identifyQuestions,
  original,
  kinds,
  editCopy,
  sequenceFeedback,
  type Edit,
} from '../lib/mutationLesson';
import type { SessionComponentProps } from './types';
import './anatomy.css';
import './organization.css';
import './mutations.css';

const cards = [
  [
    'Mutation',
    'A change in DNA or chromosomes. Copying errors, radiation such as UV light, certain chemicals and some viruses can cause mutations.',
  ],
  [
    'Substitution',
    'One base replaces another. The count stays the same. The effect depends on where the change occurs.',
  ],
  [
    'Insertion',
    'One extra base joins the sequence. In a coding region this can shift how the next groups of three are read.',
  ],
  [
    'Deletion',
    'One base is removed. This can also shift the reading frame and change later codons.',
  ],
];

// The preview and the hands-on exercise use the same sequence and edit rules.
const preview = [
  original,
  editCopy('Substitution', 2, 'G').sequence,
  editCopy('Insertion', 2, 'A').sequence,
  editCopy('Deletion', 2).sequence,
];

const cardIntro = 'Open each card to see how the DNA copy changes.';
const buildIntro = 'Match the original from left to right. Tap A to start.';
const instructions = [
  'Select a base, then replace it with a different one. Keep six bases.',
  'Choose the arrow where you want to add a base. Then choose a letter.',
  'Select one base to remove. Your copy will have five bases.',
];
const compare = 'Compare the three copies. Which changes affected the number of bases?';
const scientist =
  'Changing GAG to GTG in the HBB gene changes one amino acid in hemoglobin. Red blood cells can then bend into a sickle shape.';
const starters = [
  'As a scientist, I think this change is worth studying because',
  'A small change in DNA matters because',
];
const discuss = [
  'How did the sequence change in each copy?',
  'Which changes affected the number of bases? Which did not?',
  'How could a single change alter the instructions in DNA?',
];

function useRound(source: typeof identifyQuestions, voice: Voice, onCheer?: (msg: string) => void) {
  const [questions] = useState(() => shuffleQuiz(source));
  const [index, setIndex] = useActivity('index', 0, integer(source.length - 1));
  const [answer, setAnswer] = useActivity('answer', '', stringValue);
  const selected = questions[index].options.indexOf(answer);
  const picked = selected === -1 ? null : selected;
  const q = questions[index];
  const correct = picked === q.answerIndex;
  const done = correct && index === questions.length - 1;
  const feedback = q.options[q.answerIndex] + '. ' + q.explanation;
  const prompt = correct ? feedback : picked === null ? q.prompt : 'Try again. ' + q.hint;
  function choose(i: number) {
    setAnswer(q.options[i]);
    if (i === q.answerIndex) {
      if (index === questions.length - 1) window.scrollTo(0, 0);
      playSuccessSfx();
      onCheer?.(index === questions.length - 1 ? 'All 5 mutations spotted!' : 'Spot on!');
      voice.read(feedback);
    } else {
      playErrorSfx();
      voice.read('Try again. ' + q.hint);
    }
  }
  function advance() {
    setIndex(index + 1);
    setAnswer('');
    voice.read(questions[index + 1].prompt);
    window.scrollTo(0, 0);
  }
  return { q, correct, done, index, picked, choose, advance, prompt, total: questions.length };
}

function Round({
  round,
  title,
  guide,
  children,
  finish,
  footer,
}: {
  round: ReturnType<typeof useRound>;
  title: string;
  guide: ReactNode;
  children?: ReactNode;
  finish: ReactNode;
  footer?: ReactNode;
}) {
  const { q, correct, done, index, picked, choose, advance, total } = round;
  return (
    <section className="lesson-panel org-sheet">
      <div className="lesson-heading">
        <h2>{title}</h2>
        <span>
          {index + 1} of {total}
        </span>
      </div>
      <progress
        className="w-full h-2"
        aria-label="Solved"
        max={total}
        value={index + Number(correct)}
      />
      {children}
      {guide}
      {!correct && (
        <div className="lesson-choices single">
          {q.options.map((v, i) => (
            <button
              key={v}
              data-letter={'ABCD'[i]}
              data-result={picked === i ? 'wrong' : undefined}
              onClick={() => choose(i)}
            >
              <b>{'ABCD'[i]}</b>
              {v}
            </button>
          ))}
        </div>
      )}
      {done
        ? finish
        : correct && (
            <button className="lesson-next" onClick={advance}>
              Continue <ArrowRight />
            </button>
          )}
      {!correct && footer}
    </section>
  );
}

function Discussion({ items }: { items: string[] }) {
  return (
    <details className="discussion">
      <summary>Discuss with a partner</summary>
      <ol>
        {items.map((v) => (
          <li key={v}>{v}</li>
        ))}
      </ol>
    </details>
  );
}

function Sequence({ text, active = -1 }: { text: string; active?: number }) {
  const letters = text.split('');
  return (
    <div className="mut-sequence" role="img" aria-label={text.split('').join(' ')}>
      {letters.map((base, i) => (
        <b key={i} data-base={base} data-active={i === active}>
          {base}
        </b>
      ))}
    </div>
  );
}

function quizIllustration(prompt: string) {
  const sequences = prompt.match(/\b[ATCG](?: [ATCG]){2,}\b/g);
  if (sequences?.length !== 2) return;
  return {
    caption: 'What type of mutation is this?',
    visual: (
      <div className="mut-board">
        <span>Original DNA</span>
        <Sequence text={sequences[0].replaceAll(' ', '')} />
        <span>Changed copy</span>
        <Sequence text={sequences[1].replaceAll(' ', '')} />
      </div>
    ),
  };
}

function CardReference() {
  return (
    <details className="discussion mut-reference">
      <summary>
        <BookOpen size={16} />
        Review the four cards
      </summary>
      {cards.map(([title, description]) => (
        <p key={title}>
          <strong>{title}</strong> · {description}
        </p>
      ))}
    </details>
  );
}

function CellChange() {
  return (
    <div className="mut-word mut-cells">
      <svg
        viewBox="0 0 280 88"
        role="img"
        aria-label="Round red blood cell and sickle-shaped red blood cell"
      >
        <defs>
          <radialGradient id="red5" cx=".45" cy=".43">
            <stop stopColor="#9a2944" />
            <stop offset=".42" stopColor="#d64256" />
            <stop offset=".7" stopColor="#ff8d82" />
            <stop offset="1" stopColor="#c71d41" />
          </radialGradient>
          <linearGradient id="curve5" x2="0" y2="1">
            <stop stopColor="#ff9387" />
            <stop offset=".55" stopColor="#f74d59" />
            <stop offset="1" stopColor="#b62242" />
          </linearGradient>
        </defs>
        <ellipse cx="57" cy="44" rx="42" ry="32" fill="url(#red5)" transform="rotate(-20 57 44)" />
        <path
          d="M120 44H160M150 34L160 44L150 54"
          stroke="#b2c4ee"
          fill="none"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path d="M181 26Q239 77 266 8C272 89 195 101 181 26" fill="url(#curve5)" />
        <path
          d="M195 48Q229 78 257 39"
          stroke="#ff998c"
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
        />
      </svg>
      <Sequence text="GAG" active={1} />
      <span>→</span>
      <Sequence text="GTG" active={1} />
    </div>
  );
}

function isEdit(v: unknown): v is Edit {
  return (
    !!v &&
    typeof v === 'object' &&
    'sequence' in v &&
    stringValue(v.sequence) &&
    'action' in v &&
    stringValue(v.action) &&
    'position' in v &&
    integer(6)(v.position)
  );
}

type Phase = 'cards' | 'build' | 'edit' | 'table';

export default function Session5Mutations(props: SessionComponentProps) {
  const { session, narrationOn, onToggleNarration, onAddLabEntry, teacherUnlocked, onCheer } =
    props;
  const [step, setStep] = useState(0);
  const [phase, setPhase] = useActivity<Phase>(
    'phase',
    'cards',
    (v): v is Phase => v === 'cards' || v === 'build' || v === 'edit' || v === 'table',
  );
  const [seen, setSeen] = useActivity<number[]>('seen', [], list(integer(3)));
  const [selectedCard, setSelectedCard] = useActivity<number | null>(
    'selectedCard',
    null,
    optional(integer(3)),
  );
  const [built, setBuilt] = useActivity('built', 0, integer(6));
  const [baseBank] = useState(() => shuffled(['A', 'T', 'C', 'G']));
  const [mode, setMode] = useActivity('mode', 0, integer(2));
  const [position, setPosition] = useActivity<number | null>(
    'position',
    null,
    optional(integer(6)),
  );
  const [previewCopy, setPreviewCopy] = useActivity('previewCopy', 0, integer(2));
  const [copies, setCopies] = useActivity<(Edit | null)[]>(
    'copies',
    [null, null, null],
    list(optional(isEdit), 3),
  );
  const [draft, setDraft] = useActivity<Edit | null>('draft', null, optional(isEdit));
  const [written, setWritten] = useActivity('written', '', stringValue);
  const [error, setError] = useState('');
  const input = useRef<HTMLTextAreaElement>(null);
  const [logged, setLogged] = useActivity('logged', '', stringValue);
  const [starter, setStarter] = useActivity('starter', 0, integer(starters.length - 1));
  const [note, setNote] = useActivity('note', '', stringValue);
  const [saved, setSaved] = useActivity('saved', '', stringValue);
  const kind = kinds[mode];
  const inserting = mode === 1;
  const reflection = starters[starter] + ' ' + note.trim();
  const table = copies
    .map((v, i) => (v ? kinds[i] + ' · ' + v.action + ' · ' + v.sequence.split('').join(' ') : ''))
    .join('\n');

  const recordPrompt = 'Enter the copy below or write it on paper.';
  const labPrompt = {
    cards: selectedCard === null ? cardIntro : cards[selectedCard][1],
    build:
      built === original.length
        ? 'Original complete. Make three separate copies.'
        : built
          ? 'Choose base ' + (built + 1) + '.'
          : buildIntro,
    edit: draft
      ? error || recordPrompt
      : position === null
        ? instructions[mode]
        : selectionPrompt(position),
    table: compare,
  }[phase];

  const voice = useLessonVoice(narrationOn, labPrompt);
  const guide = <LessonVoice voice={voice} on={narrationOn} />;
  const identify = useRound(identifyQuestions, voice, onCheer);
  const quiz = useGuidedCheck(
    props,
    voice,
    step,
    setStep,
    go,
    <details className="discussion text-left">
      <summary>Research assignment</summary>
      <p>
        Use a science textbook or another reliable educational source to research causes of
        mutations. In your notebook, list each cause, one example and one way to protect yourself.
      </p>
    </details>,
    quizIllustration,
  );

  const exploreDone = copies.every(Boolean) && logged === table;
  const max = Math.max(
    props.checkpoint?.unlocked ?? 0,
    teacherUnlocked ? 2 : !exploreDone ? 0 : !identify.done ? 1 : 2,
  );

  function go(n: number) {
    if (n === step || (!teacherUnlocked && n > max)) return;
    if (step === 3) quiz.resetScore();
    setStep(n);
    voice.read([labPrompt, identify.prompt, quiz.prompt][n]);
    window.scrollTo(0, 0);
  }

  function move(nextPhase: Phase, caption: string) {
    setPhase(nextPhase);
    voice.read(caption);
    window.scrollTo(0, 0);
  }

  function selectionPrompt(i: number) {
    if (inserting)
      return i === 6
        ? 'Add a base after the last A.'
        : i === 0
          ? 'Add a base before the first A.'
          : 'Choose a base to insert between positions ' + i + ' and ' + (i + 1) + '.';
    return mode === 2
      ? 'Remove ' + original[i] + ' at position ' + (i + 1) + '?'
      : 'Choose a replacement for ' + original[i] + ' at position ' + (i + 1) + '.';
  }

  function selectPosition(i: number) {
    setPosition(i);
    voice.read(selectionPrompt(i));
  }

  function edit(i: number) {
    setError('');
    setMode(i);
    setDraft(null);
    setWritten('');
    setPosition(null);
    move('edit', instructions[i]);
  }

  function make(pos: number, base?: string) {
    setDraft(editCopy(kind, pos, base));
    window.scrollTo(0, 0);
    setWritten('');
    voice.read(recordPrompt);
    playSuccessSfx();
  }

  function record() {
    if (!draft) return;
    const feedback = sequenceFeedback(written, draft.sequence);
    if (feedback) {
      playErrorSfx();
      setError(feedback);
      input.current?.focus();
      voice.read(feedback);
      return;
    }
    const nextCopies = copies.map((c, i) => (i === mode ? draft : c));
    setCopies(nextCopies);
    playSuccessSfx();
    const empty = nextCopies.indexOf(null);
    if (empty < 0) {
      onCheer('All 3 mutated copies built!');
      move('table', compare);
    } else edit(empty);
  }

  function baseKey(v: string) {
    if (phase === 'build') {
      if (v !== original[built]) {
        playErrorSfx();
        voice.read('Try again. Look at position ' + (built + 1) + ' in the original.');
        return;
      }
      playSuccessSfx();
      setBuilt(built + 1);
      voice.read(
        built === 5
          ? 'Original complete. Make three separate copies.'
          : 'Correct. Choose base ' + (built + 2) + '.',
      );
    } else if (position !== null) make(position, v);
  }

  function nextBtn(label: string, click: () => void) {
    return (
      <button className="lesson-next" onClick={click}>
        {label}
        <ArrowRight />
      </button>
    );
  }

  const baseKeys = (
    <div className="mut-keys">
      {baseBank
        .filter(
          (v) => phase === 'build' || inserting || position === null || v !== original[position],
        )
        .map((v) => (
          <button key={v} onClick={() => baseKey(v)} data-base={v}>
            {v}
          </button>
        ))}
    </div>
  );

  return (
    <div className="anatomy organization mutations">
      <div className="flex items-center justify-between gap-2">
        <LessonTitle lesson={{ ...props, cheerMessage: null }} />
        <VoiceSwitch on={narrationOn} toggle={onToggleNarration} />
      </div>
      <nav aria-label="Lesson activities" className="org-progress">
        {session.stepLabels.map((label, i) => {
          const locked = !teacherUnlocked && i > max;
          const completed = step === 3 || (i === 0 && exploreDone) || (i === 1 && identify.done);
          return (
            <button
              key={label}
              aria-label={label}
              disabled={locked}
              data-done={completed && Math.min(2, step) !== i}
              aria-current={Math.min(2, step) === i ? 'step' : undefined}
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

      {step === 0 && phase === 'cards' && (
        <section className="lesson-panel org-sheet">
          <div className="lesson-heading">
            <h2>Explore mutations</h2>
            <span>{seen.length} of 4 opened</span>
          </div>
          <LabModel
            lesson={props}
            title="Mutation preview"
            model={{
              kind: 'mutation',
              before: preview[0],
              after: preview[selectedCard ?? 0],
              active: selectedCard ? 2 : -1,
            }}
            legend={
              selectedCard
                ? ['', 'C → G at position 3', 'A added at position 3', 'C removed at position 3'][
                    selectedCard
                  ]
                : 'Read the purple strand from left to right.'
            }
          >
            <div className="mut-board">
              <span>Original DNA</span>
              <Sequence
                text={original}
                active={selectedCard === 1 || selectedCard === 3 ? 2 : -1}
              />
              <span>Copy</span>
              <Sequence
                text={preview[selectedCard ?? 0]}
                active={selectedCard === 1 || selectedCard === 2 ? 2 : -1}
              />
            </div>
          </LabModel>
          {guide}
          <div className="mut-concepts">
            {cards.map(([title], i) => {
              return (
                <button
                  key={title}
                  data-seen={seen.includes(i)}
                  aria-pressed={i === selectedCard}
                  aria-label={title}
                  onClick={() => {
                    setSelectedCard(i);
                    if (!seen.includes(i)) {
                      const nextSeen = [...seen, i];
                      setSeen(nextSeen);
                      if (nextSeen.length === 4) onCheer('All four cards explored!');
                    }
                    voice.read(title + '. ' + cards[i][1]);
                  }}
                >
                  <span>
                    {title}
                    {seen.includes(i) && <CheckCircle2 size={13} aria-hidden />}
                  </span>
                  <small>{['Original example', 'Replace C with G', 'Add A', 'Remove C'][i]}</small>
                </button>
              );
            })}
          </div>
          {(seen.length === 4 || teacherUnlocked) &&
            nextBtn('Build the original', () => move('build', buildIntro))}
        </section>
      )}

      {step === 0 && phase === 'build' && (
        <section className="lesson-panel org-sheet">
          <div className="lesson-heading">
            <h2>Build the original</h2>
            <span>{built} of 6 bases</span>
          </div>
          <LabModel
            lesson={props}
            title="DNA template and copy"
            model={{
              kind: 'mutation',
              before: original,
              after: original.slice(0, built),
              active: built,
              building: true,
            }}
          >
            <div className="mut-board">
              <span>Original DNA</span>
              <Sequence text={original} active={built} />
              <span>Your sequence</span>
              <Sequence text={original.slice(0, built).padEnd(6, '·')} active={built} />
            </div>
          </LabModel>
          {guide}
          {built === 6 ? nextBtn('Make three copies', () => edit(0)) : baseKeys}
          <CardReference />
        </section>
      )}

      {step === 0 && phase === 'edit' && (
        <section className="lesson-panel org-sheet">
          <div className="lesson-heading">
            <h2>
              {draft
                ? 'Record your copy'
                : ['Replace one base', 'Add one base', 'Remove one base'][mode]}
            </h2>
            <span>Copy {mode + 1} of 3</span>
          </div>
          <ol className="mut-steps" aria-label="Copies">
            {kinds.map((k, i) => (
              <li key={k} data-ready={!!copies[i]} aria-current={mode === i ? 'step' : undefined}>
                {k}
              </li>
            ))}
          </ol>
          <LabModel
            lesson={props}
            title={kind}
            model={{
              kind: 'mutation',
              before: original,
              after: draft?.sequence ?? original,
              active: draft?.position ?? (inserting ? -1 : (position ?? -1)),
            }}
            legend={draft?.action}
            keepDiagram={!draft}
          >
            <div className={inserting && !draft ? 'mut-board mut-insert' : 'mut-board'}>
              <span>
                {inserting && !draft ? 'Choose an insertion point' : 'Original · 6 bases'}
              </span>
              {!draft && !inserting ? (
                <div className="mut-keys">
                  {original.split('').map((v, i) => (
                    <button
                      key={i}
                      data-base={v}
                      aria-pressed={position === i}
                      aria-label={'Base ' + (i + 1) + ' ' + v}
                      onClick={() => selectPosition(i)}
                    >
                      {v}
                      <small>{i + 1}</small>
                    </button>
                  ))}
                </div>
              ) : (
                <Sequence text={original} active={!inserting && draft ? draft.position : -1} />
              )}
              {inserting && !draft && (
                <div className="mut-keys mut-gaps">
                  {Array.from({ length: 7 }, (_, i) => (
                    <button
                      key={i}
                      aria-label={'Gap ' + (i + 1)}
                      aria-pressed={position === i}
                      onClick={() => selectPosition(i)}
                    >
                      <ArrowUp size={16} />
                      <small>{i + 1}</small>
                    </button>
                  ))}
                </div>
              )}
              {draft && (
                <>
                  <span>
                    {draft.action} · {original.length} → {draft.sequence.length} bases
                  </span>
                  <Sequence text={draft.sequence} active={mode === 2 ? -1 : draft.position} />
                </>
              )}
            </div>
          </LabModel>
          {guide}
          {draft ? (
            <>
              <label>
                Mutated sequence
                <GrowingTextarea
                  className="sequence-input"
                  rows={1}
                  autoComplete="off"
                  spellCheck={false}
                  autoCapitalize="characters"
                  maxLength={24}
                  fieldRef={input}
                  enterKeyHint="done"
                  aria-invalid={!!error}
                  value={written}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      record();
                    }
                  }}
                  onChange={(e) => {
                    setWritten(e.target.value);
                    if (error) {
                      setError('');
                      voice.read(recordPrompt);
                    }
                  }}
                  placeholder="Enter DNA bases"
                />
              </label>
              {nextBtn(written.trim() ? 'Check and record' : 'I wrote it on paper', record)}
              <button className="mut-secondary" onClick={() => edit(mode)}>
                Try a different edit
              </button>
            </>
          ) : (
            position !== null &&
            (mode === 2 ? nextBtn('Remove selected base', () => make(position)) : baseKeys)
          )}
          {!draft && <CardReference />}
          {copies.every(Boolean) && (
            <button className="mut-secondary" onClick={() => move('table', compare)}>
              Cancel and return to table
            </button>
          )}
        </section>
      )}

      {step === 0 && phase === 'table' && (
        <section className="lesson-panel org-sheet">
          <div className="lesson-heading">
            <h2>Compare your copies</h2>
            <span>3 of 3</span>
          </div>

          {copies[previewCopy] && (
            <>
              <div className="clue-switch" role="group" aria-label="Compare DNA copies">
                {kinds.map((k, i) => (
                  <button
                    key={k}
                    aria-pressed={previewCopy === i}
                    onClick={() => setPreviewCopy(i)}
                  >
                    {k}
                  </button>
                ))}
              </div>
              <LabModel
                lesson={props}
                title="DNA comparison"
                model={{
                  kind: 'mutation',
                  before: original,
                  after: copies[previewCopy].sequence,
                  active: copies[previewCopy].position,
                }}
              >
                <div className="mut-board">
                  <span>Original</span>
                  <Sequence
                    text={original}
                    active={previewCopy === 1 ? -1 : copies[previewCopy].position}
                  />
                  <span>{copies[previewCopy].action}</span>
                  <Sequence
                    text={copies[previewCopy].sequence}
                    active={previewCopy === 2 ? -1 : copies[previewCopy].position}
                  />
                </div>
              </LabModel>
            </>
          )}
          <table className="mut-table" aria-label="Your three DNA copies">
            <thead>
              <tr>
                <th>Mutation</th>
                <th>Edit</th>
                <th>Copy</th>
              </tr>
            </thead>
            <tbody>
              {copies.map(
                (v, i) =>
                  v && (
                    <tr key={i}>
                      <th scope="row">
                        <button aria-label={'Edit ' + kinds[i]} onClick={() => edit(i)}>
                          {kinds[i]} <Pencil size={12} />
                        </button>
                      </th>
                      <td>{v.action}</td>
                      <td>
                        <b>
                          {i === 2 ? (
                            v.sequence
                          ) : (
                            <>
                              {v.sequence.slice(0, v.position)}
                              <mark>{v.sequence[v.position]}</mark>
                              {v.sequence.slice(v.position + 1)}
                            </>
                          )}
                        </b>
                        <small>{v.sequence.length} bases</small>
                      </td>
                    </tr>
                  ),
              )}
            </tbody>
          </table>
          {guide}
          <Discussion items={discuss} />
          {nextBtn(logged === table ? 'Identify changes' : 'Save table and continue', () => {
            if (logged !== table) {
              onAddLabEntry({
                sessionId: 5,
                sessionTitle: session.title,
                title: 'Mutation Makers comparison table',
                originalDna: original,
                notes: table,
              });
              setLogged(table);
              onCheer('Table saved to Lab Log!');
            }
            setStep(1);
            voice.read(identify.prompt);
            window.scrollTo(0, 0);
          })}
        </section>
      )}

      {step === 1 && (
        <Round
          round={identify}
          title={identify.done ? 'Mutation effects' : 'Which mutation is it?'}
          guide={
            <LessonVoice
              voice={
                identify.picked === null
                  ? { ...voice, caption: 'Compare the two rows. What changed?' }
                  : voice
              }
              on={narrationOn}
            />
          }
          footer={
            copies.every(Boolean) && (
              <button
                className="mut-secondary"
                onClick={() => {
                  setStep(0);
                  move('table', compare);
                }}
              >
                Review my table
              </button>
            )
          }
          finish={
            <div className="mut-finish">
              <p>
                A gene mutation affects a gene. A chromosomal mutation can affect a larger section
                or the number of chromosomes. Changes may be harmful, helpful or have no noticeable
                effect.
              </p>
              <LabModel
                illustration
                lesson={props}
                title="Red blood cells"
                model={{ kind: 'redCells' }}
                legend={
                  <span className="model-pair">
                    <span>GAG · Disc</span>
                    <span>GTG · Sickle</span>
                  </span>
                }
              >
                <CellChange />
              </LabModel>
              <p>{scientist}</p>
              <details className="discussion">
                <summary>Lab Log reflection (optional)</summary>
                <div className="space-y-2 pt-2">
                  <div className="mut-starters" role="group" aria-label="Sentence starters">
                    {starters.map((v, i) => (
                      <button key={v} aria-pressed={starter === i} onClick={() => setStarter(i)}>
                        {v}…
                      </button>
                    ))}
                  </div>
                  <GrowingTextarea
                    rows={2}
                    value={note}
                    maxLength={500}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Write your reason or share aloud."
                  />
                </div>
              </details>
              {nextBtn(
                note.trim() && reflection !== saved
                  ? 'Save note and start check'
                  : 'Start knowledge check',
                () => {
                  if (note.trim() && saved !== reflection) {
                    onAddLabEntry({
                      sessionId: 5,
                      sessionTitle: session.title,
                      title: 'I am a scientist',
                      originalDna: 'GAG',
                      mutatedDna: 'GTG',
                      notes: reflection,
                    });
                    setSaved(reflection);
                  }
                  go(2);
                },
              )}
            </div>
          }
        >
          {!identify.done && (
            <LabModel
              illustration
              lesson={props}
              title="Compare the sequences"
              model={{
                kind: 'mutation',
                before: cases[identify.index][0],
                after: cases[identify.index][1],
                active: -1,
              }}
            >
              <div className="mut-board">
                <span>Original DNA</span>
                <Sequence text={cases[identify.index][0]} />
                <span>Changed copy</span>
                <Sequence text={cases[identify.index][1]} />
              </div>
            </LabModel>
          )}
        </Round>
      )}
      {quiz.content}
    </div>
  );
}
