import * as T from 'three';
import { rat } from './rat3D';
import { Studio, type XYZ, sky, teal, gold, pink, violet } from './labGeometry';
import type { MutagenCause } from '../lib/curriculum';
import type { GeneCaseId } from '../lib/storage';
import { helix } from './molecules3D';

const tau = Math.PI * 2,
  red = '#ed4162';
export function trait(s: Studio, id: number, x: number, changed: boolean) {
  if (id === 0) {
    const color = changed ? '#ffd0e3' : '#ff5197';
    s.tube(
      [
        [x, -1.65, -0.25],
        [x + 0.12, -0.9, -0.33],
        [x, 0.4, -0.23],
      ],
      0.085,
      '#4fc98a',
    );
    s.ball([x - 0.37, -1.04, -0.2], 0.54, '#57df96', 0.22, 0.12).rotation.z = -0.48;
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 8; i++) {
        const a = (tau * i) / 8 + j * 0.38,
          r = j ? 0.61 : 0.94;
        const petal = s.ball(
          [x + Math.cos(a) * r, 0.38 + Math.sin(a) * r, j * 0.29],
          j ? 0.55 : 0.68,
          color,
          0.37,
          0.2,
        );
        petal.rotation.order = 'ZXY';
        petal.rotation.z = a;
        petal.rotation.y = j ? -0.32 : -0.12;
      }
    s.ball([x, 0.38, 0.6], 0.44, gold, 0.44, 0.28);
    for (let i = 0; i < 12; i++)
      s.ball(
        [x + 0.3 * Math.cos((i * tau) / 12), 0.38 + 0.3 * Math.sin((i * tau) / 12), 0.79],
        0.07,
        '#fff187',
      );
  } else if (id === 1) {
    s.ball([x, 0, 0], 1.47, '#f1f8ff');
    s.ball([x, 0, 1.27], 0.85, changed ? '#e5962e' : '#774326', 0.85, 0.33);
    // Trace the curvature of the iris to keep the fibers on its surface.
    for (let i = 0; i < 52; i++) {
      const a = (tau * i) / 52;
      const at = (r: number): XYZ => [
        x + r * Math.cos(a),
        r * Math.sin(a),
        1.27 + 0.33 * Math.sqrt(1 - (r / 0.85) ** 2),
      ];
      const color = changed ? '#ffc86c' : '#bc7344';
      s.rod(at(0.4), at(0.59), 0.012, color);
      s.rod(at(0.59), at(0.69 + 0.076 * Math.sin(i * 2.4)), 0.012, color);
    }
    s.ball([x, 0, 1.58], 0.4, '#15142b', 0.4, 0.12);
    s.ball([x - 0.18, 0.22, 1.661], 0.11, '#ffffff', 0.11, 0.035);
  } else {
    for (let i = -1; i <= 1; i++) hair(s, x, i, changed);
  }
}

// A tapered lock has fine longitudinal highlights and a smaller curl at its tip.
function hair(s: Studio, x: number, lock: number, wavy: boolean) {
  const points = Array.from({ length: 48 }, (_, j) => {
    const t = j / 47;
    const angle = t * (wavy ? 8.3 : 18.2) + lock * 0.54 + 0.55 * Math.sin(t * 5);
    const radius = (wavy ? 0.32 : 0.37) * (0.86 + 0.14 * Math.sin(t * 4 + lock));
    return new T.Vector3(
      x + lock * 0.86 + radius * Math.sin(angle),
      1.68 - t * 3.35,
      radius * Math.cos(angle) * (wavy ? 0.34 : 1),
    );
  });
  const path = new T.CatmullRomCurve3(points);
  const steps = 92,
    sides = 24;
  const mesh = new T.TubeGeometry(path, steps, 1, sides);
  const { position, normal } = mesh.attributes;
  const colors: number[] = [];
  const tone = new T.Color(lock === 0 ? '#713c31' : '#934e36');
  const n = new T.Vector3();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const center = path.getPointAt(t);
    const width =
      0.164 * (1 - 0.9 * T.MathUtils.smoothstep(t, 0.65, 1)) * Math.min(1, Math.sqrt(t * 38));
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j;
      n.fromBufferAttribute(normal, k);
      const ridge = j % 3 === 0 ? 0.82 : 1;
      n.multiplyScalar(width * ridge).add(center);
      position.setXYZ(k, n.x, n.y, n.z);
      const light = (j % 3 === 0 ? 0.66 : 1.18) * (0.82 + 0.32 * t);
      colors.push(tone.r * light, tone.g * light, tone.b * light);
    }
  }
  mesh.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  s.shape(mesh, [0, 0, 0], 'white');
}

// Revolve a biconcave cross section. For a sickled cell taper both ends
// of the curved body instead of scaling a circular disk.
export function blood(
  s: Studio,
  x: number,
  y: number,
  r: number,
  sickle = false,
  pale = false,
  detailed = false,
) {
  let g: T.BufferGeometry;
  if (sickle) {
    // Taper a gently curved, flattened cell along a smooth arc.
    const path = new T.CatmullRomCurve3(
      Array.from({ length: 17 }, (_, i) => {
        const angle = (i / 8 - 1) * 1.35;
        return new T.Vector3(
          1.04 * Math.sin(angle),
          0.77 - 1.13 * Math.cos(angle),
          0.08 * Math.sin(2 * angle),
        );
      }),
    );
    const curved = new T.TubeGeometry(path, 48, 1, 20, false);
    const attr = curved.attributes.position;
    for (let i = 0; i <= 48; i++) {
      const center = path.getPointAt(i / 48);
      const radius = 0.35 * Math.sin((Math.PI * i) / 48) ** 0.72;
      for (let j = 0; j <= 20; j++) {
        const n = i * 21 + j;
        const p = new T.Vector3().fromBufferAttribute(attr, n).lerp(center, 1 - radius);
        attr.setXYZ(n, p.x, p.y, center.z + (p.z - center.z) * 0.63);
      }
    }
    curved.computeVertexNormals();
    g = curved;
  } else {
    const points = [
      [0, -0.13],
      [0.3, -0.16],
      [0.62, -0.29],
      [0.79, -0.3],
      [0.94, -0.2],
      [1, 0],
      [0.94, 0.2],
      [0.79, 0.3],
      [0.62, 0.29],
      [0.3, 0.16],
      [0, 0.13],
    ];
    const path = new T.SplineCurve(points.map(([a, b]) => new T.Vector2(a, b)));
    g = new T.LatheGeometry(path.getPoints(50), 48);
  }
  if (detailed) {
    const pos = g.attributes.position;
    const colors = new T.Float32BufferAttribute(new Float32Array(pos.count * 3), 3);
    const rim = new T.Color(pale ? '#fd858d' : '#cd1836');
    const middle = new T.Color(pale ? '#ffe2cf' : '#ff8582');
    for (let i = 0; i < pos.count; i++) {
      const radius = Math.hypot(pos.getX(i), pos.getZ(i));
      const shade = sickle ? 0.12 : 1 - T.MathUtils.smoothstep(radius, 0.05, pale ? 0.83 : 0.63);
      const c = rim.clone().lerp(middle, shade * 0.48);
      colors.setXYZ(i, c.r, c.g, c.b);
    }
    g.setAttribute('color', colors);
  }
  const m = s.shape(
    g,
    [x, y, 0],
    detailed ? '#ffffff' : pale ? '#ffa6af' : red,
    1,
    detailed ? 0.46 : undefined,
  );
  m.scale.setScalar(r);
  m.rotation.set(sickle ? 0.15 : 0.89, 0.19, -0.35 + y * 0.34);
  return m;
}

// Color the cell surface by thickness to keep the central pallor visible on
// small screens. Both discs and sickled cells retain their full 3D profiles.
export type Motion = (progress: number) => void;
function redCellPair(s: Studio, x: number, changed: boolean, low: boolean, motions: Motion[]) {
  const sickle = changed && !low;
  const poses = [
    [-0.81, 0.65, 1.1, 0.92, 0.32],
    [0.89, -0.66, 0.97, 0.37, -0.56],
  ];
  for (const [dx, y, r, tilt, roll] of poses) {
    const mesh = blood(s, x + dx, y, r, sickle, low, true);
    mesh.rotation.set(sickle ? 0.25 : tilt, 0.14, roll, 'ZXY');
    mesh.position.z = y * 0.38;
    const baseScale = mesh.scale.y;
    motions.push((t) => {
      const wave = Math.sin(2 * Math.PI * t);
      mesh.position.x = dx + (sickle ? 0.035 : 0.25) * wave;
      mesh.rotation.x = sickle ? 0.25 : tilt + 0.3 * wave;
      mesh.scale.y = baseScale * (1 - (sickle ? 0 : 0.1) * wave * wave);
    });
  }
}

// A cutaway through the bilayer leaves the pore visible from the front.
// The two six-helix bundles and paired cytoplasmic lobes are schematic.
export function chlorideChannel(s: Studio, x: number, impaired: boolean, motions: Motion[]) {
  for (const side of [-1, 1]) {
    for (const z of [-0.37, 0, 0.37]) {
      for (let i = 0; i < 3; i++) {
        const cx = x + side * (1.1 + 0.355 * i);
        for (const row of [-1, 1]) {
          s.ball([cx, 0.57 * row, z], 0.177, z > 0 ? '#ffc964' : '#e79e43');
          for (const offset of [-0.069, 0.069]) {
            s.rod(
              [cx + offset, row * 0.47, z],
              [cx + offset * 1.2, row * 0.025, z + 0.054],
              0.048,
              '#d9823a',
            );
          }
        }
      }
    }
    const tint = side < 0 ? '#9472ec' : '#b292ff';
    const ends: XYZ[] = [];
    for (let i = 0; i < 6; i++) {
      const angle = ((i + 0.25) * tau) / 6;
      const a = Math.cos(angle),
        b = Math.sin(angle);
      const path: XYZ[] = [
        [x + side * (0.72 + 0.3 * a), 0.86 + 0.12 * b, 0.41 * b],
        [x + side * (0.62 + 0.32 * a), 0.36, 0.44 * b],
        [x + side * ((impaired ? 0.32 : 0.65) + 0.23 * a), -0.03, 0.39 * b],
        [x + side * (0.79 + 0.32 * a), -0.76, 0.4 * b],
        [x + side * (0.86 + 0.28 * a), -1.03 + 0.12 * a, 0.38 * b],
      ];
      s.tube(path, 0.195, i % 2 ? tint : '#7954cc');
      if (i % 2) {
        const prev = ends.at(-1)!;
        s.tube([prev, [prev[0], 1.12 + 0.11 * b, 0.29 * b], path[0]], 0.078, tint);
      }
      ends.push(path[0]);
    }
    s.ball([x + side * 0.84, -1.32, 0], 0.54, tint, 0.49, 0.53);
    s.ball([x + side * 0.59, -1.52, 0.15], 0.38, tint, 0.34, 0.39);
    s.ball([x + side * 1.13, -1.24, 0.12], 0.32, '#8864de', 0.35, 0.37);
  }
  const ions = impaired
    ? [
        [-0.55, -2.04],
        [0, -1.8],
        [0.55, -2.04],
        [0, -1.12],
      ]
    : [
        [0, -1.88],
        [0, -1.09],
        [0, -0.36],
        [0, 0.38],
        [0, 1.15],
        [0.14, 1.95],
      ];
  for (const [dx, y] of ions) {
    const ion = s.ball([x + dx, y, 0], 0.177, teal);
    motions.push((t) => {
      ion.position.y = impaired
        ? y + 0.08 * Math.sin(4 * Math.PI * t)
        : ((y + 2.27 + t * 4.54) % 4.54) - 2.27;
    });
  }
  s.label('Cl⁻', [x + (impaired ? 1.24 : 0.81), impaired ? -2.09 : 1.92, 0], 0.48, '#9affef');
}

function checkpointCell(s: Studio, x: number, y: number, z: number, r: number, phase: number) {
  // Slightly uneven cell boundary around an intact interphase nucleus.
  const shell = new T.SphereGeometry(1, 48, 32);
  const pos = shell.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i),
      v = pos.getY(i),
      w = pos.getZ(i);
    const scale =
      r * (1 + 0.044 * Math.sin(4 * u + phase) * Math.cos(5 * v) + 0.025 * Math.sin(6 * w - 3 * v));
    pos.setXYZ(i, u * scale, (0.9 + 0.065 * Math.cos(phase)) * v * scale, 0.91 * w * scale);
  }
  shell.computeVertexNormals();
  s.shape(shell, [x, y, z], '#56ccff', 0.34);
  const p = (a: number, b: number, c: number): XYZ => [x + r * a, y + r * b, z + r * c];
  const nucleus = phase === 0 ? 0.49 : 0.58;
  s.ball(p(-0.06, 0.04, 0), nucleus * r, '#a586ff', nucleus * r, nucleus * r, 0.61);
  s.ball(p(-0.18 * Math.cos(phase), 0.15 * Math.sin(phase + 1), 0.21), 0.16 * r, '#6630af');
  for (let j = 0; j < 2; j++) {
    const pts = Array.from({ length: 38 }, (_, i) => {
      const t = (tau * i) / 37;
      return p(
        -0.06 + 0.3 * Math.cos(t + phase + j * 0.55) + 0.07 * Math.cos(4 * t + j),
        0.04 + 0.28 * Math.sin(t + phase) + 0.083 * Math.sin(5 * t + j),
        0.115 * (j ? 1 : -1) + 0.14 * Math.sin(3 * t),
      );
    });
    s.tube(pts, 0.018 * r, j ? '#ffb7da' : '#ffd4f5');
  }
  for (const theta of [0.84, 2.58, 4.07, 5.4]) {
    const a = theta + phase + 0.15 * Math.sin(phase + theta);
    const at = (u: number, v: number, d: number) =>
      p((0.735 + v) * Math.cos(a) - u * Math.sin(a), (0.7 + v) * Math.sin(a) + u * Math.cos(a), d);
    s.ball(at(0, 0, 0), 0.225 * r, '#ff9852', 0.111 * r, 0.111 * r).rotation.z = a + Math.PI / 2;
    s.tube(
      Array.from({ length: 8 }, (_, i) =>
        at((i - 3.5) * 0.042, i % 2 ? 0.046 : -0.046, 0.095 - 0.003 * (i - 3.5) ** 2),
      ),
      0.017 * r,
      '#fff49b',
    );
  }
  if (phase !== 0) return;
  for (const side of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const radius = 0.57 + j * 0.078;
      s.tube(
        Array.from({ length: 13 }, (_, i) => {
          const a = (i - 6) * 0.086;
          return p(
            side * (radius + 0.027 * Math.sin(8 * a + j)) * Math.cos(a) - 0.04,
            radius * Math.sin(a),
            0.16 + 0.09 * Math.cos(5 * a + j),
          );
        }),
        0.034 * r,
        side === 1 ? teal : '#7c9bff',
      );
    }
  }
  for (let i = 0; i < 25; i++) {
    const v = radial(i, 25);
    s.ball(
      p(0.82 * v.x, 0.78 * v.y, 0.78 * v.z),
      r * (0.021 + 0.009 * (i % 3)),
      i % 2 ? sky : '#ffc2cf',
    );
  }
}

export function outcome(
  s: Studio,
  id: GeneCaseId,
  x: number,
  changed: boolean,
  low: boolean,
  motions: Motion[] = [],
) {
  if (id === 'HBB') redCellPair(s, x, changed, low, motions);
  else if (id === 'CFTR') chlorideChannel(s, x, changed, motions);
  else if (id === 'TP53') {
    if (!changed) checkpointCell(s, x, 0, 0, 1.98, 0);
    else {
      // Crowded, uneven daughter cells in a small tissue cluster.
      for (const [dx, y, z, r, phase] of [
        [-0.52, 1.18, -0.38, 0.87, 0.7],
        [0.92, 0.89, -0.34, 0.78, 1.1],
        [-1.19, -0.19, 0.11, 0.78, 1.6],
        [1.22, -0.54, 0.08, 0.72, 2.6],
        [-0.24, -1.21, -0.3, 0.82, 3],
        [0.13, 0.09, 0.98, 0.73, 4.3],
      ]) {
        const start = s.root.children.length;
        checkpointCell(s, x + dx, y, z, r, phase);
        const cell = new T.Group();
        cell.position.set(x + dx, y, z);
        for (const part of s.root.children.slice(start)) {
          part.position.sub(cell.position);
          cell.add(part);
        }
        s.root.add(cell);
        motions.push((t) =>
          cell.scale.setScalar(
            phase > 4 ? 1 : T.MathUtils.smoothstep(t, phase * 0.19, phase * 0.19 + 0.38),
          ),
        );
      }
    }
  } else rat(s, x, changed, motions);
}
// Each object is drawn at its own magnification. Keep exposure cues separate
// from the trait so a mosquito can't appear to be standing on a blood cell.
function lactase(s: Studio, x: number, y: number) {
  // Folded domains flank an open substrate cleft on the right.
  for (const [dx, dy, r, c] of [
    [-0.76, 0.28, 0.93, '#1eb5af'],
    [-0.63, -0.66, 0.87, '#20cbad'],
    [0.43, -0.61, 0.84, '#44e5bd'],
    [0.46, 0.59, 0.94, '#52e6d3'],
  ] as const) {
    const g = new T.SphereGeometry(1, 72, 48);
    const a = g.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const u = a.getX(i),
        v = a.getY(i),
        w = a.getZ(i);
      const f =
        r *
        (1 +
          0.105 * Math.sin(6 * u + dx) * Math.cos(7 * v + dy) +
          0.07 * Math.sin(9 * w + 5 * v) * Math.cos(9 * u) +
          0.035 * Math.sin(18 * u + 15 * w) * Math.sin(17 * v));
      a.setXYZ(i, u * f, v * f * 0.87, w * f);
    }
    g.computeVertexNormals();
    s.shape(g, [x + dx, y + dy, dx * 0.25], c);
  }
}
function lactose(s: Studio, x: number, y: number) {
  const oxygen = '#ff5262';
  for (const sign of [-1, 1]) {
    const center = x + sign * 0.88;
    const ring = Array.from({ length: 6 }, (_, i): XYZ => {
      const a = (i * tau) / 6;
      return [center - sign * 0.59 * Math.cos(a), y + 0.62 * Math.sin(a), 0.15 * (-1) ** i];
    });
    for (const [i, p] of ring.entries()) {
      s.rod(p, ring[(i + 1) % 6], 0.068, '#ffe6b9');
      s.ball(p, 0.174, i === (sign < 0 ? 1 : 2) ? oxygen : sign < 0 ? gold : pink);
      if (i === (sign < 0 ? 1 : 2)) continue;
      const end: XYZ =
        i === 0
          ? [x, y, 0]
          : [center + 1.51 * (p[0] - center), y + 1.51 * (p[1] - y), -p[2] * 0.65];
      s.rod(p, end, 0.06, '#ffe6b9');
      if (i === (sign < 0 ? 2 : 1)) {
        const hydroxyl: XYZ = [end[0] - 0.2, end[1] + 0.22, end[2] + 0.14];
        s.ball(end, 0.14, sign < 0 ? gold : pink);
        s.rod(end, hydroxyl, 0.05, '#ffe6b9');
        s.ball(hydroxyl, 0.11, oxygen);
      } else if (i !== 0 || sign === 1) s.ball(end, 0.124, oxygen);
    }
  }
}
function mosquito(s: Studio, x: number, y: number) {
  const dark = '#684537',
    light = '#f6d59c';
  const p = (a: number, b: number, c = 0): XYZ => [x + a, y + b, c];
  for (let i = 0; i < 8; i++) {
    const r = 0.14 - 0.006 * i;
    s.ball(
      p(-0.29 - i * 0.17, 0.05 + i * 0.057),
      0.155,
      i % 2 ? dark : '#bb7e44',
      r,
      r,
    ).rotation.z = -0.31;
  }
  s.ball(p(0, 0), 0.34, '#a87045', 0.26, 0.26);
  s.ball(p(0.39, -0.1), 0.19, dark);
  s.rod(p(0.47, -0.14), p(1.56, -0.79), 0.027, light);
  for (const side of [-1, 1]) {
    s.ball(p(0.46, -0.075, side * 0.13), 0.105, '#241f30');
    s.tube(
      [p(0.46, 0, side * 0.07), p(0.71, 0.19, side * 0.24), p(1, 0.25, side * 0.37)],
      0.014,
      light,
    );
    const tip = p(-1.24, side === 1 ? 0.89 : 1.39, side * 0.76);
    const start = p(0, 0.15, side * 0.12);
    const v = new T.Vector3(...tip).sub(new T.Vector3(...start));
    const wing = s.ball(
      p(-0.62, (tip[1] - y + 0.15) / 2, side * 0.44),
      v.length() / 2,
      '#aadeff',
      0.166,
      0.042,
      0.62,
    );
    wing.rotation.set(0, -Math.asin(v.z / v.length()), Math.atan2(v.y, v.x), 'ZYX');
    s.rod(start, tip, 0.014, '#d5edff');
    for (const j of [-1, 0, 1]) {
      const knee = p(0.91 * j + 0.24 * side, -0.015 - 0.18 * j, side * 0.63);
      const foot = p(1.54 * j + 0.31 * side, -0.96 + 0.11 * side, side * 1.01);
      s.rod(p(j * 0.12, -0.1, side * 0.1), knee, 0.031, light);
      s.rod(knee, foot, 0.024, '#cc956d');
      s.rod(foot, p(1.54 * j + 0.31 * side + 0.16, -1 + 0.11 * side, side * 1.11), 0.018, light);
    }
  }
}

// Evenly spaced surface features without pole bunching.
function radial(i: number, n: number) {
  const h = 1 - (2 * (i + 0.5)) / n,
    a = i * 2.399963,
    r = Math.sqrt(1 - h * h);
  return new T.Vector3(r * Math.cos(a), h, r * Math.sin(a));
}
function lymphocyte(s: Studio, x: number, y: number) {
  const g = new T.SphereGeometry(1, 80, 56),
    attr = g.attributes.position;
  for (let i = 0; i < attr.count; i++) {
    const a = attr.getX(i),
      b = attr.getY(i),
      c = attr.getZ(i);
    const k =
      1.43 +
      0.085 * Math.sin(14 * a + 6 * c) * Math.sin(12 * b - 4 * c) +
      0.05 * Math.sin(20 * c + 14 * b + 6 * a);
    attr.setXYZ(i, k * a, k * b, k * c);
  }
  g.computeVertexNormals();
  s.shape(g, [x, y, 0], '#678deb');
  for (let i = 0; i < 70; i++) {
    const v = radial(i, 70);
    const bump = s.ball(
      [x + v.x * 1.42, y + v.y * 1.42, v.z * 1.42],
      0.084,
      '#96bcff',
      0.16 + 0.07 * Math.sin(i),
      0.083,
    );
    bump.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v);
  }
}
function hivParticle(s: Studio, x: number, y: number) {
  s.ball([x, y, 0], 1.16, '#fe7fac', 1.16, 1.16, 0.42);
  const core = s.shape(new T.CylinderGeometry(0.18, 0.52, 1.55, 32), [x, y, 0], '#ffac48');
  core.rotation.z = -0.48;
  for (let i = 0; i < 6; i++) {
    const h = i * 0.265 - 0.66;
    const band = s.hoop([x + 0.462 * h, y + 0.887 * h, 0], 0.35 - 0.22 * h, '#ffe592');
    band.rotation.set(Math.PI / 2, 0, -0.48, 'ZXY');
  }
  for (let i = 0; i < 15; i++) {
    const v = radial(i, 15);
    const at = (r: number): XYZ => [x + r * v.x, y + r * v.y, r * v.z];
    s.rod(at(1.09), at(1.37), 0.054, '#ffb69b');
    for (let j = 0; j < 3; j++) {
      const d = new T.Vector3(1, 0, 0)
        .cross(v)
        .normalize()
        .applyAxisAngle(v, (j * tau) / 3)
        .multiplyScalar(0.09);
      const a = at(1.4);
      s.ball([a[0] + d.x, a[1] + d.y, a[2] + d.z], 0.115, gold);
    }
  }
}
function bacterium(s: Studio, x: number, y: number) {
  const pos = (u: number, v: number, w: number): XYZ => [
    x + 0.9 * u - 0.436 * v,
    y + 0.436 * u + 0.9 * v,
    w,
  ];
  const capsule = new T.CapsuleGeometry(0.8, 1.96, 12, 36);

  for (const [radius, alpha] of [
    [0.81, 0.24],
    [0.72, 0.23],
  ] as const) {
    const shell = s.shape(capsule, [x, y, 0], teal, alpha);
    shell.scale.set(radius / 0.8, 1, radius / 0.8);
    shell.rotation.z = -1.12;
  }
  const points = Array.from({ length: 90 }, (_, i) =>
    pos(
      -1.12 + (i * 2.24) / 89,
      0.27 * Math.sin(i * 0.42) + 0.12 * Math.cos(i * 0.94),
      0.26 * Math.cos(i * 0.42),
    ),
  );
  s.tube(points, 0.054, gold);
  for (let i = 0; i < 44; i++) {
    const v = radial(i, 44);
    s.ball(pos(v.x * 0.55 + ((i % 7) - 3) * 0.27, v.y * 0.54, v.z * 0.54), 0.062, '#baffec');
  }
  for (const side of [-1, 1]) {
    s.tube(
      Array.from({ length: 17 }, (_, i) =>
        pos(
          -1.55 - i * 0.012 + Math.sin(i * 0.45) * 0.16,
          side * (0.25 + 0.06 * i),
          0.24 * Math.cos(i * 0.49),
        ),
      ),
      0.029,
      teal,
    );
  }
}
function nylonFragment(s: Studio, x: number, y: number) {
  // Short nylon-6 fragment. Hydrogens omitted.
  let prev: XYZ | undefined;
  for (let i = 0; i < 14; i++) {
    const p: XYZ = [
      x + (i - 6.5) * 0.255,
      y + 0.16 * (-1) ** i + 0.52 * Math.sin(i * 0.46),
      0.24 * Math.cos(i * 0.42),
    ];
    if (prev) s.rod(prev, p, 0.063, '#def0ff');
    s.ball(p, 0.147, i % 7 === 0 ? sky : '#b2bdde');
    if (i % 7 === 6) {
      const o: XYZ = [p[0], p[1] + 0.42 * (-1) ** i, p[2]];
      s.rod(p, o, 0.077, '#ffd1c1');
      s.ball(o, 0.145, '#ff5466');
    }
    prev = p;
  }
}
export function environment(
  s: Studio,
  index: number,
  x: number,
  present: boolean,
  paired = x !== 0,
) {
  const draw = [
    lactase,
    (studio: Studio, a: number, b: number) => {
      blood(studio, a, b, 1.64).rotation.z = -0.35;
    },
    lymphocyte,
    bacterium,
  ][index];
  const cue = [lactose, mosquito, hivParticle, nylonFragment][index];
  const place = (fn: typeof draw, side: number) => {
    const cx = paired ? x : side * 2.15,
      cy = paired ? side * 1.13 : 0;
    const group = s.specimen(cx, () => fn(s, cx, cy), cy);
    group.scale.setScalar(paired ? 0.61 : index === 3 ? 1.04 : 1.13);
  };
  place(draw, -1);
  if (present) place(cue, 1);
}

// These are magnified classroom clues. Each object turns in place so the
// smaller cue never disappears behind the cell when the viewer rotates.
function exposedCell(s: Studio, x: number) {
  s.ball([x, 0, 0], 2.14, '#60ceff', 1.99, 1.95, 0.31);
  s.ball([x - 0.16, 0.12, 0], 1.02, '#a385ff', 0.98, 1, 0.52);
  s.ball([x - 0.42, 0.36, 0.27], 0.33, '#7945c5');
  // Uncondensed chromatin inside the nuclear envelope.
  for (const side of [-1, 1]) {
    const points: XYZ[] = [];
    for (let i = 0; i <= 30; i++) {
      const a = (i * tau) / 30;
      points.push([
        x - 0.16 + 0.64 * Math.cos(a + side * 0.28),
        0.12 + 0.54 * Math.sin(a) + 0.18 * Math.sin(4 * a + side),
        side * 0.34 + 0.19 * Math.cos(3 * a),
      ]);
    }
    s.tube(points, 0.043, side === 1 ? '#ffc1de' : '#c5bdff');
  }
  // Folded inner membranes distinguish the mitochondria from vesicles.
  for (const a of [-2.52, -0.88, 0.94, 2.27]) {
    const cx = x + 1.54 * Math.cos(a),
      cy = 1.43 * Math.sin(a);
    const point = (u: number, v: number, z: number): XYZ => [
      cx - u * Math.sin(a) + v * Math.cos(a),
      cy + u * Math.cos(a) + v * Math.sin(a),
      z,
    ];
    s.ball(point(0, 0, 0), 0.49, '#ff914c', 0.235, 0.25).rotation.z = a + Math.PI / 2;
    s.tube(
      Array.from({ length: 9 }, (_, i) =>
        point((i - 4) * 0.085, i % 2 ? 0.105 : -0.105, 0.215 - 0.005 * (i - 4) ** 2),
      ),
      0.032,
      '#ffec97',
    );
  }
  for (let i = 0; i < 3; i++) {
    const r = 1.18 + i * 0.17;
    s.tube(
      Array.from({ length: 10 }, (_, j) => {
        const a = (j - 4.5) * 0.095;
        return [x + r * Math.cos(a), r * Math.sin(a), 0.43 + i * 0.06] as XYZ;
      }),
      0.065,
      teal,
    );
  }
  for (let i = 0; i < 17; i++) {
    const d = radial(i, 17);
    s.ball(
      [x + d.x * 1.74, d.y * 1.65, d.z * 1.63],
      0.045 + (i % 3) * 0.022,
      i % 2 ? sky : '#ffc4de',
    );
  }
}

function virus(s: Studio, x: number, y: number, r: number) {
  s.ball([x, y, 0], r, '#da3968');
  // Rounded protein heads on short stalks around a textured envelope.
  for (let i = 0; i < 36; i++) {
    const d = radial(i, 36);
    const at = (k: number): XYZ => [x + d.x * r * k, y + d.y * r * k, d.z * r * k];
    s.rod(at(0.97), at(1.2), r * 0.044, '#ff99ab');
    const head = s.ball(at(1.22), r * 0.115, '#ffc978', r * 0.093, r * 0.115);
    head.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d);
  }
  for (let i = 0; i < 55; i++) {
    const d = radial(i, 55);
    s.ball([x + d.x * r, y + d.y * r, d.z * r], r * 0.063, '#fa6687');
  }
}

function sunlight(s: Studio) {
  const x = -3.26,
    y = 0.86;
  s.ball([x, y, 0], 0.76, '#ffae27');
  s.ball([x, y, 0], 0.87, gold, 0.87, 0.87, 0.18);
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12;
    const at = (r: number): XYZ => [x + r * Math.cos(a), y + r * Math.sin(a), 0];
    s.rod(at(0.98), at(1.26), 0.055, gold);
  }
  for (let i = -1; i <= 1; i++) {
    const start = -2.17 + i * 0.32;
    const end = -0.42 + 0.16 * Math.abs(i);
    const y0 = -0.03 + i * 0.48;
    s.tube(
      Array.from({ length: 41 }, (_, j) => {
        const t = j / 40;
        return [
          start + (end - start) * t,
          y0 - 0.45 * t + 0.103 * Math.sin(4 * Math.PI * t),
          0,
        ] as XYZ;
      }),
      0.052,
      '#ffe385',
    );
    const tip = s.shape(new T.ConeGeometry(0.135, 0.31, 16), [end + 0.11, y0 - 0.45, 0], '#ffe385');
    tip.rotation.z = -Math.PI / 2;
  }
}

function flask(s: Studio) {
  const x = -2.81;
  const lathe = (points: number[][], color: string, opacity = 1) =>
    s.shape(
      new T.LatheGeometry(
        points.map(([r, y]) => new T.Vector2(r, y)),
        48,
      ),
      [x, 0, 0],
      color,
      opacity,
    );
  lathe(
    [
      [0, -1.62],
      [1.12, -1.62],
      [1.23, -1.56],
      [1.26, -1.42],
      [1.2, -1.27],
      [0.42, 0.32],
      [0.39, 0.46],
      [0.39, 1.54],
      [0.33, 1.54],
      [0.33, 0.48],
    ],
    '#9adfff',
    0.33,
  );
  lathe(
    [
      [0, -1.54],
      [1.1, -1.54],
      [1.16, -1.43],
      [1.12, -1.27],
      [0.62, -0.26],
      [0, -0.26],
    ],
    '#8ade55',
  );
  for (const [y, r] of [
    [1.55, 0.44],
    [-1.55, 1.15],
  ])
    s.hoop([x, y, 0], r, '#cbeaff').rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i++) {
    const y = -1.29 + i * 0.26,
      z = 0.51 - y * 0.49;
    s.rod([x - 0.13, y, z], [x + 0.13, y, z], 0.03, '#effaff');
  }
  for (const [cx, cy, r] of [
    [-1.63, 0.92, 0.17],
    [-1.18, 0.18, 0.22],
    [-0.76, -0.61, 0.15],
  ]) {
    s.ball([cx, cy, 0], r, '#b1f569', r * 1.16, r);
    s.shape(new T.ConeGeometry(r * 0.91, r * 1.7, 24), [cx, cy + r * 1.32, 0], '#b1f569');
  }
}

export function cause(s: Studio, kind: MutagenCause) {
  if (kind === 'copying') {
    const strand = s.specimen(0, () => helix(s, false, true));
    strand.rotation.set(0.17, 0.24, -0.14);
    s.framePortrait(
      strand,
      [
        [-4.24, 1.6, 0],
        [-4.24, -1.6, 0],
        [4.24, 1.6, 0],
        [4.24, -1.6, 0],
      ],
      1,
    );
    return;
  }
  s.specimen(2.08, () => exposedCell(s, 2.08));
  if (kind === 'radiation') s.specimen(-2.37, () => sunlight(s));
  if (kind === 'chemical') s.specimen(-2.37, () => flask(s));
  if (kind === 'infectious') {
    s.specimen(-2.81, () => virus(s, -2.81, 0, 1.14));
    s.specimen(-0.91, () => virus(s, -0.91, 1.15, 0.44), 1.15);
    s.specimen(-0.93, () => virus(s, -0.93, -0.88, 0.34), -0.88);
  }
}
