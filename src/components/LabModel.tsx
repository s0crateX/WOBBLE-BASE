import { proteinView, airway } from './proteinViews';
import { useModelFocus } from '../hooks/useModelFocus';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Minus, Plus, RotateCcw, Expand, Shrink } from 'lucide-react';
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { SessionComponentProps } from '../sessions/types';
import type { ChromoCard, MutagenCause } from '../lib/curriculum';
import type { GeneCaseId } from '../lib/storage';
import { Studio } from './labGeometry';
import { mutationDNA, MutationReadout, type MutationModel } from './MutationDNA';
import { chromosome, expression, helix, pathwayClue } from './molecules3D';
import { type Motion, trait, outcome, environment, cause, blood } from './specimens3D';
import { pictureRows } from './ChromosomeCompare';
import { replication, dockingPoint } from './ReplicationModel';
import './labModel.css';

type Model =
  | { kind: 'expression'; dna: string; round: number; edit?: number }
  | { kind: 'trait'; id: number; changed: boolean }
  | { kind: 'pathway'; step: number; trait: number }
  | { kind: 'replication'; placed: number; built: number }
  | MutationModel
  | { kind: 'redCells' }
  | { kind: 'chromosomes'; card: ChromoCard; pictures: boolean; solved: boolean }
  | { kind: 'cause'; cause: MutagenCause }
  | { kind: 'environment'; index: number; present: boolean; both: boolean }
  | {
      kind: 'outcome';
      protein: boolean;
      absent: boolean;
      explanation: string;
      id: GeneCaseId;
      edit: string;
      edited: boolean;
      changed: boolean;
      low: boolean;
    };

function build(s: Studio, m: Model, phase: number, motions: Motion[]) {
  s.clear();
  switch (m.kind) {
    case 'expression':
      expression(s, m.dna, m.round, m.edit);
      break;
    case 'trait':
      for (const x of [-2.2, 2.2]) s.specimen(x, () => trait(s, m.id, x, x > 0 && m.changed));
      break;
    case 'pathway':
      if (m.step === 0) chromosome(s, Array.from('ABCDEF'), 0, false, 0, 1.23, false);
      else if (m.step < 3) helix(s, m.step === 2);
      else if (m.step === 3 || m.step === 4) pathwayClue(s, m.step);
      else trait(s, m.trait, 0, false);
      break;
    case 'replication':
      replication(s, phase, m.built);
      break;
    case 'mutation':
      return mutationDNA(s, m);
    case 'redCells':
      for (const x of [-2.2, 2.2]) s.specimen(x, () => blood(s, x, 0, 1.62, x > 0));
      break;
    case 'chromosomes': {
      const { card } = m;
      if (m.pictures) {
        pictureRows(card).forEach(([before, after], i) => {
          const x = i % 2 ? 2.38 : -2.38,
            y = i < 2 ? 1.26 : -1.26;
          const columns = Math.max(before.length, after.length);
          for (const [row, cy] of [
            [before, y + 0.51],
            [after, y - 0.51],
          ] as const) {
            s.specimen(x, () => chromosome(s, row, cy, false, x, 0.54, true, columns), cy);
          }
        });
      } else {
        const columns = Math.max(card.normal.length, card.mutated.length);
        const ranges: Record<ChromoCard['type'], [number, number]> = {
          deletion: [2, 2],
          duplication: [1, 2],
          inversion: [1, 3],
          translocation: [3, 4],
        };
        s.specimen(
          0,
          () =>
            chromosome(
              s,
              card.normal,
              1.13,
              false,
              0,
              1,
              true,
              columns,
              m.solved ? ranges[card.type] : undefined,
            ),
          1.13,
        );
        s.specimen(
          0,
          () =>
            chromosome(
              s,
              card.mutated,
              -1.13,
              m.solved && card.type === 'inversion',
              0,
              1,
              true,
              columns,
            ),
          -1.13,
        );
      }
      break;
    }
    case 'cause':
      cause(s, m.cause);
      break;
    case 'environment':
      if (m.both) {
        for (const x of [-2.2, 2.2]) environment(s, m.index, x, x < 0);
      } else environment(s, m.index, 0, m.present);
      break;
    case 'outcome':
      if (m.protein || m.id === 'CFTR') {
        for (const x of m.edited ? [-2.32, 2.32] : [0]) {
          const altered = x > 0 && m.changed;
          const group = s.specimen(x, () => {
            if (m.protein) proteinView(s, m.id, x, altered, m.low, motions, altered && m.absent);
            else airway(s, x, altered, motions);
          });
          if (m.id === 'CFTR' && m.protein) group.rotation.y = 0.18;
          if (!m.edited) group.scale.setScalar(1.1);
        }
      } else if (m.edited) {
        const offset = 2.2;
        for (const x of [-offset, offset]) {
          s.specimen(x, () => outcome(s, m.id, x, x > 0 && m.changed, x > 0 && m.low, motions));
        }
      } else if (m.id === 'MC1R') outcome(s, m.id, 0, false, false);
      else {
        const specimen = s.specimen(0, () => outcome(s, m.id, 0, false, false));
        if (m.id === 'HBB')
          s.framePortrait(
            specimen,
            [
              [-2, 1.88, 0.92],
              [2, -1.88, -0.92],
              [-2, 1.88, -0.92],
              [2, -1.88, 0.92],
            ],
            1.38,
          );
        if (m.id === 'TP53') specimen.scale.setScalar(1.2);
      }
      break;
  }
}

type Command = 'left' | 'right' | 'up' | 'down' | 'in' | 'out' | 'reset';
function createViewer(
  canvas: HTMLCanvasElement,
  dpr: number,
  lost: () => void,
  illustration: boolean,
  marker: HTMLDivElement | null,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  });
  const scene = new T.Scene(),
    studio = new Studio();
  const camera = new T.OrthographicCamera(-5, 5, 2.7, -2.7, 0.1, 80);
  const controls = new OrbitControls(camera, canvas);
  if (illustration) controls.disconnect();
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.minPolarAngle = 0.3;
  controls.maxPolarAngle = Math.PI - 0.3;
  controls.rotateSpeed = 0.58;
  const key = new T.DirectionalLight('#fff2dc', 2.12),
    rim = new T.DirectionalLight('#93dbff', 3.1);
  key.position.set(-4, 7, 6);
  rim.position.set(3, 4, -4);
  scene.add(studio.root, key, rim, new T.HemisphereLight('#f5faff', '#e4c6ff', 1.65));
  let frame = 0,
    phase = 0,
    disposed = false;
  let comparison: ReturnType<typeof mutationDNA> | undefined;
  const up = new T.Vector3();
  let previous: Model | undefined;
  const render = () => {
    if (!disposed && !document.hidden) {
      studio.face(camera);
      if (marker && previous?.kind === 'replication') {
        const site = dockingPoint(previous.placed);
        if (site) {
          camera.updateMatrixWorld();
          const p = new T.Vector3(...site).project(camera);
          marker.style.left = 50 + 50 * p.x + '%';
          marker.style.top = 50 - 50 * p.y + '%';
        }
      }
      if (!comparison) {
        renderer.render(scene, camera);
        return;
      }
      // Both samples share a camera and scale. Clip each row independently
      // so rotating or zooming one comparison can't obscure the other.
      const { rows, halfSpan } = comparison;
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      // Fit tilted molecules without changing the user's zoom level.
      const slope = Math.abs(up.set(0, 1, 0).applyQuaternion(camera.quaternion).x);
      const aspect = (2 * w) / h;
      const height = Math.max(
        3.45 / aspect,
        1.36 * Math.sqrt(1 - slope * slope) + halfSpan * slope,
      );
      camera.top = height;
      camera.bottom = -height;
      camera.right = height * aspect;
      camera.left = -camera.right;
      camera.updateProjectionMatrix();
      renderer.setScissorTest(true);
      rows.forEach((row, i) => {
        const y = i === 0 ? Math.floor(h / 2) : 0;
        const height = i === 0 ? h - y : Math.floor(h / 2);
        renderer.setScissor(0, y, w, height);
        renderer.setViewport(0, y, w, height);
        row.visible = true;
        renderer.render(scene, camera);
        row.visible = false;
      });
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, w, h);
    }
  };
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, dpr, Math.sqrt(1600000 / (w * h))));
    renderer.setSize(w, h, false);
    if (!comparison) {
      camera.right = Math.max(5, (2.62 * w) / h);
      camera.left = -camera.right;
      camera.top = (camera.right * h) / w;
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
    }
    render();
  }
  function command(action: Command) {
    if (action === 'reset') {
      camera.position.set(0, 1.35, 18);
      camera.zoom = 1;
      controls.target.set(0, 0, 0);
    } else if (action === 'in' || action === 'out')
      camera.zoom = T.MathUtils.clamp(camera.zoom * (action === 'in' ? 1.22 : 1 / 1.22), 0.65, 3);
    else {
      const v = new T.Spherical().setFromVector3(camera.position);
      if (action === 'left' || action === 'right') v.theta += action === 'left' ? -0.22 : 0.22;
      else
        v.phi = T.MathUtils.clamp(v.phi + (action === 'up' ? -0.18 : 0.18), 0.07, Math.PI - 0.07);
      camera.position.setFromSpherical(v);
    }
    camera.updateProjectionMatrix();
    controls.update();
    render();
  }
  command('reset');
  resize();
  controls.addEventListener('change', render);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  canvas.addEventListener('webglcontextlost', lost);
  document.addEventListener('visibilitychange', render);

  return {
    command,
    set(model: Model) {
      cancelAnimationFrame(frame);
      const target = model.kind === 'replication' ? model.placed : 0;
      const from = phase;
      const animate =
        previous?.kind === 'replication' &&
        target > from &&
        !matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (
        previous?.kind !== model.kind ||
        (previous.kind === 'outcome' &&
          model.kind === 'outcome' &&
          (previous.id !== model.id || previous.protein !== model.protein)) ||
        (previous.kind === 'pathway' && model.kind === 'pathway' && previous.step !== model.step)
      )
        command('reset');
      previous = model;
      const start = performance.now();
      const motions: Motion[] = [];
      function play(now: number) {
        const t =
          document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches
            ? 1
            : T.MathUtils.clamp((now - start) / 3100, 0, 1);
        for (const move of motions) move(t);
        render();
        if (t < 1) frame = requestAnimationFrame(play);
      }
      function tick(now: number) {
        const t = animate ? T.MathUtils.clamp((now - start) / 650, 0, 1) : 1;
        phase = from + (target - from) * t * t * (3 - 2 * t);
        const hadRows = !!comparison;
        comparison = build(studio, model, phase, motions);
        comparison?.rows.forEach((row) => (row.visible = false));
        if (hadRows !== !!comparison) resize();
        else if (motions.length) play(now);
        else render();
        if (t < 1) frame = requestAnimationFrame(tick);
      }
      tick(start);
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener('visibilitychange', render);
      canvas.removeEventListener('webglcontextlost', lost);
      controls.dispose();
      studio.dispose();
      renderer.dispose();
      queueMicrotask(() => {
        if (!canvas.isConnected && !renderer.getContext().isContextLost())
          renderer.forceContextLoss();
      });
    },
  };
}

function View({
  model,
  lesson,
  title,
  illustration,
  target,
}: {
  illustration: boolean;
  target?: ReactNode;
  model: Model;
  lesson: SessionComponentProps;
  title: string;
}) {
  const marker = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);
  const viewer = useRef<ReturnType<typeof createViewer> | null>(null);
  const { maxDpr, onForceLite2D } = lesson;
  useLayoutEffect(() => {
    const canvas = ref.current!;
    const gl = canvas.getContext('webgl2', {
      antialias: true,
      alpha: true,
      powerPreference: 'low-power',
    });
    if (!gl || gl.isContextLost()) {
      onForceLite2D();
      return;
    }
    // React can remount a renderer on the same canvas during development.
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    let v: ReturnType<typeof createViewer>;
    try {
      v = createViewer(canvas, maxDpr, onForceLite2D, illustration, marker.current);
    } catch {
      onForceLite2D();
      return;
    }
    viewer.current = v;
    return () => {
      v.dispose();
      viewer.current = null;
    };
  }, [maxDpr, onForceLite2D, illustration]);
  // The lesson object also changes on narration, hints and scoring.
  const signature = JSON.stringify(model);
  useLayoutEffect(() => {
    viewer.current?.set(model);
  }, [signature, maxDpr, onForceLite2D, illustration]);
  return (
    <>
      <div
        style={{ position: 'relative', overflow: 'hidden' }}
        className={model.kind === 'mutation' ? 'mutation-comparison' : undefined}
      >
        {model.kind === 'mutation' && <MutationReadout model={model} />}
        <canvas
          ref={ref}
          role="img"
          tabIndex={illustration ? undefined : 0}
          style={illustration ? { cursor: 'default', touchAction: 'auto' } : undefined}
          aria-label={
            illustration
              ? title
              : title + '. Drag or use arrow keys to rotate. Use plus and minus to zoom.'
          }
          onKeyDown={
            illustration
              ? undefined
              : (e) => {
                  const keys: Record<string, Command> = {
                    ArrowLeft: 'left',
                    ArrowRight: 'right',
                    ArrowUp: 'up',
                    ArrowDown: 'down',
                    '+': 'in',
                    '=': 'in',
                    '-': 'out',
                    Home: 'reset',
                  };
                  if (keys[e.key]) {
                    e.preventDefault();
                    viewer.current?.command(keys[e.key]);
                  }
                }
          }
        />
        {model.kind === 'replication' && (
          <div ref={marker} className="rep-anchor">
            {target}
          </div>
        )}
      </div>
      {!illustration && (
        <div className="lab3-tools">
          <span>Drag to rotate</span>
          {(
            [
              ['out', 'Zoom out', Minus],
              ['in', 'Zoom in', Plus],
              ['reset', 'Reset view', RotateCcw],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              aria-label={label}
              onClick={() => viewer.current?.command(key)}
            >
              <Icon size={16} />
            </button>
          ))}
        </div>
      )}
    </>
  );
}

export function LabModel({
  lesson,
  model,
  title,
  children,
  keepDiagram = false,
  illustration = false,
  target,
  legend,
}: {
  lesson: SessionComponentProps;
  model: Model;
  title: string;
  children: ReactNode;
  keepDiagram?: boolean;
  illustration?: boolean;
  target?: ReactNode;
  legend?: ReactNode;
}) {
  const [large, setLarge] = useState(false);
  const expandButton = useModelFocus(large);
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    if (!large) return;
    const el = dialog.current!;
    const old = document.body.style.overflow;
    el.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      el.close();
      document.body.style.overflow = old;
    };
  }, [large]);
  const spatial = lesson.activeGraphicsMode === '3d';
  const description =
    model.kind === 'outcome' && model.protein
      ? model.explanation
      : model.kind === 'redCells'
        ? 'GAG on the left, a disc with a thinner center. GTG on the right, a sickle-shaped cell.'
        : model.kind === 'outcome' && !model.protein && model.id === 'MC1R'
          ? model.edited
            ? 'Original brown rat on the left. Edited ' +
              (model.changed ? 'sandy' : 'brown') +
              ' rat on the right'
            : 'Brown rat with a lighter belly and long tail'
          : model.kind === 'environment' && model.both
            ? ['Dairy', 'Malaria exposure', 'HIV exposure', 'Nylon waste'][model.index] +
              ' present on the left, absent on the right'
            : model.kind === 'chromosomes' && model.pictures
              ? pictureRows(model.card)
                  .map(([a, b]) => a.join(' ') + ' becomes ' + b.join(' '))
                  .join('. ')
              : model.kind === 'mutation'
                ? 'Two DNA double helices. Purple strand of the original, ' +
                  model.before.split('').join(' ') +
                  (model.after
                    ? '. Copy, ' + model.after.split('').join(' ')
                    : '. Copy not yet started')
                : typeof legend === 'string'
                  ? legend
                  : model.kind === 'outcome' && model.edited
                    ? 'Original on the left, edited on the right'
                    : '';
  const causeDescription =
    model.kind === 'cause'
      ? {
          copying: 'Two Cs face each other across a gap in the DNA double helix.',
          chemical: 'A flask and droplets beside a cell.',
          radiation: 'Rays from the sun reach a cell.',
          infectious: 'Three magnified virus particles beside a cell.',
        }[model.cause]
      : '';
  const content = (
    <div className="lab3" data-large={large && spatial}>
      <div className="lab3-head">
        <strong>{title}</strong>
        {!illustration && (
          <button
            type="button"
            ref={spatial ? undefined : expandButton}
            title="Switch graphics for this lesson"
            onClick={() => {
              setLarge(false);
              lesson.onToggleGraphicsMode();
            }}
          >
            View in {spatial ? '2D' : '3D'}
          </button>
        )}
        {spatial && !illustration && (
          <button
            type="button"
            ref={expandButton}
            aria-label={large ? 'Collapse model' : 'Enlarge model'}
            onClick={() => setLarge(!large)}
          >
            {large ? <Shrink size={16} /> : <Expand size={16} />}
          </button>
        )}
      </div>
      {spatial ? (
        <div className="lab3-scene">
          <View
            illustration={illustration}
            target={target}
            model={model}
            title={[title, causeDescription || description].filter(Boolean).join('. ')}
            lesson={lesson}
          />
          {legend && <p>{legend}</p>}
        </div>
      ) : (
        children
      )}
    </div>
  );
  return large ? (
    <dialog
      ref={dialog}
      aria-label={title}
      className="lab3-dialog"
      onCancel={() => setLarge(false)}
    >
      {content}
    </dialog>
  ) : (
    <>
      {content}
      {spatial && keepDiagram && children}
    </>
  );
}
