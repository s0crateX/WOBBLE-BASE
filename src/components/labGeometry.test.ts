import { proteinView, airway } from './proteinViews';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  Box3,
  CapsuleGeometry,
  Color,
  CylinderGeometry,
  Mesh,
  OrthographicCamera,
  Vector3,
} from 'three';
import { Studio } from './labGeometry';
import { replication } from './ReplicationModel';
import { mutationDNA, mutationRows, type MutationModel } from './MutationDNA';
import { DNA_BASE_INFO, type DnaBase } from '../lib/genetics';
import { editCopy, original, cases } from '../lib/mutationLesson';
import { chromosome, expression, pathwayClue, helix } from './molecules3D';
import { outcome, trait, environment, cause } from './specimens3D';
import { CHROMO_CARDS, GENE_SCENARIOS, MUTAGEN_SCENARIOS } from '../lib/curriculum';
import { referenceDNA, examples, traceSequence } from '../lib/wobble';
import { sites } from './ReplicationDiagram';

// Exercise the real meshes without requiring a browser canvas for text textures.
class ModelProbe extends Studio {
  labels: string[] = [];
  override label(value: string) {
    this.labels.push(value);
  }
  override clear() {
    this.labels = [];
    super.clear();
  }
  checkBounds() {
    const box = new Box3().setFromObject(this.root, true);
    assert.ok(!box.isEmpty());
    for (const v of [box.min, box.max]) {
      assert.ok(v.toArray().every(Number.isFinite));
      assert.ok(Math.abs(v.x) < 5 && Math.abs(v.y) < 2.62, v.toArray().join(','));
    }
    assert.ok(box.max.z - box.min.z > 0.15);
  }
}
test('fork, primers and every replication stage fit the inspection view', () => {
  const s = new ModelProbe();
  for (let i = 0; i < 16; i++) {
    replication(s, i / 4, 0);
    s.checkBounds();
    s.clear();
  }
  for (let i = 0; i < 12; i++) {
    replication(s, 4, i);
    assert.ok(s.labels.includes('Pair ' + sites[i].template + ' with…'));
    s.checkBounds();
    s.clear();
  }
  replication(s, 5, 12);
  assert.ok(s.labels.includes('5′  T  A  C  G  G  T  3′'));
  assert.ok(s.labels.includes('3′  A  T  G  C  C  A  5′'));
  s.checkBounds();
  s.dispose();
});
test('translation displays only the actual chain, including stop and missing start', () => {
  const s = new ModelProbe();
  for (const dna of [referenceDNA, ...examples.map((e) => e.dna), 'CACGGACTT']) {
    expression(s, dna, 6, 1);
    const trace = traceSequence(dna);
    assert.deepEqual(s.labels.slice(0, 9), trace.codons.join('').split(''));
    assert.deepEqual(s.labels.slice(10), trace.lostStart ? ['No start codon'] : trace.chain);
    s.checkBounds();
    s.clear();
  }
  s.dispose();
});
test('the chromosome bands match the actual lesson data', () => {
  const s = new ModelProbe();
  for (const card of CHROMO_CARDS) {
    chromosome(s, card.mutated, -1.13, card.type === 'inversion');
    assert.deepEqual(
      s.labels.map((v) => v[0]),
      card.mutated,
    );
    s.checkBounds();
    s.clear();
  }
  s.dispose();
});
test('each Session 5 duplex shows its strand, complement and hydrogen bonds in order', () => {
  const s = new ModelProbe();
  const samples = [
    ...cases.map(([before, after]) => [before, after]),
    ...Array.from({ length: original.length + 1 }, (_, i) => [original, original.slice(0, i)]),
    ...[0, 3, 6].map((i) => [original, editCopy('Insertion', i, 'G').sequence]),
  ];
  for (const [before, after] of samples) {
    const { rows } = mutationDNA(s, { kind: 'mutation', before, after, active: -1 });
    s.checkBounds();
    const sizes = rows.map((row, index) => {
      const sequence = index ? after : before;
      const bases = row.children.filter(
        (o) => o instanceof Mesh && o.geometry instanceof CapsuleGeometry,
      ) as Mesh[];
      const bonds = row.children.filter(
        (o) =>
          o instanceof Mesh &&
          o.geometry instanceof CylinderGeometry &&
          o.geometry.parameters.radialSegments !== 5,
      );
      const letters = Array.from(sequence) as DnaBase[];
      assert.equal(bases.length, 2 * letters.length);
      assert.equal(
        bonds.length,
        letters.reduce((sum, b) => sum + DNA_BASE_INFO[b].hBonds, 0),
      );
      letters.forEach((v, i) => {
        for (const [base, object] of [
          [v, bases[i]],
          [DNA_BASE_INFO[v].pair, bases[i + letters.length]],
        ] as const) {
          assert.ok(!Array.isArray(object.material) && 'color' in object.material);
          assert.deepEqual(object.material.color, new Color(DNA_BASE_INFO[base].color));
          assert.equal(object.position.x, bases[i].position.x);
          assert.ok(object.geometry instanceof CapsuleGeometry);
          assert.equal(
            object.geometry.parameters.height > 0.5,
            DNA_BASE_INFO[base].ringType === 'purine',
          );
        }
      });
      return new Box3().setFromObject(row, true).getSize(new Vector3()).x;
    });
    assert.equal(Math.sign(sizes[1] - sizes[0]), Math.sign(after.length - before.length));
    s.clear();
  }
  s.dispose();
});
test('Session 5 marks only existing pairs, including edits between identical letters', () => {
  const selection = (after: string, active: number, building = false) => {
    const model: MutationModel = { kind: 'mutation', before: original, after, active, building };
    return mutationRows(model).map((r) => r.focus);
  };
  assert.deepEqual(selection('ATGGGA', 2), [2, 2]);
  assert.deepEqual(selection('ATCGGGA', 4), [-1, 4]);
  assert.deepEqual(selection('ATCGA', 3), [3, -1]);
  assert.deepEqual(selection('AT', 2, true), [2, -1]);
});
test('pathway clues show one product at a time and use the lesson sequence', () => {
  const s = new ModelProbe();
  const trace = traceSequence(referenceDNA);
  pathwayClue(s, 3);
  assert.equal(s.labels.join(''), trace.codons.join(''));
  s.checkBounds();
  s.clear();
  pathwayClue(s, 4);
  assert.deepEqual(s.labels, trace.chain);
  s.checkBounds();
  s.clear();
  helix(s, true);
  s.checkBounds();
  s.dispose();
});
test('ribosome is visible only during active translation', () => {
  const s = new ModelProbe();
  for (let round = 0; round <= 6; round++) {
    expression(s, referenceDNA, round);
    assert.equal(s.labels.includes('Ribosome'), round >= 3 && round < 6);
    s.checkBounds();
    s.clear();
  }
  s.dispose();
});
test('Session 8 cell and channel models fit both comparison slots', () => {
  const s = new ModelProbe();
  for (const id of ['HBB', 'CFTR', 'TP53'] as const) {
    for (const changed of [false, true]) {
      const offset = id === 'CFTR' ? 2.34 : 2.2;
      const x = changed ? offset : -offset;
      const group = s.specimen(x, () => outcome(s, id, x, changed, false));
      if (id === 'CFTR') group.rotation.y = 0.18;
      s.checkBounds();
      const box = new Box3().setFromObject(group, true);
      assert.ok(changed ? box.min.x > 0 : box.max.x < 0, id);
      assert.ok(box.max.y - box.min.y > 2.5, id);
      if (id === 'CFTR') assert.deepEqual(s.labels, ['Cl⁻']);
      s.clear();
    }
  }
  s.dispose();
});

test('silent edits keep the original specimen size and pose', () => {
  const s = new ModelProbe();
  for (const gene of GENE_SCENARIOS) {
    for (const x of [-2.2, 2.2]) s.specimen(x, () => outcome(s, gene.id, x, false, false));
    const [left, right] = s.root.children.map((group) => {
      const box = new Box3().setFromObject(group, true);
      return box.translate(group.position.clone().negate());
    });
    assert.ok(
      left.min.distanceTo(right.min) < 1e-6 && left.max.distanceTo(right.max) < 1e-6,
      gene.id,
    );
    s.clear();
  }
  s.dispose();
});
test('MC1R coats share a silhouette and fit the viewer at steep camera angles', () => {
  const s = new ModelProbe();
  const camera = new OrthographicCamera(-5, 5, 2.62, -2.62, 0.1, 80);
  const original = new Box3();
  for (const sandy of [false, true]) {
    outcome(s, 'MC1R', 0, sandy, false);
    const bounds = new Box3().setFromObject(s.root, true);
    if (!sandy) original.copy(bounds);
    else assert.ok(original.equals(bounds));
    for (const pitch of [0.3, 1, Math.PI / 2, 2.1, Math.PI - 0.3]) {
      for (let i = 0; i < 12; i++) {
        camera.position.setFromSphericalCoords(18, pitch, (i * Math.PI) / 6);
        camera.lookAt(0, 0, 0);
        s.face(camera);
        // Measure in the orthographic camera's axes.
        s.root.quaternion.copy(camera.quaternion).invert();
        s.checkBounds();
      }
    }
    s.root.quaternion.identity();
    s.clear();
  }
  s.dispose();
});
test('specimens have depth and the original stays left of the edit after rotation', () => {
  const s = new ModelProbe();
  const camera = new OrthographicCamera(-5, 5, 2.62, -2.62, 0.1, 80);
  camera.position.set(0, 0, -18);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  for (const gene of GENE_SCENARIOS) {
    for (const x of [-2.2, 2.2]) s.specimen(x, () => outcome(s, gene.id, x, x > 0, false));
    s.face(camera);
    s.checkBounds();
    const projected = s.root.children.map(
      (group) => group.getWorldPosition(new Vector3()).project(camera).x,
    );
    assert.ok(projected[0] < 0 && projected[1] > 0);
    s.clear();
  }
  for (let i = 0; i < 4; i++) {
    if (i < 3) {
      trait(s, i, 2.2, true);
      s.checkBounds();
      s.clear();
    }
    environment(s, i, 0, true);
    s.checkBounds();
    const [traitModel, exposure] = s.root.children;
    assert.ok(
      new Box3().setFromObject(traitModel, true).max.x <
        new Box3().setFromObject(exposure, true).min.x,
    );
    s.clear();
    environment(s, i, -2.2, true);
    environment(s, i, 2.2, false);
    s.checkBounds();
    const [left, cue, right] = s.root.children;
    assert.equal(s.root.children.length, 3);
    assert.equal(left.children.length, right.children.length);
    assert.ok(left.position.x < 0 && cue.position.x < 0 && right.position.x > 0);
    assert.equal(left.position.y, right.position.y);
    assert.ok(cue.position.y > left.position.y);
    s.clear();
  }
  for (const scenario of MUTAGEN_SCENARIOS) {
    cause(s, scenario.cause);
    if (scenario.cause === 'copying') assert.deepEqual(s.labels, ['C', 'C']);
    s.checkBounds();
    s.clear();
  }
  s.dispose();
});

test('Session 8 protein and airway animations stay inside their comparison panels', () => {
  const studio = new ModelProbe();
  for (const id of ['HBB', 'TP53', 'MC1R', 'CFTR', 'airway', 'low'] as const) {
    for (const x of [-2.32, 2.32]) {
      const moves: Array<(t: number) => void> = [];
      const group = studio.specimen(x, () => {
        if (id === 'airway') airway(studio, x, x > 0, moves);
        else proteinView(studio, id === 'low' ? 'HBB' : id, x, x > 0, id === 'low', moves);
      });
      assert.ok(moves.length > 0);
      const count = group.children.length;
      for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        moves.forEach((move) => move(t));
        studio.checkBounds();
        assert.equal(group.children.length, count);
        const box = new Box3().setFromObject(group, true);
        assert.ok(x < 0 ? box.max.x < 0 : box.min.x > 0, id);
      }
      studio.clear();
    }
  }
  studio.dispose();
});

test('early stops leave no functional receptor, channel or checkpoint protein', () => {
  const s = new ModelProbe();
  for (const [id, label] of [
    ['TP53', 'No p53'],
    ['MC1R', 'No MC1R'],
    ['CFTR', 'No channel'],
  ] as const) {
    proteinView(s, id, 0, true, false, [], true);
    assert.ok(s.labels.includes(label));
    s.checkBounds();
    s.clear();
  }
  s.dispose();
});
