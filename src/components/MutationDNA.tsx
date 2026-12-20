import * as T from 'three';
import { B_DNA_TWIST, DNA_BASE_INFO, type DnaBase } from '../lib/genetics';
import type { Studio, XYZ } from './labGeometry';

export type MutationModel = {
  kind: 'mutation';
  before: string;
  after: string;
  active: number;
  building?: boolean;
};

// Keep the chosen index even when two adjacent letters are identical.
// The removed pair only exists in the original, the added pair only in the copy.
export function mutationRows({ before, after, active, building }: MutationModel) {
  return [
    { name: 'Original', text: before, focus: before.length >= after.length ? active : -1 },
    { name: 'Copy', text: after, focus: !building && after.length >= before.length ? active : -1 },
  ];
}

export function MutationReadout({ model }: { model: MutationModel }) {
  return (
    <div className="mutation-readout" aria-hidden="true">
      {mutationRows(model).map(({ name, text, focus }) => (
        <div key={name}>
          <strong>{name}</strong>
          <div className="mutation-letters">
            {Array.from(text, (letter, i) => (
              <span
                key={i}
                data-focus={focus === i}
                style={{ color: DNA_BASE_INFO[letter as DnaBase].color }}
              >
                {letter}
              </span>
            ))}
            {model.building && name === 'Copy' && (
              <span className="mutation-unbuilt">
                {'·'.repeat(model.before.length - text.length)}
              </span>
            )}
          </div>
          <small>
            {text.length} {text.length === 1 ? 'base pair' : 'base pairs'}
          </small>
        </div>
      ))}
    </div>
  );
}

// Each sample is a duplex. The readout follows the purple strand from left
// to right. Use the same pitch, phase and spacing in both rows, including
// during assembly. Sequence alignment gaps never become physical DNA.
export function mutationDNA(s: Studio, model: MutationModel) {
  const length = Math.max(model.before.length, model.after.length);
  const step = 0.91,
    radius = 1.02;
  const halfSpan = ((length - 1) / 2 + 0.375) * step + 0.17;
  const point = (i: number, d: number): XYZ => {
    const angle = (i - 1) * B_DNA_TWIST;
    return [(i - (length - 1) / 2) * step, d * Math.cos(angle), d * Math.sin(angle)];
  };
  const sugar = new T.CylinderGeometry(0.173, 0.173, 0.18, 5);
  // Two-ring purines extend farther into the pair than single-ring pyrimidines.
  const offset = (base: DnaBase) => (DNA_BASE_INFO[base].ringType === 'purine' ? 0.09 : -0.09);
  const bars = {
    purine: new T.CapsuleGeometry(0.132, 0.5 + offset('A'), 5, 14),
    pyrimidine: new T.CapsuleGeometry(0.132, 0.5 + offset('T'), 5, 14),
  };
  const up = new T.Vector3(0, 1, 0);
  const rows = mutationRows(model).map(({ text, focus }) =>
    s.specimen(0, () => {
      if (!text) return;
      const bases = Array.from(text) as DnaBase[];
      for (const side of [1, -1]) {
        const rail = side === 1 ? '#926eff' : '#ff9846';
        const steps = (text.length - 1) * 8 + 6;
        const path = Array.from({ length: steps + 1 }, (_, i) => point((i - 3) / 8, side * radius));
        s.tube(path, 0.092, rail);
        bases.forEach((base, i) => {
          const selected = i === focus;
          const letter = side === 1 ? base : DNA_BASE_INFO[base].pair;
          const direction = new T.Vector3(...point(i, side));
          direction.x = 0;
          const node = s.shape(sugar, point(i, side * radius), selected ? '#fff1a8' : rail);
          node.quaternion.setFromUnitVectors(up, new T.Vector3(0, -direction.z, direction.y));
          if (selected) node.scale.setScalar(1.24);
          if (i + 1 < bases.length) s.ball(point(i + 0.5, side * radius), 0.125, '#ffd283');
          const rung = s.shape(
            bars[DNA_BASE_INFO[letter].ringType],
            point(i, side * (0.56 - offset(letter) / 2)),
            DNA_BASE_INFO[letter].color,
          );
          rung.quaternion.setFromUnitVectors(up, direction);
          if (selected) rung.scale.set(1.36, 1, 1.36);
        });
      }
      bases.forEach((base, i) => {
        const count = DNA_BASE_INFO[base].hBonds;
        for (let j = 0; j < count; j++) {
          const midpoint = -offset(base);
          const left = point(i, midpoint - 0.22),
            right = point(i, midpoint + 0.22);
          const shift = (j - (count - 1) / 2) * 0.088;
          left[0] += shift;
          right[0] += shift;
          s.rod(left, right, 0.032, '#c7ecff');
        }
      });
    }),
  );
  return { rows, halfSpan };
}
