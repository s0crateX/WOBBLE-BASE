import { useModelFocus } from '../hooks/useModelFocus';
import { useActivity, integer, stringValue, flag, list, matches } from '../hooks/useActivity';
import { GrowingTextarea } from '../components/GrowingTextarea';
import './anatomy.css';
import './organization.css';
import { useState, useEffect, useRef } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  LockKeyhole,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { scrambled } from '../lib/shuffle';
import { playSuccessSfx, playErrorSfx, playTapSfx } from '../lib/audio';
import { useLessonVoice } from '../hooks/useLessonVoice';
import { LessonVoice, LessonTitle, VoiceSwitch } from '../components/LessonVoice';
import { useGuidedCheck } from '../components/GuidedCheck';
import { GENE_EXCERPT, complementDna } from '../lib/genetics';
import { CellZoom3D } from '../components/CellZoom3D';
import { ZoomDiagram } from '../components/ZoomDiagram';
import { CellLevelLabels } from '../components/CellLevelLabels';
import type { SessionComponentProps } from './types';

interface ZoomLevelInfo {
  name: string;
  accent: string;
  fitsIn: string;
  fact: string;
  detail: string;
  legend: { label: string; color: string }[];
}

const coding = GENE_EXCERPT.join('');
const levels: ZoomLevelInfo[] = [
  {
    name: 'Cell',
    accent: '#2FA8FF',
    fitsIn: 'Animal cell',
    fact: 'This animal cell has a nucleus, mitochondria, endoplasmic reticulum (ER) and a Golgi apparatus.',
    detail:
      'The outer cell membrane controls what enters and leaves. Mitochondria release energy, ribosomes help build proteins, and the nucleus guards your genetic instructions.',
    legend: [
      { label: 'Cell membrane', color: '#38BDF8' },
      { label: 'Mitochondria', color: '#FB923C' },
      { label: 'ER & Golgi', color: '#2DD4BF' },
      { label: 'Nucleus', color: '#8B5CF6' },
    ],
  },
  {
    name: 'Nucleus',
    accent: '#7C5CFF',
    fitsIn: 'Inside the cell',
    fact: 'The nucleus protects most of the cell’s DNA inside a porous nuclear envelope.',
    detail:
      'Nuclear pores let RNA and proteins pass through the envelope. The pink X shows a condensed chromosome so you can follow it into the next view.',
    legend: [
      { label: 'Nuclear envelope', color: '#8B5CF6' },
      { label: 'Nuclear pores', color: '#DDD6FE' },
      { label: 'Nucleolus', color: '#5B21B6' },
      { label: 'Chromosomes', color: '#EC4899' },
    ],
  },
  {
    name: 'Chromosome',
    accent: '#FF4FA3',
    fitsIn: 'Inside the nucleus',
    fact: 'A chromosome is DNA packaged with proteins. This copied chromosome has two sister chromatids joined at the centromere.',
    detail:
      'Most human body cells have 23 pairs of chromosomes. The familiar X shape appears after DNA is copied and the chromosome condenses for cell division.',
    legend: [
      { label: 'Sister chromatids', color: '#EC4899' },
      { label: 'Centromere', color: '#38BDF8' },
      { label: 'Telomeres', color: '#FFD23F' },
      { label: 'G-bands', color: '#831843' },
    ],
  },
  {
    name: 'DNA',
    accent: '#FF8A2B',
    fitsIn: 'Inside a chromosome',
    fact: 'Two strands twist into a double helix. Across the middle, A pairs with T and C pairs with G.',
    detail:
      'Each strand has a sugar-phosphate backbone. Hydrogen bonds hold the base pairs together. In chromosomes, DNA wraps around proteins called histones to fit inside the nucleus.',
    legend: [
      { label: 'Sugar-phosphate backbone', color: '#7C5CFF' },
      { label: 'Base pairs (A·T, C·G)', color: '#2FA8FF' },
      { label: 'Hydrogen bonds', color: '#7DD3FC' },
    ],
  },
  {
    name: 'Gene',
    accent: '#22C58B',
    fitsIn: 'A section of DNA',
    fact: 'The green section shows part of a gene. A gene contains instructions for making a functional RNA or protein.',
    detail:
      'Only a few base pairs are shown here. For a protein-coding gene, the cell copies DNA into RNA. A ribosome reads the message in groups of three bases.',
    legend: [
      { label: 'Gene region', color: '#22C58B' },
      { label: 'Surrounding DNA', color: '#94A3B8' },
    ],
  },
];

const levelSpots = [
  {
    name: 'Cell',
    fact: 'The cell is the outermost living unit containing organelles and the nucleus.',
  },
  {
    name: 'Nucleus',
    fact: 'The nucleus sits inside the cell and protects the chromosomes.',
  },
  {
    name: 'Chromosome',
    fact: 'Chromosomes sit inside the nucleus and package long DNA strands.',
  },
  {
    name: 'DNA',
    fact: 'The enlarged double helix shows DNA from the chromosome.',
  },
  {
    name: 'Gene',
    fact: 'The green box marks a section of DNA that represents a gene.',
  },
];

const hints = [
  'Start with the whole living unit that holds all organelles.',
  'Which compartment inside the cell protects chromosomes?',
  'Find the X-shaped package made of DNA and proteins.',
  'Which twisted-ladder molecule coils inside a chromosome?',
  'Which part is a short working section of that DNA molecule?',
];

const reduced = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

type Step = 0 | 1 | 2 | 3;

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

export function Session2Organization(props: SessionComponentProps) {
  const {
    session,
    activeGraphicsMode,
    maxDpr,
    onToggleGraphicsMode,
    onForceLite2D,
    narrationOn,
    onToggleNarration,
    teacherUnlocked,
    onAddLabEntry,
    onCheer,
  } = props;

  const [step, setStep] = useState<Step>(0);
  const [zoom, setZoom] = useActivity('zoom', 0, integer(4));
  const [visited, setVisited] = useActivity<number[]>('visited', [0], list(integer(4)));
  const [paused, setPaused] = useState(reduced);
  const [resetSignal, setResetSignal] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const expandButton = useModelFocus(expanded);
  const modal = useRef<HTMLDialogElement>(null);

  // Activity state: Part 1 (Arrange) & Part 2 (Label)
  const labelTab = useRef<HTMLButtonElement>(null);
  const [activityPart, setActivityPart] = useActivity<'arrange' | 'label'>(
    'activityPart',
    'arrange',
    (v): v is 'arrange' | 'label' => v === 'arrange' || v === 'label',
  );
  const [choices] = useState(() => scrambled(levels.map((_, i) => i)));
  const [order, setOrder] = useActivity<number[]>('order', [], list(integer(4)));
  const [checked, setChecked] = useActivity('checked', false, flag);

  const [labelOrder] = useState(() => scrambled(levelSpots.map((_, i) => i + 1)));
  const [marker, setMarker] = useState<number | null>(null);
  const [matched, setMatched] = useActivity<Record<number, boolean>>('matched', {}, matches);
  const [note, setNote] = useActivity('note', '', stringValue);
  const [saved, setSaved] = useActivity('saved', '', stringValue);

  const voice = useLessonVoice(narrationOn, levels[zoom].fact);
  const guide = <LessonVoice voice={voice} on={narrationOn} />;

  const is3D = activeGraphicsMode === '3d';
  const level = levels[zoom];
  const allZoomed = visited.length === levels.length;

  const arrangeDone = checked && order.length === 5 && order.every((id, i) => id === i);
  const labelCount = Object.keys(matched).length;
  const labelDone = labelCount === 5;
  const activityComplete = arrangeDone && labelDone;

  const maxStep = Math.max(
    props.checkpoint?.unlocked ?? 0,
    teacherUnlocked ? 2 : !allZoomed ? 0 : !activityComplete ? 1 : 2,
  );

  const quiz = useGuidedCheck(props, voice, step, setStep, go, <Assignment />);

  useEffect(() => {
    if (!expanded) return;
    const el = modal.current;
    if (!el) return;
    const overflow = document.body.style.overflow;
    el.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      el.close();
      document.body.style.overflow = overflow;
    };
  }, [expanded]);

  function visitLevel(i: number) {
    if (i < 0 || i >= levels.length) return;
    if (Math.abs(i - zoom) !== 1) return;
    playTapSfx();
    setZoom(i);
    setResetSignal((n) => n + 1);
    const isNew = !visited.includes(i);
    const nextVisited = isNew ? [...visited, i] : visited;
    if (isNew) {
      setVisited(nextVisited);
      if (nextVisited.length === levels.length) {
        onCheer('All 5 levels explored!');
      } else {
        onCheer(`Zoomed into ${levels[i].name}!`);
      }
    }
    voice.read(levels[i].fact);
  }

  function go(next: 0 | 1 | 2) {
    if (next === step || (!teacherUnlocked && next > maxStep)) return;
    if (step === 3) quiz.resetScore();
    setStep(next);
    setMarker(null);
    voice.read(
      [
        level.fact,
        activityPart === 'arrange'
          ? 'Arrange the five levels from largest to smallest.'
          : labelDone
            ? 'All five labels are in place. Review the diagram.'
            : 'Tap a numbered circle, then choose its label.',
        quiz.prompt,
      ][next],
    );
    window.scrollTo(0, 0);
  }

  function changeOrder(next: number[]) {
    playTapSfx();
    setOrder(next);
    setChecked(false);
    voice.read(
      next.length === 5
        ? 'Check your order. Tap any placed item to change it.'
        : next.length
          ? levels[next[next.length - 1]].name + '. Choose the next level.'
          : 'Arrange the five levels from largest to smallest.',
    );
  }

  function checkArrange() {
    const wrong = order.findIndex((id, i) => id !== i);
    setChecked(true);
    if (wrong === -1) {
      playSuccessSfx();
      onCheer('Perfect order!');
      requestAnimationFrame(() => labelTab.current?.focus());
      voice.read(
        'Correct! Cell contains a nucleus, which holds chromosomes made of DNA, and genes are segments of DNA. Select Label to continue.',
      );
    } else {
      playErrorSfx();
      voice.read('Check level ' + (wrong + 1) + '. ' + hints[wrong] + ' Tap a label to adjust it.');
    }
  }

  function matchSpot(n: number) {
    if (marker === null) {
      voice.read('Tap a numbered circle on the diagram first.');
      return;
    }
    if (n !== marker) {
      playErrorSfx();
      voice.read('Look closely at number ' + marker + '. ' + levelSpots[marker - 1].fact);
      return;
    }
    playSuccessSfx();
    const nextCount = labelCount + 1;
    setMatched((prev) => ({ ...prev, [n]: true }));
    setMarker(null);
    onCheer(nextCount === 5 ? 'All 5 levels labeled!' : `Labeled ${levelSpots[n - 1].name}!`);
    voice.read(
      'Correct! ' +
        levelSpots[n - 1].name +
        '. ' +
        levelSpots[n - 1].fact +
        (nextCount === 5 ? ' All five levels are labeled. Continue to the check!' : ''),
    );
  }

  function saveNote() {
    if (!note.trim() || saved === note.trim()) return;
    onAddLabEntry({
      sessionId: 2,
      sessionTitle: session.title,
      title: 'Cell → Gene organization notes',
      traitOrEffect: note.trim(),
    });
    setSaved(note.trim());
    playSuccessSfx();
    onCheer('Saved to Lab Log!');
    voice.read('Your note is saved in the Lab Log.');
  }

  const simulationView = (
    <>
      <div className="model-surface">
        <div className="model-bar">
          <strong className="org-current">
            <small>Level {zoom + 1} of 5</small>
            {level.name}
          </strong>
          <div className="model-mode" role="group" aria-label="Simulation graphics mode">
            {(['lite2d', '3d'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={activeGraphicsMode === mode}
                onClick={() => {
                  if (activeGraphicsMode !== mode) onToggleGraphicsMode();
                }}
              >
                {mode === '3d' ? '3D' : '2D'}
              </button>
            ))}
          </div>
          {is3D && (
            <button
              type="button"
              onClick={() => setPaused(!paused)}
              aria-label={paused ? 'Play rotation' : 'Pause rotation'}
            >
              {paused ? <Play /> : <Pause />}
              <span className="hidden sm:inline">{paused ? 'Play' : 'Pause'}</span>
            </button>
          )}
          <button
            type="button"
            ref={expandButton}
            aria-label={expanded ? 'Exit fullscreen' : 'Fullscreen simulation'}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? <Minimize2 /> : <Maximize2 />}
          </button>
        </div>

        <div className="cell-zoom-stage relative">
          {is3D ? (
            <CellZoom3D
              zoomLevel={zoom}
              paused={paused}
              maxDpr={maxDpr}
              resetSignal={resetSignal}
              onContextLost={onForceLite2D}
            />
          ) : (
            <ZoomDiagram zoomIdx={zoom} level={level} />
          )}
          {is3D && (
            <div aria-hidden className="absolute inset-y-0 right-0 w-7 touch-pan-y lg:hidden" />
          )}
        </div>

        <div className="cell-zoom-controls">
          {zoom > 0 && (
            <button
              className="cell-zoom-btn"
              aria-label={'Zoom out to ' + levels[zoom - 1].name}
              onClick={() => visitLevel(zoom - 1)}
            >
              <ZoomOut size={16} /> {levels[zoom - 1].name}
            </button>
          )}
          {zoom < 4 ? (
            <button
              className="cell-zoom-btn primary"
              aria-label={'Zoom in to ' + levels[zoom + 1].name}
              onClick={() => visitLevel(zoom + 1)}
            >
              <ZoomIn size={16} /> {zoom === 0 && 'Zoom in to '}
              {levels[zoom + 1].name}
            </button>
          ) : (
            (allZoomed || teacherUnlocked) && (
              <button
                className="cell-zoom-btn primary"
                onClick={() => {
                  setExpanded(false);
                  go(1);
                }}
              >
                Activity <ArrowRight size={16} />
              </button>
            )
          )}
        </div>
      </div>

      <div className="lesson-stack">
        <div className="cell-level-card" style={{ borderColor: level.accent }}>
          <div className="cell-level-top">
            <h3>{level.fitsIn}</h3>
            <span className="cell-progress-pill">
              {visited.length}/5{' '}
              {!teacherUnlocked && maxStep === 0 ? 'to unlock Activity' : 'viewed'}
            </span>
          </div>
          <ol className="cell-progress" aria-label="Zoom progress">
            {levels.map((item, i) => (
              <li
                key={item.name}
                aria-current={zoom === i ? 'step' : undefined}
                data-visited={visited.includes(i)}
              >
                <span className="sr-only">
                  {item.name}
                  {visited.includes(i) ? ', viewed' : ''}
                </span>
              </li>
            ))}
          </ol>
          {guide}
          {zoom === 4 && is3D && (
            <div className="gene-excerpt" aria-label="Highlighted base pairs">
              <span>5&prime; {coding} 3&prime;</span>
              <span>3&prime; {complementDna(coding)} 5&prime;</span>
            </div>
          )}
          <div className="cell-legend-chips" aria-label={`Parts visible in ${level.name}`}>
            {level.legend.map((item) => (
              <span key={item.label} className="cell-legend-chip">
                <i style={{ backgroundColor: item.color }} aria-hidden="true" />
                {item.label}
              </span>
            ))}
          </div>
          <details key={zoom} className="discussion">
            <summary>How it works</summary>
            <p>{level.detail}</p>
          </details>
        </div>
      </div>
    </>
  );

  return (
    <div className="anatomy organization org-levels">
      <div className="flex items-center justify-between gap-2">
        <LessonTitle lesson={{ ...props, cheerMessage: null }} />
        <VoiceSwitch on={narrationOn} toggle={onToggleNarration} />
      </div>

      <nav aria-label="Lesson activities" className="org-progress">
        {session.stepLabels.map((name, i) => {
          const locked = !teacherUnlocked && i > maxStep;
          const completed = step === 3 || (i === 0 && allZoomed) || (i === 1 && activityComplete);
          return (
            <button
              key={name}
              aria-label={name}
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
              {name}
            </button>
          );
        })}
      </nav>

      {step === 0 &&
        (expanded ? (
          <dialog
            ref={modal}
            className="model-full"
            aria-label="Expanded Cell to Gene Simulation"
            onCancel={() => setExpanded(false)}
          >
            <div className="lesson-columns explorer">{simulationView}</div>
          </dialog>
        ) : (
          <div className="lesson-columns explorer">{simulationView}</div>
        ))}

      {step === 1 && (
        <section className="lesson-panel org-sheet">
          <div className="lesson-heading">
            <h2>Arrange &amp; Label</h2>
            <span>
              {activityPart === 'arrange' ? order.length + '/5 placed' : labelCount + '/5 labeled'}
            </span>
          </div>

          <div
            className="cell-activity-tabs"
            role="tablist"
            aria-label="Activity parts"
            onKeyDown={(event) => {
              if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
              event.preventDefault();
              const tabs =
                event.currentTarget.querySelectorAll<HTMLButtonElement>('button:enabled');
              const next =
                event.key === 'Home'
                  ? tabs[0]
                  : event.key === 'End'
                    ? tabs[tabs.length - 1]
                    : Array.from(tabs).find((tab) => tab !== event.target);
              next?.focus();
              next?.click();
            }}
          >
            <button
              type="button"
              role="tab"
              aria-selected={activityPart === 'arrange'}
              data-done={arrangeDone}
              onClick={() => {
                setActivityPart('arrange');
                voice.read('Arrange the five levels from largest to smallest.');
              }}
            >
              {arrangeDone && <CheckCircle2 size={14} />}
              1. Arrange
            </button>
            <button
              type="button"
              role="tab"
              ref={labelTab}
              aria-selected={activityPart === 'label'}
              data-done={labelDone}
              disabled={!arrangeDone && !teacherUnlocked}
              onClick={() => {
                setActivityPart('label');
                voice.read(
                  labelDone
                    ? 'All five labels are in place. Review the diagram.'
                    : 'Tap a numbered circle, then choose its label.',
                );
              }}
            >
              {!arrangeDone && !teacherUnlocked ? (
                <LockKeyhole size={13} />
              ) : labelDone ? (
                <CheckCircle2 size={14} />
              ) : null}
              2. Label
            </button>
          </div>

          {activityPart === 'arrange' ? (
            <>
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
                        <span>
                          {i === 0
                            ? 'Largest'
                            : i === 4
                              ? 'Smallest'
                              : order.length === i
                                ? 'Choose a level'
                                : '—'}
                        </span>
                      ) : (
                        <button
                          aria-label={arrangeDone ? levels[id].name : 'Remove ' + levels[id].name}
                          disabled={arrangeDone}
                          onClick={() => changeOrder(order.filter((n) => n !== id))}
                        >
                          {levels[id].name}
                          {arrangeDone ? <CheckCircle2 size={16} /> : <X size={15} />}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ol>

              {!arrangeDone && (
                <div className={order.length === 5 ? 'org-actions' : 'lesson-choices org-bank'}>
                  {order.length < 5 &&
                    choices.map((i) => (
                      <button
                        key={i}
                        disabled={order.includes(i)}
                        onClick={() => changeOrder([...order, i])}
                      >
                        {levels[i].name}
                      </button>
                    ))}
                  <button
                    className="org-reset"
                    onClick={() => changeOrder([])}
                    disabled={!order.length}
                  >
                    <RotateCcw size={14} />
                    Reset
                  </button>
                  {order.length === 5 && (
                    <button className="lesson-next" onClick={checkArrange}>
                      Check order <Check />
                    </button>
                  )}
                </div>
              )}
            </>
          ) : (
            <>
              {guide}
              <div className="lesson-columns org-match" data-complete={labelDone}>
                <div className="puzzle-scene">
                  <CellLevelLabels
                    levels={levelSpots}
                    matched={matched}
                    selectedHotspot={marker}
                    select={(n) => {
                      playTapSfx();
                      setMarker(n);
                      voice.read('Number ' + n + ' selected. Which level does the line point to?');
                    }}
                  />
                </div>
                {!labelDone && (
                  <div className="lesson-choices org-labels">
                    {labelOrder.map((n) => (
                      <button key={n} disabled={matched[n]} onClick={() => matchSpot(n)}>
                        {matched[n] && <CheckCircle2 size={16} />}
                        {levelSpots[n - 1].name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {(activityComplete || teacherUnlocked) && (
                <>
                  <details className="discussion">
                    <summary>Lab Log reflection (optional)</summary>
                    <div className="space-y-2 pt-2">
                      <GrowingTextarea
                        id="org-note"
                        aria-label="Optional reflection"
                        placeholder="How do DNA, genes, and chromosomes fit together inside a cell?"
                        value={note}
                        rows={3}
                        onChange={(e) => setNote(e.target.value)}
                      />
                      <button
                        type="button"
                        className="save-note"
                        disabled={!note.trim() || saved === note.trim()}
                        onClick={saveNote}
                      >
                        <BookOpen size={15} />
                        {saved === note.trim() ? 'Saved to Lab Log' : 'Save note to Lab Log'}
                      </button>
                    </div>
                  </details>
                  <button className="lesson-next" onClick={() => go(2)}>
                    Start Check <ArrowRight />
                  </button>
                </>
              )}
            </>
          )}
        </section>
      )}

      {quiz.content}
    </div>
  );
}
