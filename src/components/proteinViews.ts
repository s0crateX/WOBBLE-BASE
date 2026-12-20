import { MathUtils, CapsuleGeometry } from 'three';
import type { GeneCaseId } from '../lib/storage';
import { Studio, type XYZ, gold, sky, teal, violet } from './labGeometry';
import { chlorideChannel, type Motion } from './specimens3D';

// Schematic views of function. Distances, times and molecule counts are illustrative.
function hemoglobin(s: Studio, x: number, changed: boolean, low: boolean, moves: Motion[]) {
  if (low) {
    // Compare the abundance of functioning tetramers rather than deleting one of their chains.
    for (const [cx, cy] of changed
      ? [[0, 0]]
      : [
          [-0.89, 0.92],
          [0.89, 0.92],
          [-0.89, -0.92],
          [0.89, -0.92],
        ]) {
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          s.ball(
            [x + cx + i * 0.35, cy + j * 0.35, i * j * 0.09],
            0.43,
            i === j ? '#ef5775' : '#aa385f',
          );
          s.ball([x + cx + i * 0.35, cy + j * 0.35, 0.45 + i * j * 0.09], 0.14, gold, 0.14, 0.06);
          for (const side of [-1, 1]) {
            const oxygen = s.ball(
              [x + cx + i * 0.35 + side * 0.075, cy + j * 0.35, 0.6 + i * j * 0.09],
              0.09,
              teal,
            );
            moves.push(
              (t) =>
                (oxygen.position.y = cy + j * (0.35 + 0.38 * MathUtils.smoothstep(t, 0.25, 0.93))),
            );
          }
        }
    }
    return;
  }
  if (changed) {
    // Repeating HbS units packing into a fiber at low oxygen.
    for (let i = 0; i < 6; i++) {
      const a = i * 0.48;
      for (const side of [-1, 1]) {
        const cx = x + side * 0.51 * Math.cos(a) + 0.19 * (i - 2.5);
        for (const j of [-1, 1])
          for (const k of [-1, 1]) {
            const bead = s.ball(
              [
                cx + j * 0.21,
                (i - 2.5) * 0.69 + k * 0.16,
                side * 0.51 * Math.sin(a) + j * k * 0.13,
              ],
              0.29,
              j === k ? '#fa7c8e' : '#be355d',
              0.245,
              0.26,
            );
            moves.push(
              (t) =>
                (bead.position.x =
                  cx - x + j * 0.21 + side * 0.42 * (1 - MathUtils.smoothstep(t, 0, 0.72))),
            );
          }
      }
    }
    return;
  }
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      const c = i === j ? '#ef5775' : '#aa385f';
      const cx = x + i * 0.72,
        cy = j * 0.74,
        z = i * j * 0.19;
      s.ball([cx, cy, z], 0.88, c, 0.85, 0.72);
      for (let n = 0; n < 6; n++) {
        const a = (n * Math.PI) / 3;
        s.ball(
          [cx + 0.55 * Math.cos(a), cy + 0.56 * Math.sin(a), z + 0.1 * Math.cos(3 * a)],
          0.4,
          c,
          0.4,
          0.49,
        );
      }
      s.ball([cx, cy, z + 0.69], 0.38, gold, 0.35, 0.09);
      for (const side of [-1, 1]) {
        const oxygen = s.ball([cx + side * 0.124, cy, z + 0.85], 0.15, teal);
        moves.push((t) => {
          const release = MathUtils.smoothstep(t, 0.25, 0.93);
          oxygen.position.y = cy + j * 0.98 * release;
          oxygen.position.z = z + 0.85 + 0.4 * release;
        });
      }
    }
}

function checkpoint(s: Studio, x: number, failed: boolean, moves: Motion[], absent: boolean) {
  // The binding site is regulatory DNA. p53 controls transcription of checkpoint genes.
  const point = (i: number, side: number): XYZ => [
    x + (i - 10) * 0.19,
    -0.85 + side * 0.42 * Math.cos(i * 0.56),
    side * 0.42 * Math.sin(i * 0.56),
  ];
  for (const side of [-1, 1])
    s.tube(
      Array.from({ length: 21 }, (_, i) => point(i, side)),
      0.09,
      side > 0 ? sky : teal,
    );
  for (let i = 0; i <= 20; i += 2) s.rod(point(i, 1), point(i, -1), 0.058, gold);
  if (absent) {
    s.label('No p53', [x, 0.85, 0], 0.52, gold);
    return;
  }
  for (const side of [-1, 1])
    for (const depth of [-1, 1]) {
      const cx = x + side * (depth > 0 ? 0.52 : 1.04);
      const y = depth > 0 ? 0.23 : 0.62;
      const parts = [
        s.ball([cx, y, depth * 0.38], 0.52, depth > 0 ? violet : '#b69aff', 0.67, 0.49),
        s.ball([cx - side * 0.28, y + 0.44, depth * 0.34], 0.38, '#9e77e8'),
        s.ball([cx - side * 0.06, y - 0.42, depth * 0.38], 0.31, '#d8b6ff'),
      ];
      for (const part of parts) {
        const start = part.position.y;
        moves.push(
          (t) =>
            (part.position.y = start + 0.78 * (failed ? 1 : 1 - MathUtils.smoothstep(t, 0, 0.65))),
        );
      }
    }
}

function missingMembraneProtein(s: Studio, x: number, channel: boolean) {
  // An absent protein leaves a continuous membrane, never an open hole.
  for (let i = -6; i <= 6; i++)
    for (const row of [-1, 1]) {
      const px = x + i * 0.31;
      s.ball([px, row * 0.68, 0], 0.16, gold);
      for (const dx of [-0.066, 0.066])
        s.rod([px + dx, row * 0.6, 0], [px + dx, row * 0.04, 0], 0.05, '#d88732');
    }
  s.label(channel ? 'No channel' : 'No MC1R', [x, 1.55, 0], 0.46, gold);
  for (let i = -2; i <= 2; i++)
    s.ball([x + i * 0.5, -1.42 + 0.14 * (i % 2), 0], 0.17, channel ? teal : '#eeba69');
}

function receptor(s: Studio, x: number, light: boolean, moves: Motion[]) {
  for (const side of [-1, 1])
    for (const row of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const px = x + side * (1.24 + i * 0.32);
        s.ball([px, row * 0.68, 0], 0.16, gold);
        s.rod([px, row * 0.6, 0], [px, row * 0.04, 0], 0.086, '#d88732');
      }
  let end: XYZ | undefined;
  for (let i = 0; i < 7; i++) {
    const angle = (i * 2 * Math.PI) / 7;
    const path: XYZ[] = Array.from({ length: 28 }, (_, k) => {
      const y = (i % 2 ? 1 : -1) * (k / 27 - 0.5) * 1.85;
      return [
        x + 0.76 * Math.cos(angle) + 0.14 * Math.sin(k) + y * 0.13,
        y,
        0.63 * Math.sin(angle) + 0.14 * Math.cos(k),
      ];
    });
    if (end)
      s.tube(
        [end, [(end[0] + path[0][0]) / 2, end[1] * 1.36, (end[2] + path[0][2]) / 2], path[0]],
        0.083,
        '#c7afff',
      );
    s.tube(path, 0.143, i % 2 ? violet : '#b083ff');
    end = path.at(-1);
  }
  for (let i = -2; i <= 2; i++) {
    const pigment = s.ball([x + i * 0.48, -1.83, 0], 0.19, light ? '#eeba69' : '#9e5933');
    moves.push((t) =>
      pigment.scale.setScalar(0.19 * MathUtils.smoothstep(t, 0.12 * Math.abs(i), 0.68)),
    );
  }
}

export function airway(s: Studio, x: number, thick: boolean, moves: Motion[]) {
  for (let i = -2; i <= 2; i++) {
    const px = x + i * 0.78;
    s.ball([px, -1.22, 0], 0.405, '#8a71da', 0.88, 0.58);
    s.ball([px, -1.4, 0.5], 0.24, '#5439a6', 0.33, 0.17);
    for (const dx of [-0.22, 0, 0.22])
      s.tube(
        [
          [px + dx, -0.58, 0],
          [px + dx + 0.06, -0.04, 0],
          [px + dx + 0.19, 0.36, 0],
        ],
        0.041,
        teal,
      );
  }
  const mucus = s.shape(
    new CapsuleGeometry(0.48, 3.07, 8, 32),
    [x, 0.62, 0],
    thick ? '#f4bb52' : '#66d5ed',
    0.9,
  );
  mucus.rotation.z = Math.PI / 2;
  moves.push((t) => {
    const height = 0.24 + (thick ? 0.44 * MathUtils.smoothstep(t, 0, 0.7) : 0);
    mucus.scale.x = height / 0.48;
    mucus.position.y = 0.34 + height;
  });
  for (let i = -1; i <= 1; i++) {
    const particle = s.ball([x + i * 0.76, 0, 0.4], 0.13, '#ff8066');
    moves.push((t) => {
      particle.position.x = i * 0.76 + (thick ? 0.04 : 1.45) * (t - 0.5);
      particle.position.y = thick ? 0.84 + 0.46 * MathUtils.smoothstep(t, 0, 0.7) : 0.84;
    });
  }
}

export function proteinView(
  s: Studio,
  id: GeneCaseId,
  x: number,
  changed: boolean,
  low: boolean,
  moves: Motion[],
  absent = false,
) {
  if (absent && (id === 'CFTR' || id === 'MC1R'))
    return missingMembraneProtein(s, x, id === 'CFTR');
  switch (id) {
    case 'HBB':
      return hemoglobin(s, x, changed, low, moves);
    case 'CFTR':
      return chlorideChannel(s, x, changed, moves);
    case 'TP53':
      return checkpoint(s, x, changed, moves, absent);
    case 'MC1R':
      return receptor(s, x, changed, moves);
  }
}
