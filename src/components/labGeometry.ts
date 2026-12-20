import * as T from 'three';

export type XYZ = [number, number, number];
const up = new T.Vector3(0, 1, 0);
export const teal = '#48e9cd',
  sky = '#5ecbff',
  pink = '#ff7fb5',
  violet = '#af90ff',
  gold = '#ffcd58';

// Reuse the unit meshes across all poses of one viewer.
export class Studio {
  root = new T.Group();
  private sphere = new T.SphereGeometry(1, 32, 20);
  private cylinder = new T.CylinderGeometry(1, 1, 1, 24);
  private ring = new T.TorusGeometry(1, 0.085, 12, 56);
  private materials = new Map<string, T.MeshStandardMaterial>();
  private tags = new Map<string, T.SpriteMaterial>();
  private custom = new Set<T.BufferGeometry>();
  private objects: T.Mesh[] = [];
  private count = 0;
  private pivots: { group: T.Group; anchor: T.Vector3 }[] = [];
  // A long specimen can fill the width at rest but needs more room when tilted.
  private portrait?: { group: T.Group; limits: T.Vector3[]; scale: number };
  framePortrait(group: T.Group, limits: XYZ[], scale: number) {
    group.scale.setScalar(scale);
    this.portrait = {
      group,
      limits: limits.map((p) => new T.Vector3(...p).applyQuaternion(group.quaternion)),
      scale,
    };
  }
  // Comparison panels stay in place while each specimen turns around its own center.
  specimen(x: number, draw: () => void, y = 0) {
    const start = this.root.children.length;
    draw();
    const group = new T.Group();
    const anchor = new T.Vector3(x, y, 0);
    group.position.copy(anchor);
    for (const child of this.root.children.slice(start)) {
      group.add(child);
      child.position.sub(anchor);
    }
    this.root.add(group);
    this.pivots.push({ group, anchor });
    return group;
  }
  private annotations: { sprite: T.Sprite; width: number; height: number }[] = [];
  face(camera: T.Camera) {
    if (this.portrait) {
      const { group, limits, scale } = this.portrait;
      const vertical = up.clone().applyQuaternion(camera.quaternion);
      const extent = Math.max(...limits.map((p) => Math.abs(vertical.dot(p))));
      group.scale.setScalar(Math.min(scale, 2.47 / extent));
    }
    for (const { group, anchor } of this.pivots)
      group.position.copy(anchor).applyQuaternion(camera.quaternion);
    if (!this.annotations.length) return;
    // Fit a whole sequence together. Skipping just one letter could turn
    // normal foreshortening into an apparent deletion.
    const inverse = camera.quaternion.clone().invert();
    const center = new T.Vector3();
    const boxes: { x: number; y: number; w: number; h: number }[] = [];
    let fit = 1;
    for (const { sprite, width, height } of this.annotations) {
      const { x, y } = sprite.getWorldPosition(center).applyQuaternion(inverse);
      const w = width * 0.41,
        h = height * 0.42;
      for (const prev of boxes) {
        const dx = Math.abs(x - prev.x) / (w + prev.w);
        const dy = Math.abs(y - prev.y) / (h + prev.h);
        fit = Math.min(fit, Math.max(dx, dy));
      }
      boxes.push({ x, y, w, h });
    }
    for (const { sprite, width, height } of this.annotations) {
      sprite.visible = fit >= 0.7;
      sprite.scale.set(width * fit, height * fit, 1);
    }
  }

  clear() {
    for (const { group } of this.pivots) group.clear();
    this.pivots = [];
    this.annotations = [];
    this.portrait = undefined;
    this.root.clear();
    this.count = 0;
    this.custom.forEach((g) => g.dispose());
    this.custom.clear();
  }
  dispose() {
    this.clear();
    for (const g of [this.sphere, this.cylinder, this.ring]) g.dispose();
    this.materials.forEach((m) => m.dispose());
    this.tags.forEach((m) => {
      m.map?.dispose();
      m.dispose();
    });
  }
  mesh(g: T.BufferGeometry, color: string, p: XYZ, opacity = 1, finish?: number) {
    const vertexColors = g.hasAttribute('color');
    const roughness = finish ?? (vertexColors ? 0.88 : 0.36);
    const key = [color, opacity, vertexColors, roughness].join('|');
    let m = this.materials.get(key);
    if (!m) {
      m = new T.MeshStandardMaterial({
        color,
        vertexColors,
        roughness,
        metalness: vertexColors ? 0 : 0.045,
        transparent: opacity < 1,
        opacity,
        depthWrite: opacity === 1,
      });
      this.materials.set(key, m);
    }
    const obj = this.objects[this.count] ?? new T.Mesh(g, m);
    this.objects[this.count++] = obj;
    obj.geometry = g;
    obj.material = m;
    obj.position.set(...p);
    obj.scale.setScalar(1);
    obj.rotation.set(0, 0, 0, 'XYZ');
    this.root.add(obj);
    return obj;
  }
  ball(p: XYZ, r: number, c: string, ry = r, rz = r, opacity = 1) {
    const b = this.mesh(this.sphere, c, p, opacity);
    b.scale.set(r, ry, rz);
    return b;
  }
  hoop(p: XYZ, r: number, c: string) {
    const ring = this.mesh(this.ring, c, p);
    ring.scale.setScalar(r);
    return ring;
  }
  rod(a: XYZ, b: XYZ, r: number, c: string) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a));
    const obj = this.mesh(this.cylinder, c, [
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
    ]);
    obj.scale.set(r, v.length(), r);
    obj.quaternion.setFromUnitVectors(up, v.normalize());
    return obj;
  }
  shape(g: T.BufferGeometry, p: XYZ, color: string, opacity = 1, roughness?: number) {
    this.custom.add(g);
    return this.mesh(g, color, p, opacity, roughness);
  }
  tube(points: XYZ[], r: number, c: string) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    this.shape(
      new T.TubeGeometry(path, Math.max(32, points.length * 4), r, 12, false),
      [0, 0, 0],
      c,
    );
    this.ball(points[0], r, c);
    this.ball(points.at(-1)!, r, c);
  }
  label(text: string, p: XYZ, h = 0.45, color = '#ffffff') {
    const key = text + color;
    let m = this.tags.get(key);
    if (!m) {
      const canvas = document.createElement('canvas');
      canvas.height = 96;
      canvas.width = Math.max(96, text.length * 62);
      const ctx = canvas.getContext('2d')!;
      ctx.font = 'bold 72px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 11;
      ctx.strokeStyle = '#101937';
      ctx.strokeText(text, canvas.width / 2, 51);
      ctx.fillStyle = color;
      ctx.fillText(text, canvas.width / 2, 51);
      const map = new T.CanvasTexture(canvas);
      map.colorSpace = T.SRGBColorSpace;
      m = new T.SpriteMaterial({ map, depthTest: false, depthWrite: false });
      this.tags.set(key, m);
    }
    const sprite = new T.Sprite(m);
    sprite.position.set(...p);
    sprite.scale.set((h * (m.map!.image as HTMLCanvasElement).width) / 96, h, 1);
    sprite.renderOrder = 3;
    this.annotations.push({ sprite, width: sprite.scale.x, height: sprite.scale.y });
    this.root.add(sprite);
  }
}
