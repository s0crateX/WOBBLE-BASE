import { GrowingTextarea } from '../components/GrowingTextarea';
import './anatomy.css';
import './organization.css';
import { useState, useEffect, useRef } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  BookOpen,
  RotateCcw,
  MessageCircle,
  Check,
  X,
  LockKeyhole,
} from 'lucide-react';
import { shuffled, scrambled } from '../lib/shuffle';
import { playSuccessSfx, playErrorSfx, playTapSfx } from '../lib/audio';
import { useLessonVoice } from '../hooks/useLessonVoice';
import { LessonVoice, LessonTitle, VoiceSwitch } from '../components/LessonVoice';
import { useGuidedCheck } from '../components/GuidedCheck';
import { ZoomDiagram } from '../components/ZoomDiagram';
import { PictureCards, cardIntro } from '../components/PictureCards';
import type { SessionComponentProps } from './types';

const review = [
  {
    prompt: 'DNA has the shape of a double helix.',
    real: true,
    fact: 'The two strands twist around each other like a spiral staircase.',
  },
  {
    prompt: 'The sides of the DNA ladder are made of nitrogenous bases.',
    real: false,
    fact: 'Sugar and phosphate form the sides. Paired bases form the rungs.',
  },
  {
    prompt: 'Adenine pairs with thymine.',
    real: true,
    fact: 'Adenine pairs with thymine, and cytosine pairs with guanine.',
  },
  { prompt: 'DNA has only one strand.', real: false, fact: 'The double helix has two strands.' },
  {
    prompt: 'DNA stores the instructions for traits.',
    real: true,
    fact: 'The order of the bases stores genetic information.',
  },
];
const levels = [
  {
    name: 'Cell',
    fact: 'Most human cells contain a full set of genetic instructions. Find the purple nucleus in this animal cell.',
    detail:
      'The cell is the basic unit of life. Most cells in your body contain a full set of genetic instructions. The outer membrane controls what enters and leaves.',
  },
  {
    name: 'Nucleus',
    fact: 'The nucleus protects most of the DNA in a human cell. Inside it, DNA is organized into chromosomes.',
    detail:
      'The nuclear envelope has tiny pores. They allow materials to move between the nucleus and the rest of the cell.',
  },
  {
    name: 'Chromosome',
    fact: 'A chromosome contains DNA wrapped around proteins. Most human body cells have 23 pairs of chromosomes.',
    detail:
      'A chromosome contains many genes. You usually inherit one chromosome in each pair from each parent. There are 22 pairs of autosomes and one pair of sex chromosomes. The X shows a copied chromosome during cell division.',
  },
  {
    name: 'DNA',
    fact: 'DNA wraps around proteins called histones. The order of its four bases stores genetic information.',
    detail:
      'DNA stands for deoxyribonucleic acid. The sugar and phosphate backbones twist around base pairs held by hydrogen bonds. Adenine pairs with thymine and cytosine pairs with guanine. DNA from one human body cell would stretch about six feet.',
  },
  {
    name: 'Gene',
    fact: 'A gene is a section of DNA. Many genes contain instructions for making proteins that influence traits.',
    detail:
      'For a protein-coding gene, groups of three bases specify the order of amino acids in a protein. A change in the sequence can affect the protein and a trait. Many traits also depend on the environment.',
  },
];

const starters = [
  'DNA is important because',
  'Genes and chromosomes work together to',
  'Knowing this helps us understand',
  'I value learning this because',
];
const reflection =
  'Write at least two sentences about why DNA, genes and chromosomes matter to you and how traits pass from parents to offspring.';
const ladderIntro =
  'Work in a group of two or three pairs. Arrange and label the five levels from largest to smallest.';
const hints = [
  'Start with a whole living unit.',
  'Which compartment protects chromosomes?',
  'Find the package made of DNA and proteins.',
  'Which molecule forms the double helix?',
  'Which part is a section of that molecule?',
];
const processing = [
  'Which level is biggest? Which is smallest?',
  'What is inside the nucleus?',
  'What is a gene part of?',
  'Which level carries instructions for traits?',
  'Did you change your order after checking it? What changed?',
  'Why is it useful to know the order of these levels?',
];

type Step = 0 | 1 | 2 | 3 | 4 | 5;

function Assignment() {
  return (
    <details className="assignment">
      <summary>Assignment · 15 points</summary>
      <p>
        On short bond paper, write a slogan about DNA, genes or chromosomes. Attach a separate sheet
        with two sentences explaining the slogan.
      </p>
      <ul>
        <li>Accurate science about your topic · 5 points</li>
        <li>Original, neat and readable design · 5 points</li>
        <li>Clear explanation using a lesson term · 5 points</li>
      </ul>
    </details>
  );
}
function Discuss({ questions }: { questions: string[] }) {
  return (
    <details className="discussion">
      <summary>
        <MessageCircle size={16} />
        Discuss together
      </summary>
      <ol>
        {questions.map((q) => (
          <li key={q}>{q}</li>
        ))}
      </ol>
    </details>
  );
}
export function Session2Organization(props: SessionComponentProps) {
  const { session, narrationOn, onToggleNarration, teacherUnlocked, onAddLabEntry } = props;
  const [step, setStep] = useState<Step>(0);
  const [reviewChoices] = useState(() => review.map(() => shuffled([true, false])));
  const [item, setItem] = useState(0);
  const [solved, setSolved] = useState<number[]>([]);
  const [cardsDone, setCardsDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [choices] = useState(() => scrambled(levels.map((_, i) => i)));
  const [order, setOrder] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);
  const [lab, setLab] = useState(false);
  const [zoom, setZoom] = useState(0);
  const [visited, setVisited] = useState([0]);
  const [expanded, setExpanded] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState('');
  const [paper, setPaper] = useState(false);
  const voice = useLessonVoice(narrationOn, review[0].prompt);
  const quiz = useGuidedCheck(props, voice, step, setStep, go, <Assignment />);
  const guide = <LessonVoice voice={voice} on={narrationOn} />;
  const current = review[item];
  const done = solved.includes(item);
  const complete = solved.length === 5;
  const level = levels[zoom];
  const right = checked && order.length === 5 && order.every((id, i) => id === i);
  const sentences = note
    .trim()
    .split(/[.!?。！？]+|\n+/)
    .filter(
      (part) => part.trim().split(/\s+/).length >= 2 && !starters.includes(part.trim()),
    ).length;
  const recorded = !!saved && saved === note.trim();
  const maxStep = Math.max(props.checkpoint?.unlocked ?? 0, teacherUnlocked
    ? 4
    : !complete
      ? 0
      : !cardsDone
        ? 1
        : !right || visited.length !== 5
          ? 2
          : !recorded && !paper
            ? 3
            : 4);
  useEffect(() => {
    if (!expanded) return;
    const el = modal.current!;
    const overflow = document.body.style.overflow;
    el.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      el.close();
      document.body.style.overflow = overflow;
    };
  }, [expanded]);
  function go(next: Exclude<Step, 5>) {
    if (next === step || busy || next > maxStep) return;
    if (step === 5) quiz.resetScore();
    setStep(next);
    voice.read(
      [
        done ? current.fact : current.prompt,
        cardsDone
          ? 'How are the five words connected? Which structures hold the instructions for traits? Why?'
          : cardIntro,
        lab ? level.fact : ladderIntro,
        reflection,
        quiz.prompt,
      ][next],
    );
    window.scrollTo(0, 0);
  }
  function showStatement(i: number) {
    setItem(i);
    voice.read(solved.includes(i) ? review[i].fact : review[i].prompt);
  }
  function answer(value: boolean) {
    if (done) return;
    if (value !== current.real) {
      playErrorSfx();
      voice.read('Try again. ' + current.fact);
      return;
    }
    playSuccessSfx();
    setSolved((prev) => [...prev, item]);
    voice.read('Correct! ' + current.fact);
  }
  function visit(i: number) {
    playTapSfx();
    setZoom(i);
    setVisited((prev) => (prev.includes(i) ? prev : [...prev, i]));
    voice.read(levels[i].fact);
  }
  function changeOrder(next: number[]) {
    setOrder(next);
    setChecked(false);
    voice.read(
      next.length === 5
        ? 'Check your ladder. Tap a label to remove it if you want to make a change.'
        : next.length
          ? levels[next[next.length - 1]].name + '. Choose the next level.'
          : ladderIntro,
    );
  }
  function check() {
    const wrong = order.findIndex((id, i) => id !== i);
    setChecked(true);
    if (wrong === -1) {
      playSuccessSfx();
      voice.read(
        'Correct! A cell contains a nucleus. Inside are chromosomes made of DNA and proteins. Genes are sections of DNA.',
      );
    } else {
      playErrorSfx();
      voice.read('Check level ' + (wrong + 1) + '. ' + hints[wrong] + ' Tap a label to remove it.');
    }
  }
  function save() {
    if (sentences < 2 || recorded) return;
    onAddLabEntry({
      sessionId: 2,
      sessionTitle: session.title,
      title: 'Gene-ius Thoughts',
      traitOrEffect: note.trim(),
    });
    setSaved(note.trim());
    playSuccessSfx();
    voice.read('Your reflection is saved in the Lab Log.');
  }
  const viewer = (
    <>
      <div className="scope-view">
        <div className="scope-title">
          <h2>{level.name}</h2>
          <span>{visited.length} of 5 explored</span>
          <button
            aria-label={expanded ? 'Exit fullscreen' : 'Fullscreen model'}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
          </button>
        </div>
        <ZoomDiagram zoomIdx={zoom} level={level} />
        <div className="scope-range">
          <button aria-label="Zoom out" disabled={!zoom} onClick={() => visit(zoom - 1)}>
            <ChevronLeft />
          </button>
          <input
            type="range"
            aria-label="Zoom level"
            aria-valuetext={level.name}
            min="0"
            max="4"
            value={zoom}
            onChange={(e) => visit(+e.target.value)}
          />
          <button aria-label="Zoom in" disabled={zoom === 4} onClick={() => visit(zoom + 1)}>
            <ChevronRight />
          </button>
        </div>
      </div>
      <div className="lesson-stack">
        <div className="scope-tabs">
          {levels.map((l, i) => (
            <button
              key={l.name}
              aria-pressed={zoom === i}
              data-visited={visited.includes(i)}
              onClick={() => visit(i)}
            >
              {l.name}
            </button>
          ))}
        </div>
        {guide}
        <div className="lesson-panel">
          <details key={zoom} className="discussion">
            <summary>Look closer</summary>
            <p>{level.detail}</p>
            <p>These illustrations are not drawn to scale.</p>
          </details>
        </div>
        {!expanded && (visited.length === 5 || teacherUnlocked) && (
          <button className="lesson-next" onClick={() => go(3)}>
            Write your reflection <ArrowRight />
          </button>
        )}
      </div>
    </>
  );

  return (
    <div className="anatomy organization">
      <div className="flex items-center justify-between gap-2">
        <LessonTitle lesson={props} />
        <VoiceSwitch on={narrationOn} toggle={onToggleNarration} />
      </div>
      <nav aria-label="Lesson activities" className="org-progress">
        {[...session.stepLabels, 'Match'].map((name, i) => (
          <button
            key={name}
            aria-label={name}
            disabled={busy || i > maxStep}
            aria-current={Math.min(step, 4) === i ? 'step' : undefined}
            onClick={() => go(i as Exclude<Step, 5>)}
          >
            {i > maxStep ? (
              <LockKeyhole size={12} />
            ) : i < step ? (
              <CheckCircle2 size={14} />
            ) : (
              <b>{i + 1}</b>
            )}
            {name}
          </button>
        ))}
      </nav>
      {step === 0 && (
        <section className="lesson-panel org-sheet">
          <div className="lesson-heading">
            <h2>Reyal or DNAtotoo?</h2>
            <span>{solved.length} of 5 solved</span>
          </div>
          <p>
            Listen to the statement. When your teacher says “Go!”, call out your answer, then tap
            it.
          </p>
          <div className="review-steps">
            {review.map((q, i) => (
              <button
                key={i}
                aria-label={'Statement ' + (i + 1)}
                aria-pressed={item === i}
                onClick={() => showStatement(i)}
              >
                {solved.includes(i) ? <CheckCircle2 size={16} /> : i + 1}
              </button>
            ))}
          </div>
          <div className="statement">
            <svg viewBox="0 0 300 86" aria-hidden="true">
              {Array.from({ length: 23 }, (_, i) => {
                const x = 18 + i * 12;
                const h = 27 * Math.cos((i * Math.PI) / 7);
                return (
                  <path
                    key={i}
                    d={'M' + x + ' ' + (43 - h) + 'v' + h * 2}
                    stroke={['#36b8f5', '#ffbd28', '#f657a2', '#19bb91'][i % 4]}
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                );
              })}
              {[1, -1].map((sign) => (
                <polyline
                  key={sign}
                  points={Array.from(
                    { length: 133 },
                    (_, i) => 18 + i * 2 + ',' + (43 + sign * 27 * Math.cos((i * Math.PI) / 42)),
                  ).join(' ')}
                  stroke={sign === 1 ? '#714bdf' : '#342577'}
                  strokeWidth="7"
                  strokeLinecap="round"
                  fill="none"
                />
              ))}
            </svg>
            {voice.caption !== current.prompt && <strong>{current.prompt}</strong>}
            {guide}
          </div>
          <div className="review-votes">
            {reviewChoices[item].map((v) => (
              <button
                key={String(v)}
                disabled={done}
                data-answer={v}
                data-right={done && current.real === v}
                onClick={() => answer(v)}
              >
                <span>
                  {v ? 'REYAL' : 'DNAtotoo'}
                  <small>{v ? 'True' : 'False'}</small>
                </span>
              </button>
            ))}
          </div>
          {done && !complete && (
            <button
              className="lesson-next"
              onClick={() => showStatement(review.findIndex((_, i) => !solved.includes(i)))}
            >
              Next statement <ArrowRight />
            </button>
          )}
          {complete && (
            <button className="lesson-next" onClick={() => go(1)}>
              Pick My Card! <ArrowRight />
            </button>
          )}
          <Discuss
            questions={[
              'What are the parts of a DNA molecule?',
              'What does DNA do inside a living thing?',
            ]}
          />
        </section>
      )}
      <div hidden={step !== 1}>
        <PictureCards
          voice={voice}
          on={narrationOn}
          completed={() => setCardsDone(true)}
          next={() => go(2)}
          busy={setBusy}
        />
      </div>
      {step === 2 &&
        (!lab ? (
          <section className="lesson-panel org-sheet">
            <div className="lesson-heading">
              <h2>The Ladder of Life</h2>
              <span>{order.length} of 5 placed</span>
            </div>
            {guide}
            <ol className="ladder">
              {levels.map((_, i) => {
                const id = order[i];
                return (
                  <li
                    key={i}
                    aria-current={order.length === i ? 'step' : undefined}
                    data-wrong={checked && id !== i}
                  >
                    <b>{i + 1}</b>
                    {id == null ? (
                      <span>{i === 0 ? 'Largest' : i === 4 ? 'Smallest' : 'Choose a label'}</span>
                    ) : (
                      <button
                        disabled={right}
                        onClick={() => changeOrder(order.filter((n) => n !== id))}
                      >
                        {levels[id].name}
                        {right ? <CheckCircle2 size={16} /> : <X size={15} />}
                      </button>
                    )}
                  </li>
                );
              })}
            </ol>
            {!right && (
              <div className="lesson-choices">
                {choices.map((i) => (
                  <button
                    key={i}
                    disabled={order.includes(i)}
                    onClick={() => changeOrder([...order, i])}
                  >
                    {levels[i].name}
                  </button>
                ))}
                <button onClick={() => changeOrder([])} disabled={!order.length}>
                  <RotateCcw size={14} />
                  Reset
                </button>
              </div>
            )}
            {order.length === 5 && !right && (
              <button className="lesson-next" onClick={check}>
                Check order <Check />
              </button>
            )}
            {(right || teacherUnlocked) && (
              <>
                <Discuss questions={processing} />
                <button
                  className="lesson-next"
                  onClick={() => {
                    setLab(true);
                    visit(zoom);
                    window.scrollTo(0, 0);
                  }}
                >
                  Explore in Zoom Lab <ArrowRight />
                </button>
              </>
            )}
          </section>
        ) : expanded ? (
          <dialog
            ref={modal}
            className="scope-modal"
            aria-label="Expanded Zoom Lab"
            onCancel={() => setExpanded(false)}
          >
            <div className="lesson-columns">{viewer}</div>
          </dialog>
        ) : (
          <>
            <div className="lesson-columns">{viewer}</div>
            <button
              className="quiet"
              onClick={() => {
                setLab(false);
                voice.read(ladderIntro);
              }}
            >
              <ChevronLeft size={15} />
              Back to ladder
            </button>
          </>
        ))}
      {step === 3 && (
        <section className="lesson-panel org-sheet">
          <h2>Gene-ius Thoughts</h2>
          {guide}
          <details className="discussion">
            <summary>Use a sentence starter</summary>
            <div className="lesson-choices single">
              {starters.map((text) => (
                <button
                  key={text}
                  onClick={() => {
                    setNote((prev) => (prev.trim() ? prev.trim() + '\n' + text + ' ' : text + ' '));
                    setPaper(false);
                    voice.read(text);
                    document.getElementById('org-note')?.focus();
                  }}
                >
                  {text}…
                </button>
              ))}
            </div>
          </details>
          <GrowingTextarea
            id="org-note"
            aria-label="Your reflection"
            placeholder="Write your two sentences here…"
            value={note}
            rows={5}
            onChange={(e) => {
              setNote(e.target.value);
              setPaper(false);
            }}
          />
          <small>
            {Math.min(sentences, 2)} of 2 sentences · End each with punctuation or a new line.
          </small>
          <button className="save-note" disabled={recorded || sentences < 2} onClick={save}>
            <BookOpen size={16} />
            {recorded ? 'Saved to Lab Log' : 'Save to Lab Log'}
          </button>
          <label className="practice">
            <input type="checkbox" checked={paper} onChange={(e) => setPaper(e.target.checked)} />I
            wrote at least two sentences in my notebook.
          </label>
          {(recorded || paper || teacherUnlocked) && (
            <button className="lesson-next" onClick={() => go(4)}>
              Match It Up! <ArrowRight />
            </button>
          )}
        </section>
      )}
      {quiz.content}
    </div>
  );
}
