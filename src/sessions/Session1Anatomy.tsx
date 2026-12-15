import { scrambled, shuffled } from '../lib/shuffle';
import './anatomy.css';
import { useGuidedCheck } from '../components/GuidedCheck';
import { useState } from 'react';
import { ArrowRight, CheckCircle2, LockKeyhole, Leaf } from 'lucide-react';
import './organization.css';
import { LadderLabels } from '../components/LadderLabels';
import { DnaPuzzle } from '../components/DnaPuzzle';
import { DnaExplorer } from '../components/DnaExplorer';
import { LessonVoice, LessonTitle, VoiceSwitch } from '../components/LessonVoice';
import { useLessonVoice } from '../hooks/useLessonVoice';
import { playErrorSfx, playSuccessSfx, playTapSfx } from '../lib/audio';
import type { SessionComponentProps } from './types';

const habitats = [
  [
    'Tropical rainforest',
    'Tall trees shelter wild animals here. Rain falls throughout much of the year.',
    'A tree is living. Rainwater is nonliving.',
  ],
  [
    'Mangrove forest',
    'Salt water flows around the roots of mangrove trees where young fish shelter.',
    'A fish is living. Salt water is nonliving.',
  ],
  [
    'Coral reef',
    'Underwater, colorful corals provide homes for many marine animals.',
    'Coral is a living animal. Sunlight is nonliving.',
  ],
  [
    'Freshwater wetland',
    'Water covers the ground for long periods. Reeds grow in the shallow fresh water.',
    'A reed is living. The water is nonliving.',
  ],
];
const warmup = 'Guess the Philippine ecosystem. Then name one living and one nonliving thing.';
const assignment = (
  <details className="discussion text-left">
    <summary>Scientist research assignment</summary>
    <p>
      Use a science textbook or another reliable educational source to research one scientist who
      helped discover the structure of DNA. In your notebook, write the scientist’s name, their
      contribution and one interesting fact.
    </p>
  </details>
);
const pieces = [
  {
    name: 'Sugar-phosphate rails',
    color: '#7951eb',
    hint: 'Start with the two outer rails. Each one alternates between sugar and phosphate.',
  },
  {
    name: 'Base pairs',
    color: '#2fa8ff',
    hint: 'Add the rungs. Adenine pairs with thymine, and cytosine pairs with guanine.',
  },
  {
    name: 'Hydrogen bonds',
    color: '#e6318a',
    hint: 'Connect the paired bases with hydrogen bonds. Some pairs need two bonds and others need three.',
  },
  {
    name: 'Double helix twist',
    color: '#18ad80',
    hint: 'Twist the two strands around each other to form the double helix.',
  },
];
const labels = [
  {
    name: 'Phosphate group',
    fact: 'The orange group links neighboring sugars along the backbone.',
  },
  {
    name: 'Deoxyribose sugar',
    fact: 'The purple pentagon represents the sugar attached to a base.',
  },
  { name: 'Nitrogenous base', fact: 'The sequence of these bases carries genetic information.' },
  { name: 'Hydrogen bonds', fact: 'These small bridges hold paired bases together.' },
  { name: 'Nucleotide', fact: 'One sugar, one phosphate and one base make a nucleotide.' },
];
const introduction =
  'DNA carries genetic information. Build its twisted ladder by choosing the pieces in order. Which piece forms the two outer sides?';
const labIntro =
  'In groups of three to five, spend five minutes exploring. Tap the model or choose a part below. Find all five parts.';
const labelIntro = 'Tap a numbered circle, then choose the matching name.';

export function Session1Anatomy(props: SessionComponentProps) {
  const { session, teacherUnlocked, narrationOn, onToggleNarration } = props;
  const [step, setStep] = useState<0 | 1 | 2 | 3 | 4 | 5>(0);
  const [habitat, setHabitat] = useState(0);
  const [options] = useState(() => habitats.map(() => shuffled(habitats.map((h) => h[0]))));
  const [guess, setGuess] = useState('');
  const [answer, clue, example] = habitats[habitat];
  const solved = guess === answer;
  const recalled = solved && habitat === habitats.length - 1;
  const [pieceOrder] = useState(() => scrambled(pieces.map((_, i) => i)));
  const [labelOrder] = useState(() => scrambled(labels.map((_, i) => i + 1)));
  const [count, setCount] = useState(0);
  const [found, setFound] = useState<string[]>([]);
  const [matched, setMatched] = useState<Record<number, boolean>>({});
  const [marker, setMarker] = useState<number | null>(null);
  const voice = useLessonVoice(narrationOn, warmup + ' ' + habitats[0][1]);
  const numLabels = Object.keys(matched).length;
  const maxStep = Math.max(props.checkpoint?.unlocked ?? 0, !recalled ? 0 : count < 4 ? 1 : found.length < 5 ? 2 : numLabels < 5 ? 3 : 4);
  const quiz = useGuidedCheck(props, voice, step, setStep, go, assignment);
  function go(next: 0 | 1 | 2 | 3 | 4) {
    if (next === step || (!teacherUnlocked && next > maxStep)) return;
    if (step === 5) quiz.resetScore();
    setStep(next);
    setMarker(null);
    voice.read(
      [
        solved ? answer + '. ' + example : warmup + ' ' + clue,
        count === 4
          ? 'You assembled the double helix. Open the lab to explore it.'
          : count
            ? pieces[count].hint
            : introduction,
        found.length === 5 ? 'You found all five parts. Try labeling the ladder.' : labIntro,
        numLabels === 5 ? 'All five labels are correct. You are ready for the quiz.' : labelIntro,
        quiz.prompt,
      ][next],
    );
    if (
      next === 2 &&
      window.matchMedia('(orientation: landscape) and (max-height:540px)').matches
    ) {
      requestAnimationFrame(() =>
        document.querySelector('.explorer')?.scrollIntoView({ block: 'start' }),
      );
    } else window.scrollTo(0, 0);
  }
  function place(i: number) {
    if (i !== count) {
      playErrorSfx();
      voice.read('Try again. ' + pieces[count].hint);
      return;
    }
    playSuccessSfx();
    setCount(count + 1);
    voice.read(
      [
        'The rails form the backbone. What makes the rungs?',
        'The bases are in place. What holds each pair together?',
        'Two bonds hold adenine and thymine together. Three hold cytosine and guanine together. What gives DNA its shape?',
        'You built a double helix! How are the parts arranged? Why might this shape help DNA make a copy?',
      ][i],
    );
  }
  function match(n: number) {
    if (marker === null) {
      voice.read('Choose a numbered circle on the diagram first.');
      return;
    }
    if (n !== marker) {
      playErrorSfx();
      voice.read('Take another look at number ' + marker + '. ' + labels[marker - 1].fact);
      return;
    }
    playSuccessSfx();
    setMatched((prev) => ({ ...prev, [n]: true }));
    setMarker(null);
    voice.read(
      'Correct! ' +
        labels[n - 1].name +
        '. ' +
        labels[n - 1].fact +
        (numLabels === 4
          ? ' All five labels are complete. Draw and label a double helix on paper using the sketch guide below.'
          : ''),
    );
  }
  const guide = <LessonVoice voice={voice} on={narrationOn} />;
  return (
    <div className="anatomy organization">
      <div className="flex items-center justify-between gap-2">
        <LessonTitle lesson={props} />
        <VoiceSwitch on={narrationOn} toggle={onToggleNarration} />
      </div>
      <nav aria-label="Lesson activities" className="org-progress">
        {[...session.stepLabels, 'Check'].map((label, i) => {
          const locked = !teacherUnlocked && i > maxStep;
          return (
            <button
              key={label}
              aria-label={label}
              disabled={locked}
              aria-current={Math.min(step, 4) === i ? 'step' : undefined}
              onClick={() => go(i as 0 | 1 | 2 | 3 | 4)}
            >
              {locked ? (
                <LockKeyhole size={12} />
              ) : i < step ? (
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
        <section className="lesson-panel org-sheet">
          <div className="lesson-heading">
            <h2>Guess the ecosystem</h2>
            <span>{habitat + 1} of 4</span>
          </div>
          <div className="rounded-2xl bg-[#152343] p-5 text-white">
            <div className="flex items-center gap-2 text-sm font-bold text-[#80efce]">
              <Leaf size={18} /> Philippine ecosystems
            </div>
            <p className="mt-3 font-semibold">{clue}</p>
          </div>
          <div className="lesson-choices">
            {options[habitat].map((v) => (
              <button
                key={v}
                disabled={solved}
                data-result={guess === v ? (solved ? 'correct' : 'wrong') : undefined}
                onClick={() => {
                  setGuess(v);
                  if (v === answer) {
                    playSuccessSfx();
                    voice.read(
                      'Correct. ' +
                        answer +
                        '. Which clue helped? Name one living and one nonliving thing here.',
                    );
                  } else {
                    playErrorSfx();
                    voice.read('Try again. Look at the water, plants and animals in the clue.');
                  }
                }}
              >
                {v}
              </button>
            ))}
          </div>
          <LessonVoice voice={guess ? voice : { ...voice, caption: warmup }} on={narrationOn} />
          {solved && (
            <>
              <details className="discussion" key={answer}>
                <summary>Compare your examples</summary>
                <p>{example} Why is this ecosystem important?</p>
              </details>
              <button
                className="lesson-next"
                onClick={() => {
                  if (recalled) go(1);
                  else {
                    setGuess('');
                    setHabitat(habitat + 1);
                    voice.read(habitats[habitat + 1][1]);
                    window.scrollTo(0, 0);
                  }
                }}
              >
                {recalled ? 'Start the DNA puzzle' : 'Next ecosystem'} <ArrowRight />
              </button>
            </>
          )}
        </section>
      )}
      {step === 1 && (
        <section className="lesson-panel">
          <div className="lesson-heading">
            <h2>DNA puzzle</h2>
            <span>{count} of 4 placed</span>
          </div>
          <div className="lesson-columns">
            <DnaPuzzle count={count} />
            <div className="lesson-stack">
              {guide}
              <div className="lesson-choices">
                {pieceOrder.map((i) => (
                  <button key={i} disabled={i < count} onClick={() => place(i)}>
                    {i < count ? (
                      <CheckCircle2 size={18} />
                    ) : (
                      <i style={{ background: pieces[i].color }} />
                    )}
                    {pieces[i].name}
                  </button>
                ))}
              </div>
              {(count === 4 || teacherUnlocked) && (
                <button className="lesson-next" onClick={() => go(2)}>
                  Explore the DNA model <ArrowRight />
                </button>
              )}
            </div>
          </div>
        </section>
      )}
      {step === 2 && (
        <>
          <DnaExplorer
            {...props}
            voice={voice}
            found={found}
            discover={(kind) => setFound((prev) => (prev.includes(kind) ? prev : [...prev, kind]))}
            next={() => go(3)}
          />
          <details className="lesson-panel discussion">
            <summary>Discuss your model</summary>
            <p>
              What did the model make easier or harder to understand? Which parts form the sides and
              rungs? What would happen without hydrogen bonds?
            </p>
            <p>
              Most DNA in a human cell is in the nucleus. We inherit it from our parents. A typical
              human body cell has about six billion base pairs across two sets of chromosomes.
            </p>
            <p>
              Each large base pairs with a smaller one, keeping the rungs equally wide. Each strand
              gives the pattern for copying its partner. A gene is a section of DNA.
            </p>
          </details>
        </>
      )}
      {step === 3 && (
        <section className="lesson-panel">
          <div className="lesson-heading">
            <h2>Label the ladder</h2>
            <span>{numLabels} of 5 labeled</span>
          </div>
          <div className="lesson-columns">
            <div className="puzzle-scene">
              <LadderLabels
                matched={matched}
                selectedHotspot={marker}
                select={(n) => {
                  playTapSfx();
                  setMarker(n);
                  voice.read('Number ' + n + ' selected. Which part does the line point to?');
                }}
              />
            </div>
            <div className="lesson-stack">
              {guide}
              <div className="lesson-choices">
                {labelOrder.map((n) => (
                  <button key={n} disabled={matched[n]} onClick={() => match(n)}>
                    {matched[n] && <CheckCircle2 size={16} />}
                    {labels[n - 1].name}
                  </button>
                ))}
              </div>
              {(numLabels === 5 || teacherUnlocked) && (
                <>
                  <div className="rounded-xl bg-[#f6f4ff] p-3 text-sm space-y-2">
                    <h3 className="font-bold">Base-ic Sketch · 10 points</h3>
                    <p>
                      On short bond paper, draw a twisted DNA ladder in pencil. Color it and label
                      the double helix, sugar-phosphate backbone, nitrogenous base, hydrogen bonds
                      and nucleotide.
                    </p>
                    <p>
                      Labels · 5 points
                      <br />
                      Structure · 3 points
                      <br />
                      Color and neatness · 2 points
                    </p>
                  </div>
                  <button className="lesson-next" onClick={() => go(4)}>
                    Check your understanding <ArrowRight />
                  </button>
                </>
              )}
            </div>
          </div>
        </section>
      )}
      {quiz.content}
    </div>
  );
}
