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

test('Match It Up keeps a single letter bank and uses each term once', () => {
  const source = SESSIONS[1].quiz;
  const round = shuffleQuiz(source);
  assert.equal(new Set(round.map((q) => q.answerIndex)).size, 5);
  for (const q of round) assert.deepEqual(q.options, round[0].options);
  assert.deepEqual(
    round.map((q) => q.options[q.answerIndex]),
    ['Gene', 'Chromosome', 'Nucleus', 'DNA', 'Cell'],
  );
});
