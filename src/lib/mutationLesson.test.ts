import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cases,
  identifyQuestions,
  editCopy,
  kinds,
  original,
  sequenceFeedback,
} from './mutationLesson';

test('recording feedback accepts spaced and lowercase bases and identifies the first error', () => {
  assert.equal(sequenceFeedback('a t gg g a', 'ATGGGA'), '');
  assert.equal(sequenceFeedback('', 'ATGGGA'), '');
  assert.match(sequenceFeedback('ATCGGA', 'ATGGGA'), /position 3/);
  assert.match(sequenceFeedback('ATGG', 'ATGGGA'), /4 bases/);
  assert.match(sequenceFeedback('ATUGGA', 'ATGGGA'), /Use only/);
});
import { analyzePointMutation } from './genetics';

test('each lesson example starts from the original six bases', () => {
  assert.equal(editCopy('Substitution', 2, 'G').sequence, 'ATGGGA');
  assert.equal(editCopy('Insertion', 3, 'A').sequence, 'ATCAGGA');
  assert.equal(editCopy('Deletion', 2).sequence, 'ATGGA');
  assert.equal(editCopy('Deletion', 3).action, 'Removed G at 4');
  assert.throws(() => editCopy('Substitution', 2, 'C'));
  assert.throws(() => editCopy('Insertion', 7, 'A'));
});

test('all alternative single edits, including insertion at either end, are valid', () => {
  for (const kind of kinds) {
    for (let i = 0; i < original.length + Number(kind === 'Insertion'); i++) {
      for (const b of kind === 'Deletion' ? [''] : ['A', 'T', 'C', 'G']) {
        if (kind === 'Substitution' && b === original[i]) continue;
        const copy = editCopy(kind, i, b);
        assert.equal(analyzePointMutation(original, copy.sequence).kind, kind.toLowerCase());
      }
    }
  }
});

test('each identification task has its own four options and matches the sequence change', () => {
  const sets = new Set<string>();
  for (const [i, question] of identifyQuestions.entries()) {
    const [before, after, kind] = cases[i];
    const expected = after.length > before.length ? 1 : after.length < before.length ? 2 : 0;
    assert.equal(kind, expected);
    assert.equal(question.options.length, 4);
    assert.equal(new Set(question.options).size, 4);
    assert.ok(question.options[question.answerIndex].startsWith(kinds[expected]));
    sets.add([...question.options].sort().join('|'));
  }
  assert.equal(sets.size, cases.length);
});
