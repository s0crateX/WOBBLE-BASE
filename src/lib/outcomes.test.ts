import test from 'node:test';
import assert from 'node:assert/strict';
import { GENE_SCENARIOS as genes } from './curriculum';
import { modelOutcome, drill } from './outcomes';

test('The four gene models use coding DNA and keep silent swaps neutral', () => {
  for (const gene of genes) {
    const original = modelOutcome(gene, gene.normalDna.slice(3, 6));
    assert.equal(original.dna, gene.normalDna);
    assert.equal(original.codons[0], 'AUG');
    assert.equal(original.classification, 'Original');
    const silent = modelOutcome(gene, gene.presets[0][1]);
    assert.equal(silent.impact, 'Silent');
    assert.equal(silent.classification, 'Neutral');
    assert.deepEqual(silent.chain, original.chain);
    for (const [, target] of gene.presets.slice(1)) {
      const edited = modelOutcome(gene, target);
      assert.notDeepEqual(edited.chain, original.chain);
      assert.equal(edited.classification, gene.id === 'MC1R' ? 'Neutral' : 'Harmful');
    }
  }
});
test('HBB deletion shifts the frame, CFTR codon deletion preserves it and TP53 stops early', () => {
  const [hbb, cftr, tp53] = genes;
  const shifted = modelOutcome(hbb, hbb.presets[2][1]);
  assert.equal(shifted.dna.length, 11);
  assert.equal(shifted.impact, 'Frameshift');
  assert.equal(shifted.chain.length, 3);
  assert.equal(shifted.low, true);
  assert.deepEqual(modelOutcome(hbb, 'GTG').chain, ['Met', 'Val', 'Glu', 'Lys']);
  assert.deepEqual(modelOutcome(cftr, '').chain, ['Met', 'Gly', 'Lys']);
  assert.deepEqual(modelOutcome(tp53, 'TAG').chain, ['Met', 'STOP']);
});
test('The classification drill follows the five cases on lesson plan page 52', () => {
  assert.deepEqual(
    drill.map((d) => d[1]),
    ['Neutral', 'Harmful', 'Harmful', 'Neutral', 'Harmful'],
  );
});
