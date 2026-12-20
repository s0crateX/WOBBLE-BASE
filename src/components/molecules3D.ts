import * as T from 'three';
import { Studio, type XYZ, sky, teal, gold, pink, violet } from './labGeometry';
import { B_DNA_TWIST, DNA_BASE_INFO, complementDna, transcribeTemplate } from '../lib/genetics';
import { original } from '../lib/mutationLesson';
import { referenceDNA, traceSequence } from '../lib/wobble';

const bands: Record<string, string> = {
  A: '#73d9ff',
  B: '#ffb13e',
  C: '#ff77b0',
  D: '#4be6ae',
  E: '#ab8bff',
  F: '#ffdf60',
  X: '#ff704f',
  Y: '#39cddd',
};
const baseColor = (v: string) =>
  v === 'U' ? '#f483bd' : DNA_BASE_INFO[v as keyof typeof DNA_BASE_INFO].color;

// Each chromatid is a continuous surface. Color changes mark the actual
// segment boundaries, with the centromere immediately before F.
export function chromosome(
  s: Studio,
  row: string[],
  y: number,
  reverse = false,
  offset = 0,
  scale = 1,
  show = true,
  columns = row.length,
  affected?: [number, number],
) {
  const neck = row.length - 1;
  const x = (i: number) => offset + (i - columns / 2) * 0.99 * scale;
  const pos = (i: number, side: number) => {
    const pinch = Math.exp(-(((i - neck) / 0.64) ** 2));
    return new T.Vector3(
      x(i),
      y + side * (0.48 - 0.32 * pinch) * scale,
      side * 0.13 * Math.sin(i * 1.2) * scale,
    );
  };
  const steps = 12,
    radial = 16;
  for (const side of [-1, 1]) {
    const path = new T.CatmullRomCurve3(
      Array.from({ length: row.length * steps + 1 }, (_, i) => pos(i / steps, side)),
    );
    const tube = new T.TubeGeometry(path, row.length * steps, 0.343 * scale, radial);
    const surface = tube.toNonIndexed();
    tube.dispose();
    const colors = new Float32Array(surface.attributes.position.count * 3);
    row.forEach((v, i) => {
      const color = new T.Color(bands[v]);
      const count = steps * radial * 6;
      for (let j = i * count; j < (i + 1) * count; j++) color.toArray(colors, 3 * j);
    });
    surface.setAttribute('color', new T.BufferAttribute(colors, 3));
    s.shape(surface, [0, 0, 0], 'white');
    for (const end of [0, row.length]) {
      const p = pos(end, side);
      s.ball([p.x, p.y, p.z], 0.343 * scale, bands[row[end ? end - 1 : 0]]);
    }
  }
  if (show)
    row.forEach((v, i) => {
      const flip = reverse && i > 0 && i < 4;
      const selected = affected && i >= affected[0] && i <= affected[1];
      s.label(
        v,
        [x(i + 0.5), y, 0],
        Math.max(0.48, 0.6 * scale),
        selected || flip ? gold : 'white',
      );
    });
}

export function expression(s: Studio, dna: string, round: number, edit = -1) {
  const trace = traceSequence(dna);
  const rna = trace.codons.join('');
  const translating = round >= 3;
  const focus = edit >= 0 ? Math.floor(edit / 3) : round % 3;
  const x = (i: number) => (i - 4) * 0.89;
  function row(seq: string, y: number, style: string) {
    let prev: XYZ | undefined;
    Array.from(seq).forEach((v, i) => {
      const p: XYZ = [x(i), y + 0.12 * Math.cos(i * 1.15), 0.29 * Math.sin(i * 1.15)];
      if (prev) s.rod(prev, p, 0.085, style);
      const selected = i === edit;
      s.ball(p, selected ? 0.414 : 0.335, baseColor(v), 0.39, 0.33);
      s.label(v, p, selected ? 0.62 : 0.5, selected ? '#fff4a4' : 'white');
      prev = p;
    });
  }
  if (!translating) {
    row(dna, 1.32, sky);
    // Empty slots show where the next codon will appear without giving the answer.
    for (let i = round * 3; i < round * 3 + 3; i++) s.hoop([x(i), -0.7, 0.42], 0.32, teal);
  }
  row(rna.slice(0, Math.min(9, round * 3)), translating ? -1.15 : -0.7, teal);
  const center = x(focus * 3 + 1);
  if (translating && round < 6 && !trace.lostStart) {
    // Only show the two ribosomal subunits while reading a codon.
    s.ball([center, -0.58, -0.53], 1.37, violet, 0.76, 0.66, 0.54);
    s.ball([center, -1.58, -0.42], 1.19, pink, 0.41, 0.49, 0.6);
  }
  if (!translating) {
    s.label('DNA', [-3.6, 2.15, 0], 0.39, sky);
    s.label('mRNA', [-3.6, -1.99, 0], 0.39, teal);
  } else {
    s.label('mRNA', [-3.6, -2.02, 0], 0.39, teal);
    const chain = trace.chain.slice(0, round - 3);
    chain.forEach((v, i) => {
      const xx = x(3 * i + 1);
      if (v === 'STOP') {
        s.label('STOP', [xx, 1.23, 0], 0.53, pink);
        return;
      }
      if (i) s.rod([xx - 2.67, 1.25, 0], [xx, 1.25, 0], 0.095, gold);
      s.ball([xx, 1.25, 0], 0.66, [gold, pink, sky][i]);
      s.label(v, [xx, 1.25, 0], 0.53);
    });
    if (trace.lostStart) s.label('No start codon', [0, 1.32, 0], 0.53);
    else if (round < 6) s.label('Ribosome', [center, 0.45, 0], 0.43);
  }
}

// The pathway is a guessing activity. Show just the current clue.
export function pathwayClue(s: Studio, step: 3 | 4) {
  const trace = traceSequence(referenceDNA);
  if (step === 3) {
    const points: XYZ[] = Array.from(transcribeTemplate(referenceDNA), (v, i) => {
      const p: XYZ = [(i - 4) * 0.91, 0.48 * Math.sin(i * 0.85), 0.34 * Math.cos(i * 0.85)];
      s.ball(p, 0.38, baseColor(v));
      s.label(v, p, 0.54);
      return p;
    });
    s.tube(points, 0.088, teal);
  } else {
    const colors = [gold, pink, sky];
    let previous: XYZ | undefined;
    trace.chain.forEach((letter, i) => {
      const p: XYZ = [(i - 1) * 2.34, i === 1 ? 0.54 : -0.33, i === 1 ? 0.55 : 0];
      if (previous) s.rod(previous, p, 0.117, gold);
      previous = p;
      s.ball(p, 0.83, colors[i]);
      s.label(letter, p, 0.57);
    });
  }
}

export function helix(s: Studio, highlight = false, mismatch = false) {
  const pos = (i: number, d: number): XYZ => {
    const angle = (mismatch ? i - 5 : i) * B_DNA_TWIST;
    const radius = mismatch ? 1.46 : 1;
    return [
      (i - 5) * (mismatch ? 0.81 : 0.74),
      radius * d * Math.cos(angle),
      radius * d * Math.sin(angle),
    ];
  };
  // Center the same C–C error shown in the flat six-base diagram.
  const dna = mismatch ? 'TGA' + original + 'AT' : 'C' + referenceDNA + 'A',
    partner = complementDna(dna);
  for (const side of [1, -1]) {
    const rail = side === 1 ? violet : '#fb923c';
    // Color the selected stretch directly on the backbone.
    const edges = highlight ? [0, 0.5, 9.5, 10] : [0, 10];
    for (let j = 1; j < edges.length; j++) {
      const pts: XYZ[] = [];
      for (let i = edges[j - 1]; i <= edges[j]; i += 0.25) pts.push(pos(i, side));
      s.tube(pts, mismatch ? 0.15 : 0.105, j === 2 ? teal : rail);
    }
    for (let i = 0; i < dna.length; i++) {
      const incorrect = mismatch && i === 5;
      const letter = side === 1 || incorrect ? dna[i] : partner[i];
      if (!mismatch) {
        s.rod(pos(i, side), pos(i, side * 0.06), 0.11, baseColor(letter));
        continue;
      }
      const end = pos(i, side * (incorrect ? 0.42 : 0.18));
      const r = incorrect ? 0.24 : 0.115;
      s.rod(pos(i, side * 0.96), end, r, baseColor(letter));
      s.ball(end, r, baseColor(letter));
      if (incorrect) {
        s.label(letter, pos(i, side * 0.64), 0.66);
      } else if (side === 1) {
        const bonds = DNA_BASE_INFO[letter as keyof typeof DNA_BASE_INFO].hBonds;
        for (let j = 0; j < bonds; j++) {
          s.ball(pos(i, (j - (bonds - 1) / 2) * 0.079), 0.044, '#edfaff');
        }
      }
    }
  }
}
