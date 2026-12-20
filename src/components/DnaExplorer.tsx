import { useModelFocus } from '../hooks/useModelFocus';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  DnaHelix3D,
  type DnaPartKind,
  type DnaPartSelection,
  type DnaViewPreset,
} from './DnaHelix3D';
import { DnaHelixLite2D } from './DnaHelixLite2D';
import { LessonVoice, type Voice } from './LessonVoice';
import type { SessionComponentProps } from '../sessions/types';
import { DNA_BASE_INFO, type DnaBase } from '../lib/genetics';
import { playTapSfx } from '../lib/audio';

const parts: Record<DnaPartKind, { name: string; color: string; text: string }> = {
  phosphate: {
    name: 'Phosphate group',
    color: '#ff8a2b',
    text: 'Each orange phosphate group connects neighboring sugars. Together they form the backbone of a DNA strand.',
  },
  sugar: {
    name: 'Deoxyribose sugar',
    color: '#8156ff',
    text: 'The purple pentagon represents deoxyribose, a sugar with five carbon atoms. It connects a base to the backbone.',
  },
  base: {
    name: 'Nitrogenous base',
    color: '#2fa8ff',
    text: 'Four kinds of bases form the rungs. Their order stores genetic information. Choose a letter to see its partner.',
  },
  hbond: {
    name: 'Hydrogen bonds',
    color: '#eb388c',
    text: 'Hydrogen bonds hold each pair of bases together. Adenine and thymine share two. Cytosine and guanine share three.',
  },
  nucleotide: {
    name: 'Nucleotide',
    color: '#19ad79',
    text: 'One phosphate, one sugar and one base form a nucleotide. A DNA strand is a long chain of these building blocks.',
  },
};
const views = { helix: 'Helix', ladder: 'Ladder', nucleotide: 'Nucleotide', core: 'Top view' };
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
type Props = SessionComponentProps & {
  voice: Voice;
  found: string[];
  discover: (part: DnaPartKind) => void;
  next: () => void;
};

export function DnaExplorer({
  activeGraphicsMode,
  maxDpr,
  onToggleGraphicsMode,
  onForceLite2D,
  voice,
  narrationOn,
  found,
  discover,
  teacherUnlocked,
  next,
}: Props) {
  const [selection, select] = useState<DnaPartSelection | null>(null);
  const [view, setView] = useState<DnaViewPreset>('helix');
  const [reset, setReset] = useState(0);
  const [speed, setSpeed] = useState(0.85);
  const [paused, setPaused] = useState(reduced);
  const [untwist, setUntwist] = useState(0);
  const [expanded, expand] = useState(false);
  const expandButton = useModelFocus(expanded);
  const [controls, showControls] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const is3D = activeGraphicsMode === '3d';
  const collapse = () => expand(false);
  useEffect(() => {
    if (!expanded) return;
    const modal = dialog.current!;
    modal.showModal();
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      modal.close();
      document.body.style.overflow = before;
    };
  }, [expanded]);

  function inspect(part: DnaPartSelection, fromMenu = false) {
    playTapSfx();
    select(part);
    discover(part.kind);
    setPaused(true);
    setReset((n) => n + 1);
    if (part.kind === 'nucleotide') {
      setView('nucleotide');
      setUntwist(is3D ? 0.45 : 1);
    } else if (is3D && part.kind !== 'hbond') {
      setView('helix');
      setUntwist(0);
    } else {
      setView('ladder');
      setUntwist(1);
    }
    if ((fromMenu || window.innerHeight < 750) && !expanded && window.innerWidth < 1024) {
      panel.current?.scrollIntoView({ block: 'start', behavior: reduced() ? 'instant' : 'smooth' });
    }
    const base = part.base ? DNA_BASE_INFO[part.base] : null;
    voice.read(
      base
        ? base.name +
            ' pairs with ' +
            DNA_BASE_INFO[base.pair].name.toLowerCase() +
            '. ' +
            (base.hBonds === 2 ? 'Two' : 'Three') +
            ' hydrogen bonds hold the pair together.'
        : parts[part.kind].text,
    );
  }
  function preset(id: DnaViewPreset) {
    if (id === 'nucleotide') {
      inspect({ kind: 'nucleotide' });
      return;
    }
    if (selection) {
      select(null);
      voice.read('Tap the model or choose a part below to inspect it.');
    }
    setView(id);
    setUntwist(id === 'ladder' ? 1 : 0);
    setPaused(id === 'ladder' || reduced());
    setReset((n) => n + 1);
  }
  const shared = {
    paused,
    selectedPart: selection,
    untwist,
    spinSpeed: speed,
    onSelectPart: (part: DnaPartSelection) => inspect(part),
  };
  const title = selection?.base
    ? DNA_BASE_INFO[selection.base].name + ' (' + selection.base + ')'
    : selection
      ? parts[selection.kind].name
      : 'Explore the helix';
  const playing = !paused && speed > 0 && (is3D || untwist < 0.99);
  const display = (
    <>
      {!expanded && <p className="model-goal">Discover all five parts of the DNA ladder.</p>}
      <div className="model-surface">
        <div className="model-bar">
          <strong>DNA model</strong>
          <div className="model-mode" role="group" aria-label="DNA model graphics">
            {(['lite2d', '3d'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={activeGraphicsMode === mode}
                onClick={() => {
                  if (activeGraphicsMode === mode) return;
                  if (view === 'core') preset('helix');
                  onToggleGraphicsMode();
                }}
              >
                {mode === '3d' ? '3D' : '2D'}
              </button>
            ))}
          </div>
          <button
            onClick={() => {
              if (!playing && speed === 0) setSpeed(0.85);
              if (!is3D && untwist >= 0.99) {
                setUntwist(0);
                setView('helix');
              }
              setPaused(playing);
            }}
            aria-label={playing ? 'Pause spin' : 'Play spin'}
          >
            {playing ? <Pause /> : <Play />}
            <span className="hidden sm:inline">{playing ? 'Pause' : 'Play'}</span>
          </button>
          <button
            ref={expandButton}
            aria-label={expanded ? 'Exit fullscreen' : 'Fullscreen model'}
            onClick={expanded ? collapse : () => expand(true)}
          >
            {expanded ? <Minimize2 /> : <Maximize2 />}
          </button>
        </div>
        <div className="helix-stage relative">
          {is3D ? (
            <DnaHelix3D
              {...shared}
              maxDpr={maxDpr}
              viewPreset={view}
              resetSignal={reset}
              onContextLost={onForceLite2D}
            />
          ) : (
            <DnaHelixLite2D {...shared} />
          )}
          {is3D && (
            <div aria-hidden className="absolute inset-y-0 right-0 w-7 touch-pan-y lg:hidden" />
          )}
        </div>
      </div>
      <div className="model-tools">
        <div className="flex items-center justify-between gap-2">
          <span>
            {untwist === 1 && !is3D ? 'Tap a part to inspect' : 'Drag to rotate · Tap a part'}
          </span>
          <button aria-expanded={controls} onClick={() => showControls(!controls)}>
            View controls <ChevronDown className={controls ? 'rotate-180' : ''} />
          </button>
        </div>
        {controls && (
          <div className="model-options">
            <div className="flex gap-1 flex-wrap">
              {(Object.keys(views) as DnaViewPreset[])
                .filter((id) => (is3D || id !== 'core') && (expanded || id !== 'nucleotide'))
                .map((id) => (
                  <button key={id} aria-pressed={id === view} onClick={() => preset(id)}>
                    {views[id]}
                  </button>
                ))}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <label>
                Untwist {Math.round(untwist * 100)}%
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.02"
                  value={untwist}
                  onChange={(e) => setUntwist(+e.target.value)}
                />
              </label>
              <label>
                Speed {speed.toFixed(1)}×
                <input
                  type="range"
                  min="0"
                  max="2.4"
                  step="0.1"
                  value={speed}
                  onChange={(e) => setSpeed(+e.target.value)}
                />
              </label>
            </div>
            <button
              onClick={() => {
                preset('helix');
                setSpeed(0.85);
              }}
            >
              <RotateCcw />
              Reset view
            </button>
          </div>
        )}
      </div>
    </>
  );
  const remaining = (Object.keys(parts) as DnaPartKind[]).find(kind => !found.includes(kind));
  const guide = (
    <LessonVoice
      voice={voice}
      on={narrationOn}
      title={title}
      progress={found.length + ' of 5 discovered'}
    />
  );
  const fullModel = (
    <dialog ref={dialog} aria-label="Expanded DNA model" className="model-full" onCancel={collapse}>
      {display}
      {guide}
    </dialog>
  );
  return (
    <div className="lesson-columns explorer" ref={panel}>
      {expanded ? fullModel : <div>{display}</div>}
      <div className="lesson-stack">
        {!expanded && guide}
        <div className="lesson-panel">
          <h3 className="font-extrabold">{remaining ? 'Find the five parts' : 'All five parts found!'}</h3>
          <div className="lesson-choices">
            {(Object.keys(parts) as DnaPartKind[]).map((kind) => (
              <button
                key={kind}
                className={remaining === kind ? 'lab-tour' : undefined}
                aria-pressed={selection?.kind === kind}
                onClick={() => inspect({ kind }, true)}
              >
                {found.includes(kind) ? (
                  <CheckCircle2 aria-label="Discovered" size={16} />
                ) : (
                  <i style={{ background: parts[kind].color }} />
                )}
                {parts[kind].name}
              </button>
            ))}
          </div>
          <div className="base-row">
            <strong>Bases</strong>
            {(['A', 'T', 'C', 'G'] as DnaBase[]).map((base) => (
              <button
                key={base}
                aria-pressed={selection?.base === base}
                style={{ background: DNA_BASE_INFO[base].color }}
                onClick={() => inspect({ kind: 'base', base }, true)}
              >
                {base}
              </button>
            ))}
          </div>
          <details>
            <summary>Base pairs and discovery</summary>
            <p>
              A and G have two rings. T and C have one. Each pair has one of each. A pairs with T
              through two hydrogen bonds, and G pairs with C through three.
            </p>
            <p>
              In 1953, Watson and Crick proposed the double helix model using evidence that included
              X-ray diffraction work by Rosalind Franklin, Raymond Gosling and Maurice Wilkins.
            </p>
          </details>
        </div>
        {(found.length === 5 || teacherUnlocked) && (
          <button className="lesson-next" onClick={next}>
            Label the ladder <ArrowRight />
          </button>
        )}
      </div>
    </div>
  );
}
