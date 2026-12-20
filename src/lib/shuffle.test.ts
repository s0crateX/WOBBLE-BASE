import test from 'node:test';
import assert from 'node:assert/strict';
import { SESSIONS } from './curriculum';
import { scrambled, shuffleQuiz, shuffled } from './shuffle';

test('all sessions preserve correct answers and move them on retakes', () => {
  const original = JSON.stringify(SESSIONS);
  for (const { quiz } of SESSIONS) {
    let previous: number[] = [];
    for (let attempt = 0; attempt < 50; attempt++) {
      const next = shuffleQuiz(quiz, previous);
      next.forEach(({ options, answerIndex }, i) => {
        const source = quiz[i];
        assert.deepEqual([...options].sort(), [...source.options].sort());
        assert.equal(options[answerIndex], source.options[source.answerIndex]);
        assert.notEqual(answerIndex, previous[i]);
        if (i) assert.notEqual(answerIndex, next[i - 1].answerIndex);
      });
      previous = next.map((q) => q.answerIndex);
    }
  }
  assert.equal(JSON.stringify(SESSIONS), original);
});

test('activity choices preserve their identities and ordering puzzles start unsolved', () => {
  const source = Object.freeze([{ id: 1 }, { id: 2 }, { id: 3 }]);
  assert.deepEqual(new Set(shuffled(source)), new Set(source));
  assert.notDeepEqual(scrambled(source), source);
  assert.deepEqual(scrambled([1, 2]), [2, 1]);
});

test('every session quiz independently shuffles four distinct A-D choices per item', () => {
  for (const { quiz } of SESSIONS) {
    const round = shuffleQuiz(quiz);
    const sets = round.map((q) => {
      assert.equal(q.options.length, 4);
      return [...q.options].sort().join('|');
    });
    assert.equal(new Set(sets).size, quiz.length);
  }
});
