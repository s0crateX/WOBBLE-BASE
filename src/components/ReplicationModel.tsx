import { B_DNA_TWIST } from '../lib/genetics';
import { sites } from './ReplicationDiagram';
import { Studio, type XYZ, gold, teal, sky, pink, violet } from './labGeometry';

const clamp = (n: number) => Math.max(0, Math.min(1, n));

// The fork opens toward the right. Interpolate its position independently
// of the user's orbit, keeping the two parental strands continuous.
function forkGeometry(stage: number) {
  const copy = clamp(stage - 3);
  const fork = clamp(stage - 1) * 4.35 + copy * 2.65;
  function point(t: number, side: number, fresh = false): XYZ {
    const open = clamp((fork - t) / 2);
    // Relax the extra twist ahead of the fork, then keep the same base-pair
    // spacing on each daughter duplex.
    const angle = t * (B_DNA_TWIST + 0.1 * (1 - clamp(stage))) - 0.22;
    const radius = (fresh ? -1 : 1) * side * ((1 - open) * 0.98 + open * copy * 0.43);
    return [
      (t - 2.5) * 1.45,
      side * open * 1.23 + radius * Math.cos(angle),
      radius * Math.sin(angle),
    ];
  }
  return { point, fork };
}
export function dockingPoint(stage: number): XYZ | undefined {
  const { point } = forkGeometry(stage);
  switch (stage) {
    case 0:
      return point(4, 1);
    case 1:
      return [-3.625, 0, 0];
    case 2:
      return point(0, 1);
    case 3:
      return point(1, 1);
    case 4:
      return point(2.5, -1, true);
  }
}
export function replication(s: Studio, stage: number, built: number) {
  const { point, fork } = forkGeometry(stage);
  for (const side of [-1, 1]) {
    const index = (col: number) =>
      sites.findIndex((site, i) => site.column === col && i < 6 === side > 0);
    // Sweep continuous rails, leaving the lagging-strand nick open until ligation.
    const rail = (start: number, end: number, fresh: boolean) => {
      const points = Array.from({ length: (end - start) * 4 + 1 }, (_, i) =>
        point(start + i / 4, side, fresh),
      );
      s.tube(points, fresh ? 0.1 : 0.105, fresh ? teal : sky);
    };
    rail(0, 5, false);
    let start = 0;
    for (let col = 0; col <= 5; col++) {
      const join =
        col < 5 &&
        index(col) < built &&
        index(col + 1) < built &&
        (side > 0 || col !== 2 || stage >= 4.6);
      if (!join) {
        if (col > start) rail(start, col, true);
        start = col + 1;
      }
    }
    for (let i = 0; i < 6; i++) {
      const n = index(i),
        a = point(i, side),
        b = point(i, side, true);
      const active = stage >= 3.95 && n === built;
      s.ball(a, active ? 0.265 : 0.185, active ? gold : sky);
      if (n < built) {
        s.ball(b, 0.19, teal);
        s.rod(a, b, 0.07, violet);
      }
      if (side === 1 && i >= fork - 1) {
        const other = point(i, -side);
        const mid: XYZ = [a[0], (a[1] + other[1]) / 2, (a[2] + other[2]) / 2];
        s.rod(a, mid, 0.085, pink);
        s.rod(mid, other, 0.085, violet);
      }
      if (stage >= 3.95)
        s.label(sites[n].template, [a[0], side * 2.27, 0.6], 0.42, n === built ? gold : '#dcf4ff');
    }
    if (stage >= 3.95) {
      s.label(side > 0 ? '3′' : '5′', [-4.34, side * 1.23, 0], 0.54, sky);
      s.label(side > 0 ? '5′' : '3′', [4.34, side * 1.23, 0], 0.54, sky);
    }
  }
  if (stage > 1 && stage < 4) {
    const x = point(Math.max(0, fork - 1), 1)[0];
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      s.ball([x, 0.47 * Math.cos(a), 0.47 * Math.sin(a)], 0.32, i % 2 ? pink : '#e45396');
    }
  }
  if (stage > 0 && stage < 2) {
    const p = point(4, 1);
    s.ball([p[0], p[1] + 0.22, p[2] - 0.09], 0.49, violet, 0.32, 0.38);
    s.ball([p[0] + 0.07, p[1] - 0.17, p[2] - 0.08], 0.38, '#8967da', 0.22, 0.32);
  }
  if (stage > 2 && stage < 4) {
    // Primers belong on the exposed templates only.
    for (const [col, side] of [
      [0, 1],
      [2, -1],
    ]) {
      const points: XYZ[] = [];
      for (let j = 0; j < 3; j++) {
        const [x, y, z] = point(col + side * j * 0.22, side);
        const primer: XYZ = [x, y - side * 0.41, z];
        points.push(primer);
        s.rod([x, y, z], primer, 0.045, gold);
        s.ball(primer, 0.135, gold);
      }
      s.tube(points, 0.08, gold);
    }
  }
  if (stage >= 3.95 && built < 12) {
    const site = sites[built];
    s.label('Pair ' + site.template + ' with…', [0, 0, 0.6], 0.46, gold);
  } else if (stage === 5) {
    s.label(
      '5′  ' +
        sites
          .slice(0, 6)
          .map((site) => site.match)
          .join('  ') +
        '  3′',
      [0, 0.41, 0.6],
      0.39,
      teal,
    );
    s.label(
      '3′  ' +
        sites
          .slice(0, 6)
          .map((site) => site.template)
          .join('  ') +
        '  5′',
      [0, -0.41, 0.6],
      0.39,
      teal,
    );
  }
}
