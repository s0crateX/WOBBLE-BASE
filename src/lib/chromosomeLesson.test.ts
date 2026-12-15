import assert from 'node:assert/strict';
import test from 'node:test';
import { CHROMO_CARDS, MUTAGEN_SCENARIOS, SESSIONS } from './curriculum';
import { applyChromosomalMutation } from './genetics';

test('each sort card shows the expected segment change and preserves its reference', () => {
  assert.deepEqual(CHROMO_CARDS.map(c => c.type).sort(), [
    'deletion', 'duplication', 'inversion', 'translocation',
  ]);
  for (const card of CHROMO_CARDS) {
    const original = [...card.normal];
    assert.deepEqual(applyChromosomalMutation(card.normal, card.type), card.mutated);
    assert.deepEqual(card.normal, original);
  }
});

test('Session 6 covers the four classroom examples and five assessment answers', () => {
  assert.deepEqual(MUTAGEN_SCENARIOS.map(s => s.cause), [
    'copying', 'radiation', 'chemical', 'infectious',
  ]);
  assert.deepEqual(SESSIONS.find(s => s.id === 6)?.quiz.map(q => q.options[q.answerIndex]), [
    'Mutation', 'Radiation', 'Infectious agent', 'Copying error', 'Using sun protection',
  ]);
});
