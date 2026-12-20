import * as T from 'three';
import type { Studio, XYZ } from './labGeometry';

// Cross sections from rump to nose. Keep the profile and markings identical
// between specimens so the MC1R comparison isolates the coat shade.
const sections = [
  // x, crown, underside, half breadth
  [-1.32, -0.14, -0.14, 0],
  [-1.26, 0.19, -0.42, 0.3],
  [-1.08, 0.51, -0.57, 0.49],
  [-0.71, 0.72, -0.61, 0.602],
  [-0.32, 0.713, -0.604, 0.59],
  [0.09, 0.6, -0.58, 0.514],
  [0.42, 0.5, -0.5, 0.45],
  [0.66, 0.48, -0.356, 0.385],
  [0.92, 0.5, -0.276, 0.397],
  [1.16, 0.407, -0.26, 0.348],
  [1.37, 0.236, -0.267, 0.27],
  [1.57, 0.085, -0.24, 0.185],
  [1.706, -0.008, -0.19, 0.107],
  [1.749, -0.08, -0.08, 0],
];
const outline = new T.CatmullRomCurve3(
  sections.map(([x, top, bottom]) => new T.Vector3(x, top, bottom)),
  false,
  'catmullrom',
);
const breadth = new T.CatmullRomCurve3(
  sections.map(([x, , , w]) => new T.Vector3(x, w, 0)),
  false,
  'catmullrom',
);
function coat(s: Studio, sandy: boolean, motions: Array<(t: number) => void>) {
  const back = new T.Color(sandy ? '#d49851' : '#67402c');
  const flank = new T.Color(sandy ? '#ecbc77' : '#a06440');
  const belly = new T.Color(sandy ? '#fff1cf' : '#e2c5a3');
  const geometry = new T.BufferGeometry();
  const points: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const rings = 128,
    sides = 80;
  let seed = 19;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const paint = new T.Color();
  const smooth = T.MathUtils.smoothstep;
  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    const { x, y: top, z: bottom } = outline.getPoint(t);
    const width = breadth.getPoint(t).y;
    for (let j = 0; j < sides; j++) {
      const theta = (2 * Math.PI * j) / sides;
      const h = Math.cos(theta);
      const y = (top + bottom + h * (top - bottom)) / 2;
      const cheek = Math.exp(-(((x - 1.54) / 0.133) ** 2 + ((y + 0.091) / 0.099) ** 2));
      const z = (width + 0.036 * cheek) * Math.sin(theta);
      const grain = random() - 0.5;
      const pale = smooth(
        -h + grain * 0.12 + 0.34 * smooth(x, 1.05, 1.6) + 0.31 * cheek,
        0.29,
        0.78,
      );
      paint
        .copy(back)
        .lerp(flank, smooth(1 - h, 0, 1.35))
        .lerp(belly, pale)
        .multiplyScalar(1 + grain * 0.153);
      points.push(x, y, z);
      colors.push(paint.r, paint.g, paint.b);
      if (i === rings) continue;
      const a = i * sides + j,
        b = i * sides + ((j + 1) % sides);
      indices.push(a, b, a + sides, b, b + sides, a + sides);
    }
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const body = s.shape(geometry, [0, 0, 0], 'white');

  // Short, backward sloping guard hairs follow the surface normals.
  const tufts: number[] = [],
    tips: number[] = [],
    normals: number[] = [];
  const normal = new T.Vector3();
  const root = new T.Vector3();
  const across = new T.Vector3();
  for (let k = 0; k < rings * sides; k++) {
    root.fromBufferAttribute(geometry.attributes.position, k);
    if (root.x > 1.44 || root.x < -1.29) continue;
    if (root.x > 0.6 && root.x < 1.08 && root.y > 0.195) continue;
    normal.fromBufferAttribute(geometry.attributes.normal, k);
    root.x += (random() - 0.5) * 0.018;
    across.set(0, normal.z, -normal.y).multiplyScalar(0.005 + random() * 0.004);
    const length = (0.042 + random() * 0.043) * (root.x > 0.75 ? 0.52 : 1);
    const end = root.clone().addScaledVector(normal, 0.013 + normal.x * length);
    end.x -= length;
    end.y -= length * 0.16;
    tufts.push(
      root.x,
      root.y - across.y,
      root.z - across.z,
      root.x,
      root.y + across.y,
      root.z + across.z,
      end.x,
      end.y,
      end.z,
    );
    const shade = 0.68 + random() * 0.68;
    for (const light of [1, 1, shade]) {
      normals.push(normal.x, normal.y, normal.z);
      tips.push(colors[k * 3] * light, colors[k * 3 + 1] * light, colors[k * 3 + 2] * light);
    }
  }
  const hair = new T.BufferGeometry();
  hair.setAttribute('position', new T.Float32BufferAttribute(tufts, 3));
  hair.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  hair.setAttribute('color', new T.Float32BufferAttribute(tips, 3));
  const fur = s.shape(hair, [0, 0, 0], 'white');
  if (sandy) {
    // Tint only the edited coat. Studio materials are shared with the reference rat.
    const tint = (body.material as T.MeshStandardMaterial).clone();
    body.material = fur.material = tint;
    geometry.addEventListener('dispose', () => tint.dispose());
    const dark = new T.Color(0.21, 0.16, 0.25),
      light = new T.Color(1, 1, 1);
    motions.push((t) => tint.color.lerpColors(dark, light, T.MathUtils.smoothstep(t, 0, 0.54)));
  }
}

// A single tapered tube for each whisker or tail, without round joints.
function taper(s: Studio, path: XYZ[], base: number, tip: number, color: string, tail = false) {
  const curve = new T.CatmullRomCurve3(path.map((p) => new T.Vector3(...p)));
  const length = tail ? 112 : 12,
    sides = tail ? 14 : 5;
  const tube = new T.TubeGeometry(curve, length, 1, sides);
  const { position, normal } = tube.attributes;
  const colors: number[] = [];
  for (let i = 0; i <= length; i++) {
    const u = i / length,
      center = curve.getPointAt(u);
    const radius = T.MathUtils.lerp(base, tip, u);
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j;
      position.setXYZ(
        k,
        center.x + radius * normal.getX(k),
        center.y + radius * normal.getY(k),
        center.z + radius * normal.getZ(k),
      );
      if (tail) {
        const shade = (i % 2 ? 0.84 : 1) * (0.7 + 0.3 * u);
        colors.push(shade, shade, shade);
      }
    }
  }
  if (tail) tube.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  s.shape(tube, [0, 0, 0], color);
}

// The closed rim turns inward to form the bowl of the ear.
function ear(s: Studio, side: number, sandy: boolean) {
  const skin = sandy ? '#cd8d63' : '#945e49';
  const profile: [number, number, string][] = [
    [0, -0.07, skin],
    [0.12, -0.05, skin],
    [0.18, -0.01, skin],
    [0.194, 0.024, skin],
    [0.18, 0.052, '#eeb294'],
    [0.158, 0.046, '#f3ae9a'],
    [0.125, 0.008, '#d88777'],
    [0.07, -0.015, '#bd7162'],
    [0, -0.018, '#965049'],
  ];
  const geometry = new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    32,
  );
  const colors: number[] = [];
  for (let i = 0; i <= 32; i++)
    for (const [, , c] of profile) colors.push(...new T.Color(c).toArray());
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const pinna = s.shape(geometry, [0.811, 0.454, side * 0.352], 'white');
  pinna.scale.set(0.96, 1, 1.17);
  pinna.rotation.set(side * 1.22, side * 0.66, -0.15, 'YXZ');
}
function paws(s: Studio, side: number, sandy: boolean) {
  const stride = side * 0.067;
  for (const hind of [false, true]) {
    const x = hind ? -0.574 - stride : 0.641 + stride;
    const z = side * (hind ? 0.45 : 0.326);
    // Bend the haunch back to the heel and narrow the forearm at the wrist.
    const leg = new T.SphereGeometry(1, 24, 22);
    const colors: number[] = [];
    const pos = leg.attributes.position;
    const coat = new T.Color(sandy ? '#e2ad68' : '#925837');
    const skin = new T.Color('#efb29a');
    for (let i = 0; i < pos.count; i++) {
      const v = (1 - pos.getY(i)) / 2;
      const bend = Math.sin(v * Math.PI);
      const dx = hind ? -0.164 + 0.138 * bend : -0.205 + 0.162 * v * v;
      const width = 1 - 0.66 * T.MathUtils.smoothstep(v, 0.52, 1);
      const y = T.MathUtils.lerp(hind ? 0.24 : -0.048, -0.751, v);
      pos.setXYZ(
        i,
        x + dx + pos.getX(i) * width * (hind ? 0.33 : 0.161),
        y,
        z + pos.getZ(i) * width * (hind ? 0.219 : 0.139) - side * 0.115 * (1 - v) ** 2,
      );
      const tint = coat.clone().lerp(skin, T.MathUtils.smoothstep(y * -1, 0.495, 0.71));
      colors.push(tint.r, tint.g, tint.b);
    }
    leg.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    leg.computeVertexNormals();
    s.shape(leg, [0, 0, 0], 'white');
    s.ball([x, -0.725, z], hind ? 0.243 : 0.143, '#e8a48f', 0.067, 0.102).rotation.z = -0.115;
    const n = hind ? 5 : 4;
    for (let i = 0; i < n; i++) {
      const spread = i - (n - 1) / 2;
      const toe = s.ball(
        [x + (hind ? 0.201 : 0.122) - spread * spread * 0.009, -0.761, z + spread * 0.049],
        0.103,
        '#f5b6a4',
        0.033,
        0.029,
      );
      toe.rotation.y = -spread * 0.144;
    }
  }
}
export function rat(s: Studio, x: number, sandy: boolean, motions: Array<(t: number) => void>) {
  const first = s.root.children.length;
  coat(s, sandy, motions);
  taper(
    s,
    [
      [-1.17, -0.264, 0],
      [-1.564, -0.596, -0.245],
      [-1.954, -0.721, -0.122],
      [-1.925, -0.731, 0.396],
      [-1.561, -0.745, 0.883],
      [-0.958, -0.762, 1.114],
      [-0.52, -0.776, 1.277],
      [-0.378, -0.789, 1.588],
    ],
    0.087,
    0.009,
    '#f3ac9a',
    true,
  );
  s.ball([1.747, -0.078, 0], 0.058, '#e88882', 0.052, 0.089);
  for (const side of [-1, 1]) {
    ear(s, side, sandy);
    paws(s, side, sandy);
    s.ball([1.191, 0.158, side * 0.3], 0.104, sandy ? '#b57a48' : '#65422d', 0.099, 0.079);
    s.ball([1.207, 0.166, side * 0.32], 0.09, '#160f17', 0.088, 0.08);
    s.ball([1.219, 0.201, side * 0.392], 0.018, 'white');
    s.ball([1.787, -0.07, side * 0.046], 0.014, '#863f44', 0.011, 0.018);
    taper(
      s,
      [
        [1.731, -0.133, 0],
        [1.693, -0.169, side * 0.063],
        [1.612, -0.189, side * 0.112],
        [1.528, -0.189, side * 0.171],
      ],
      0.009,
      0.004,
      '#7c4a40',
    );
    for (let i = 0; i < 6; i++) {
      const dir = i / 5;
      const origin: XYZ = [1.489 + dir * 0.141, -0.114 + dir * 0.051, side * (0.175 - dir * 0.06)];
      const y = dir * 0.388 - 0.237;
      taper(
        s,
        [
          origin,
          [1.523 + dir * 0.121, y * 0.4 - 0.028, side * 0.31],
          [1.49 + dir * 0.177, y * 0.83 + 0.02, side * 0.577],
          [1.298 + dir * 0.398, y, side * (0.81 - dir * 0.132)],
        ],
        0.007,
        0.003,
        '#fff2df',
      );
    }
  }
  const group = new T.Group();
  group.add(...s.root.children.slice(first));
  group.position.set(x, 0.045, 0);
  group.rotation.set(0.146, -0.55, 0);
  if (x === 0) {
    // Extremities of the tail and whiskers in local space.
    s.framePortrait(
      group,
      [
        [-2, -0.82, -0.33],
        [-2.04, -0.82, 0.55],
        [-1.53, -0.82, 1.09],
        [-0.35, -0.82, 1.61],
        [1.86, -0.34, 0],
        [1.78, 0.2, 0.74],
        [1.78, 0.2, -0.74],
        [1.3, -0.38, 0.86],
        [1.3, -0.38, -0.86],
      ],
      1.78,
    );
  }
  s.root.add(group);
}
