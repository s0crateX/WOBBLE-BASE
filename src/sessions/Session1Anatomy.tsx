import { useActivity, stringValue, list, matches } from '../hooks/useActivity';
import { scrambled } from '../lib/shuffle';
import './anatomy.css';
import { useGuidedCheck } from '../components/GuidedCheck';
import { useState } from 'react';
import { ArrowRight, CheckCircle2, LockKeyhole } from 'lucide-react';
import './organization.css';
import { LadderLabels } from '../components/LadderLabels';
import { DnaExplorer } from '../components/DnaExplorer';
import { LessonVoice, LessonTitle, VoiceSwitch } from '../components/LessonVoice';
import { useLessonVoice } from '../hooks/useLessonVoice';
import { playErrorSfx, playSuccessSfx, playTapSfx } from '../lib/audio';
import type { SessionComponentProps } from './types';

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

const labIntro =
  'Tap the double helix or choose a part below. Use View controls to untwist the ladder.';
const labelIntro = 'Tap a numbered circle on the ladder, then choose the matching name.';

export function Session1Anatomy(props: SessionComponentProps) {
  const { session, teacherUnlocked, narrationOn, onToggleNarration, onCheer } = props;
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [labelOrder] = useState(() => scrambled(labels.map((_, i) => i + 1)));
  const [found, setFound] = useActivity<string[]>('found', [], list(stringValue));
  const [matched, setMatched] = useActivity<Record<number, boolean>>('matched', {}, matches);
  const [marker, setMarker] = useState<number | null>(null);
  const voice = useLessonVoice(narrationOn, labIntro);
  const numLabels = Object.keys(matched).length;
  const maxStep = Math.max(
    props.checkpoint?.unlocked ?? 0,
    teacherUnlocked ? 2 : found.length < 5 ? 0 : numLabels < 5 ? 1 : 2,
  );
  const quiz = useGuidedCheck(props, voice, step, setStep, go, assignment);

  function go(next: 0 | 1 | 2) {
    if (next === step || (!teacherUnlocked && next > maxStep)) return;
    if (step === 3) quiz.resetScore();
    setStep(next);
    setMarker(null);
    voice.read(
      [
        found.length === 5 ? 'You found all five parts. Try labeling the ladder.' : labIntro,
        numLabels === 5 ? 'All five labels are correct. You are ready for the check.' : labelIntro,
        quiz.prompt,
      ][next],
    );
    if (
      next === 0 &&
      window.matchMedia('(orientation: landscape) and (max-height:540px)').matches
    ) {
      requestAnimationFrame(() =>
        document.querySelector('.explorer')?.scrollIntoView({ block: 'start' }),
      );
    } else window.scrollTo(0, 0);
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
    const nextCount = numLabels + 1;
    setMatched((prev) => ({ ...prev, [n]: true }));
    setMarker(null);
    onCheer(nextCount === 5 ? 'All 5 parts labeled!' : `Labeled ${labels[n - 1].name}!`);
    voice.read(
      'Correct! ' +
        labels[n - 1].name +
        '. ' +
        labels[n - 1].fact +
        (nextCount === 5
          ? ' All five labels are complete. Draw and label a double helix on paper or continue to the check.'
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
        {session.stepLabels.map((label, i) => {
          const locked = !teacherUnlocked && i > maxStep;
          const completed =
            i < step || (i === 0 && found.length === 5) || (i === 1 && numLabels === 5);
          return (
            <button
              key={label}
              aria-label={label}
              disabled={locked}
              data-done={completed && Math.min(step, 2) !== i}
              aria-current={Math.min(step, 2) === i ? 'step' : undefined}
              onClick={() => go(i as 0 | 1 | 2)}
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
        <>
          <DnaExplorer
            {...props}
            voice={voice}
            found={found}
            discover={(kind) => {
              if (found.includes(kind)) return;
              setFound([...found, kind]);
              onCheer(found.length === 4 ? 'All 5 DNA parts found!' : 'Great discovery!');
            }}
            next={() => go(1)}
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
      {step === 1 && (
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
                  <details className="discussion">
                    <summary>Optional sketch guide · Base-ic Sketch (10 points)</summary>
                    <p>
                      On short bond paper, draw a twisted DNA ladder in pencil. Color it and label
                      the double helix, sugar-phosphate backbone, nitrogenous base, hydrogen bonds
                      and nucleotide.
                    </p>
                    <p>Labels · 5 pts · Structure · 3 pts · Color &amp; neatness · 2 pts</p>
                  </details>
                  <button className="lesson-next" onClick={() => go(2)}>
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
