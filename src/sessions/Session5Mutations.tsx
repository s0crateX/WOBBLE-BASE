import { GrowingTextarea } from '../components/GrowingTextarea';
import { useRef, useState, type ReactNode } from 'react';
import {
  ArrowRight,
  Baby,
  Cat,
  CheckCircle2,
  LockKeyhole,
  ShoppingCart,
  Sprout,
  Sun,
  Pencil,
  BookOpen,
  ArrowUp,
  ArrowLeftRight,
  Plus,
  Minus,
  Dna,
} from 'lucide-react';
import { LessonVoice, LessonTitle, VoiceSwitch, type Voice } from '../components/LessonVoice';
import { useLessonVoice } from '../hooks/useLessonVoice';
import { useGuidedCheck } from '../components/GuidedCheck';
import { playSuccessSfx, playErrorSfx } from '../lib/audio';
import { shuffled, shuffleQuiz } from '../lib/shuffle';
import { original, kinds, editCopy, sequenceFeedback, type Edit } from '../lib/mutationLesson';
import type { SessionComponentProps } from './types';
import './anatomy.css';
import './organization.css';
import './mutations.css';

const review = [
  [
    'Before a cell divides, DNA makes a ____ of itself.',
    'Copy',
    'Think about how each new cell gets the same instructions.',
    'Replication makes a copy of the DNA before division.',
  ],
  [
    'The enzyme that unzips the two DNA strands is ____.',
    'Helicase',
    'Which enzyme separates the strands at the fork?',
    'Helicase separates the two strands of DNA.',
  ],
  [
    'In DNA, adenine always pairs with ____.',
    'Thymine',
    'Remember the A–T base pair.',
    'Adenine pairs with thymine in DNA.',
  ],
  [
    'Each new DNA molecule has one old strand and one ____ strand.',
    'New',
    'The original strand serves as a template.',
    'Each copy keeps one original strand and one new strand.',
  ],
  [
    'If DNA is copied the wrong way, a ____ may happen.',
    'Mutation',
    'What do we call a change in the DNA sequence?',
    'A copying error that remains in the DNA can become a mutation.',
  ],
];
const words = [
  ['SUN', 'SON', 'U became O. Both words have three letters.'],
  ['CAT', 'CART', 'Adding R made a four-letter word.'],
  ['PLANT', 'PANT', 'Removing L left four letters.'],
];
const actions = ['Swapped a letter', 'Added a letter', 'Removed a letter'];
const cases = [
  [original, 'ATGGGA', 0, 'C became G at position 3. Both sequences have six bases.'],
  [original, 'ATCAGGA', 1, 'An extra A at position 4 brings the total to seven bases.'],
  [original, 'ATGGA', 2, 'Removing C at position 3 leaves five bases.'],
  ['GAG', 'GTG', 0, 'Only the middle base changed. The length stayed the same.'],
  ['CTAGCT', 'CTAGCCT', 1, 'One extra C increased the length from six to seven.'],
] as const;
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
const cardIntro =
  'Work in pairs. Tap all four cards to explore mutations before building your copies.';
const buildIntro = 'Tap the base cards in order to build the original sequence. A T C G G A.';
const instructions = [
  'Select a base, then replace it with a different one. Keep six bases.',
  'Choose the arrow where you want to add a base. Then choose a letter.',
  'Select one base to remove. Your copy will have five bases.',
];
const compare = 'Compare the three copies. Which changes affected the number of bases?';
const scientist =
  'A single letter changed in a gene, from GAG to GTG. Red blood cells changed shape. Is this small change worth studying? Why or why not?';
const starters = [
  'As a scientist, I think this change is worth studying because',
  'A small change in DNA matters because',
];
const discuss = [
  'How did the sequence change in each copy?',
  'Which changes affected the number of bases? Which did not?',
  'Did you correct an answer after checking it? What did you change?',
  'Think of the word pairs. How could one change affect the instructions in DNA?',
];
function activity(
  prompt: string,
  options: readonly string[],
  answerIndex: number,
  hint: string,
  explanation: string,
) {
  return { prompt, options: [...options], answerIndex, hint, explanation };
}
const reviewQuestions = review.map(([prompt, , hint, explanation], i) =>
  activity(
    prompt,
    review.map((r) => r[1]),
    i,
    hint,
    explanation,
  ),
);
const wordQuestions = words.map(([a, b, why], i) =>
  activity(
    'Compare ' + a.split('').join(' ') + ' and ' + b.split('').join(' ') + '. What changed?',
    actions,
    i,
    'Count the letters, then compare their positions.',
    why,
  ),
);
const identifyQuestions = cases.map(([a, b, i, why]) =>
  activity(
    a.split('').join(' ') + ' changes to ' + b.split('').join(' ') + '. Which mutation is it?',
    kinds,
    i,
    'Count both sequences. If they have the same length, look for a replacement.',
    why,
  ),
);

function useRound(source: typeof reviewQuestions, voice: Voice) {
  const [questions] = useState(() => shuffleQuiz(source));
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const q = questions[index];
  const correct = picked === q.answerIndex;
  const done = correct && index === questions.length - 1;
  const feedback = q.prompt.includes('____')
    ? q.explanation
    : q.options[q.answerIndex] + '. ' + q.explanation;
  const prompt = correct ? feedback : picked === null ? q.prompt : 'Try again. ' + q.hint;
  function choose(i: number) {
    setPicked(i);
    if (i === q.answerIndex) {
      playSuccessSfx();
      voice.read(feedback);
    } else {
      playErrorSfx();
      voice.read('Try again. ' + q.hint);
    }
  }
  function advance() {
    setIndex(index + 1);
    setPicked(null);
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
      {children ?? (
        <div className="mut-sentence">
          {q.prompt.split('____')[0]}
          <strong>{correct ? q.options[q.answerIndex].toLowerCase() : '____'}</strong>
          {q.prompt.split('____')[1]}
        </div>
      )}
      {guide}
      {!correct && (
        <div className={'lesson-choices ' + (children ? 'single' : 'mut-review')}>
          {q.options.map((v, i) => (
            <button
              key={v}
              data-result={picked === i ? 'wrong' : undefined}
              onClick={() => choose(i)}
            >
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
      {footer}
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
function WordPair({ index, solved }: { index: number; solved: boolean }) {
  const [a, b] = words[index];
  function emphasize(word: string, position: number) {
    if (!solved || position < 0) return word;
    return (
      <span>
        {word.slice(0, position)}
        <mark>{word[position]}</mark>
        {word.slice(position + 1)}
      </span>
    );
  }
  const [Before, After] = [
    [Sun, Baby],
    [Cat, ShoppingCart],
    [Sprout, Sprout],
  ][index];
  return (
    <div className="mut-word">
      <div>
        <Before />
        {emphasize(a, index === 1 ? -1 : 1)}
      </div>
      <ArrowRight />
      <div>
        {index === 2 ? (
          <svg aria-hidden="true" viewBox="0 0 40 40">
            <path
              d="M10 3H30L35 36H23L20 16L17 36H5Z M10 8H30"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinejoin="round"
            />
          </svg>
        ) : (
          <After />
        )}
        {emphasize(b, [1, 2, -1][index])}
      </div>
    </div>
  );
}
function Sequence({
  text,
  active = -1,
  gap = -1,
}: {
  text: string;
  active?: number;
  gap?: number;
}) {
  const letters = text.split('');
  if (gap >= 0) letters.splice(gap, 0, '');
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
const symbols = [Dna, ArrowLeftRight, Plus, Minus];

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

type Phase = 'cards' | 'build' | 'edit' | 'table' | 'identify';
export default function Session5Mutations(props: SessionComponentProps) {
  const { session, narrationOn, onToggleNarration, onAddLabEntry, teacherUnlocked } = props;
  const [step, setStep] = useState(0);
  const voice = useLessonVoice(narrationOn, review[0][0]);
  const guide = <LessonVoice voice={voice} on={narrationOn} />;
  const reviewRound = useRound(reviewQuestions, voice);
  const wordRound = useRound(wordQuestions, voice);
  const identify = useRound(identifyQuestions, voice);
  const [phase, setPhase] = useState<Phase>('cards');
  const [seen, setSeen] = useState<number[]>([]);
  const [selectedCard, setSelectedCard] = useState<number | null>(null);
  const [built, setBuilt] = useState(0);
  const [baseBank] = useState(() => shuffled(['A', 'T', 'C', 'G']));
  const [mode, setMode] = useState(0);
  const [position, setPosition] = useState<number | null>(null);
  const [copies, setCopies] = useState<(Edit | null)[]>([null, null, null]);
  const [draft, setDraft] = useState<Edit | null>(null);
  const [written, setWritten] = useState('');
  const [error, setError] = useState('');
  const input = useRef<HTMLTextAreaElement>(null);
  const [logged, setLogged] = useState('');
  const [starter, setStarter] = useState(0);
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState('');
  const [shared, setShared] = useState(false);
  const kind = kinds[mode];
  const inserting = mode === 1;
  const reflection = starters[starter] + ' ' + note.trim();
  const table = copies
    .map((v, i) => (v ? kinds[i] + ' · ' + v.action + ' · ' + v.sequence.split('').join(' ') : ''))
    .join('\n');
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
  const max = Math.max(props.checkpoint?.unlocked ?? 0, teacherUnlocked
    ? 4
    : !reviewRound.done
      ? 0
      : !wordRound.done
        ? 1
        : !identify.done || logged !== table
          ? 2
          : shared
            ? 4
            : 3);
  const recordPrompt =
    'Write your new sequence below or on paper. Check the order before recording it.';
  const labPrompt = {
    cards: selectedCard === null ? cardIntro : cards[selectedCard][1],
    build:
      built === original.length ? 'Original complete. Make three separate copies.' : buildIntro,
    edit: draft
      ? error || recordPrompt
      : position === null
        ? instructions[mode]
        : selectionPrompt(position),
    table: compare,
    identify: identify.prompt,
  }[phase];
  function go(n: number) {
    if (n === step || (n > max && !(step === 3 && n === 4))) return;
    if (n === 4) setShared(true);
    if (step === 5) quiz.resetScore();
    setStep(n);
    voice.read([reviewRound.prompt, wordRound.prompt, labPrompt, scientist, quiz.prompt][n]);
    window.scrollTo(0, 0);
  }
  function move(next: Phase, caption: string) {
    setPhase(next);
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
    const next = copies.map((c, i) => (i === mode ? draft : c));
    setCopies(next);
    playSuccessSfx();
    const empty = next.indexOf(null);
    if (empty < 0) move('table', compare);
    else edit(empty);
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
  function next(label: string, click: () => void) {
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
        <LessonTitle lesson={props} />
        <VoiceSwitch on={narrationOn} toggle={onToggleNarration} />
      </div>
      <nav aria-label="Lesson activities" className="org-progress">
        {[...session.stepLabels, 'Check'].map((label, i) => (
          <button
            key={label}
            aria-label={label}
            disabled={i > max}
            aria-current={Math.min(4, step) === i ? 'step' : undefined}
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
        <Round
          round={reviewRound}
          title="Complete the sentence"
          guide={
            <LessonVoice
              voice={
                reviewRound.picked === null
                  ? {
                      ...voice,
                      caption: 'Choose the missing word. Write the complete sentence on paper.',
                    }
                  : voice
              }
              on={narrationOn}
            />
          }
          finish={
            <>
              <Discussion
                items={['Which sentence was hardest? Why?', 'What do you think a mutation is?']}
              />
              {next('Spot the change', () => go(1))}
            </>
          }
        />
      )}
      {step === 1 && (
        <Round
          round={wordRound}
          title="Spot the change!"
          guide={
            <LessonVoice
              voice={
                wordRound.picked === null
                  ? {
                      ...voice,
                      caption: 'Work in pairs. Write what changed between the two words.',
                    }
                  : voice
              }
              on={narrationOn}
            />
          }
          finish={
            <>
              <Discussion
                items={[
                  'How did each word’s meaning change?',
                  'DNA uses A, T, C and G. What might happen if one letter changes?',
                ]}
              />
              {next('Open Mutation Makers', () => go(2))}
            </>
          }
        >
          <WordPair index={wordRound.index} solved={wordRound.correct} />
        </Round>
      )}
      {step === 2 && phase === 'cards' && (
        <section className="lesson-panel org-sheet">
          <div className="lesson-heading">
            <h2>Explore mutations</h2>
            <span>{seen.length} of 4 opened</span>
          </div>
          <div className="mut-concepts">
            {cards.map(([title], i) => {
              const Icon = symbols[i];
              return (
                <button
                  key={title}
                  data-seen={seen.includes(i)}
                  aria-pressed={i === selectedCard}
                  aria-label={title}
                  onClick={() => {
                    setSelectedCard(i);
                    if (!seen.includes(i)) setSeen([...seen, i]);
                    voice.read(title + '. ' + cards[i][1]);
                  }}
                >
                  <span className="mut-symbol">
                    <Icon size={19} />
                    {seen.includes(i) && <CheckCircle2 size={16} />}
                  </span>
                  <span>{title}</span>
                  <Sequence
                    text={['ATCG', 'ATGG', 'ATACG', 'ATG'][i]}
                    gap={i === 3 ? 2 : -1}
                    active={[-1, 2, 2, -1][i]}
                  />
                  <small>{['Original example', 'Replace C with G', 'Add A', 'Remove C'][i]}</small>
                </button>
              );
            })}
          </div>
          {guide}
          {seen.length === 4 && next('Build the original', () => move('build', buildIntro))}
        </section>
      )}
      {step === 2 && phase === 'build' && (
        <section className="lesson-panel org-sheet">
          <div className="lesson-heading">
            <h2>Build the original</h2>
            <span>{built} of 6 bases</span>
          </div>
          <div className="mut-board">
            <span>Original DNA</span>
            <Sequence text={original} active={built} />
            <span>Your sequence</span>
            <Sequence text={original.slice(0, built).padEnd(6, '·')} active={built} />
          </div>
          {guide}
          {built === 6 ? next('Make three copies', () => edit(0)) : baseKeys}
          <CardReference />
        </section>
      )}
      {step === 2 && phase === 'edit' && (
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
          <div className={inserting && !draft ? 'mut-board mut-insert' : 'mut-board'}>
            <span>{inserting && !draft ? 'Choose an insertion point' : 'Original · 6 bases'}</span>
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
              <Sequence
                text={original}
                gap={inserting && draft ? draft.position : -1}
                active={!inserting && draft ? draft.position : -1}
              />
            )}
            {inserting && !draft && (
              <>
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
              </>
            )}
            {draft && (
              <>
                <span>
                  {draft.action} · {draft.sequence.length} bases
                </span>
                <Sequence
                  text={draft.sequence}
                  gap={mode === 2 ? draft.position : -1}
                  active={mode === 2 ? -1 : draft.position}
                />
              </>
            )}
          </div>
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
                  placeholder="Type here or write on paper"
                />
              </label>
              {next(written.trim() ? 'Check and record' : 'I wrote it on paper', record)}
              <button className="mut-secondary" onClick={() => edit(mode)}>
                Try a different edit
              </button>
            </>
          ) : (
            position !== null &&
            (mode === 2 ? next('Remove selected base', () => make(position)) : baseKeys)
          )}
          {!draft && <CardReference />}
          {copies.every(Boolean) && (
            <button className="mut-secondary" onClick={() => move('table', compare)}>
              Cancel and return to table
            </button>
          )}
        </section>
      )}
      {step === 2 && phase === 'table' && (
        <section className="lesson-panel org-sheet">
          <div className="lesson-heading">
            <h2>Compare your copies</h2>
            <span>3 of 3</span>
          </div>
          <div className="mut-board">
            <span>Original DNA</span>
            <Sequence text={original} />
          </div>
          <table className="mut-table" aria-label="Your three DNA copies">
            <thead>
              <tr>
                <th>Type of mutation</th>
                <th>What I did</th>
                <th>Mutated sequence</th>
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
          {next(
            logged === table ? 'Step 2 · Identify changes' : 'Save table and start Step 2',
            () => {
              if (logged !== table) {
                onAddLabEntry({
                  sessionId: 5,
                  sessionTitle: session.title,
                  title: 'Mutation Makers comparison table',
                  originalDna: original,
                  notes: table,
                });
                setLogged(table);
              }
              move('identify', identify.prompt);
            },
          )}
        </section>
      )}
      {step === 2 && phase === 'identify' && (
        <Round
          round={identify}
          title="Which mutation is it?"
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
            <button className="mut-secondary" onClick={() => move('table', compare)}>
              Review my table
            </button>
          }
          finish={
            <>
              <p>
                A gene mutation affects a gene. A chromosomal mutation can affect a larger section
                or the number of chromosomes. Changes may be harmful, helpful or have no noticeable
                effect.
              </p>
              <Discussion items={discuss} />
              {next('I am a scientist', () => go(3))}
            </>
          }
        >
          <div className="mut-board">
            <span>Step 2 · Original</span>
            <Sequence text={cases[identify.index][0]} />
            <span>Changed copy</span>
            <Sequence text={cases[identify.index][1]} />
          </div>
        </Round>
      )}
      {step === 3 && (
        <section className="lesson-panel org-sheet mut-scientist">
          <div className="lesson-heading">
            <h2>I am a scientist</h2>
            <span>Red blood cells</span>
          </div>
          <CellChange />
          {guide}
          <div className="mut-starters" role="group" aria-label="Sentence starters">
            {starters.map((v, i) => (
              <button
                key={v}
                aria-pressed={starter === i}
                onClick={() => {
                  setStarter(i);
                  voice.read(scientist + ' ' + v + '…');
                }}
              >
                {v}…
              </button>
            ))}
          </div>
          <label>
            Finish your sentence
            <GrowingTextarea
              rows={2}
              value={note}
              maxLength={500}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Write your reason or share it aloud."
            />
          </label>
          {next(
            note.trim() && reflection !== saved
              ? 'Save reflection and start check'
              : note.trim()
                ? 'Start knowledge check'
                : 'I shared my answer aloud',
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
              go(4);
            },
          )}
        </section>
      )}
      {quiz.content}
    </div>
  );
}
