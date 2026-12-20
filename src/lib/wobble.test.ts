import test from 'node:test';
import assert from 'node:assert/strict';
import { enzymeScenario, reference, referenceDNA, describeEdit, examples } from './wobble';
test('Session 7 reads the template, mRNA and paired tRNA in the displayed directions', () => {
  assert.deepEqual(reference.codons, ['AUG', 'CCU', 'GAA']);
  assert.deepEqual(reference.anticodons, ['UAC', 'GGA', 'CUU']);
  assert.deepEqual(reference.chain, ['Met', 'Pro', 'Glu']);
});
test('a single edit changes only one codon and does not assign a tRNA to a stop', () => {
  for (const [i, b] of [...referenceDNA].entries())
    for (const replacement of 'ATCG') {
      if (b === replacement) continue;
      const edit = describeEdit(referenceDNA.slice(0, i) + replacement + referenceDNA.slice(i + 1));
      assert.equal(edit.index, i);
      assert.equal(edit.trace.codons.filter((c, j) => c !== reference.codons[j]).length, 1);
      if (i < 3) assert.deepEqual(edit.trace.chain, []);
    }
  const [silent, change, stop] = examples.map((e) => describeEdit(e.dna));
  assert.equal(silent.same, true);
  assert.equal(change.trace.chain[1], 'His');
  assert.equal(stop.trace.anticodons[2], '—');
  assert.equal(stop.trace.chain[2], 'STOP');
});

test('the fictional food comparison separates silent, changed and incomplete chains', () => {
  const baseline = enzymeScenario(referenceDNA);
  assert.deepEqual(enzymeScenario('TACGGGCTT'), baseline);
  const swap = enzymeScenario('TACGTACTT');
  assert.equal(swap.a, baseline.b);
  assert.equal(swap.b, baseline.a);
  for (const dna of ['TACGGAATT', 'AACGGACTT']) {
    assert.equal(enzymeScenario(dna).a, 'Cannot grow');
    assert.equal(enzymeScenario(dna).b, 'Cannot grow');
  }
});
