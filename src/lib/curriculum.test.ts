import test from 'node:test';
import assert from 'node:assert/strict';
import { SESSIONS } from './curriculum';
import { shuffleQuiz } from './shuffle';

// Answer concepts in the order of the written assessments in LP for Conventional.
const keys = [
  [
    /^Double helix$/,
    /^Sugar-phosphate backbone$/,
    /^Nitrogenous base$/,
    /^Hydrogen bonds$/,
    /^Nucleotide$/,
  ],
  [/^Gene$/, /^Chromosome$/, /^Nucleus$/, /^DNA$/, /^Cell$/],
  [/^Chromosomes$/, /^Genes$/, /^A, T, C and G$/, /^Transcription$/, /^Codons$/],
  [
    /Adenine/,
    /Helicase/,
    /Short DNA sections.*lagging/,
    /only at the 3′ end/,
    /Okazaki fragments.*continuous/,
    /New cells receive.*instructions/,
  ],
  [/DNA or chromosome/, /^Substitution$/, /^Insertion$/, /^Deletion$/, /^Substitution$/],
  [/^Mutation$/, /^Radiation$/, /^Infectious agent$/, /^Copying error$/, /^Using sun protection$/],
  [
    /improves survival/,
    /adults digest lactose/,
    /one mutated copy.*severe malaria/,
    /receptor.*entering/,
    /survival advantages.*environments/,
  ],
  [
    /Cystic fibrosis/,
    /rigid and crescent/,
    /disrupt genes.*division/,
    /without changing the amino acid/,
    /Free or attached earlobes/,
  ],
];

test('all eight assessments preserve the lesson plan answer keys after shuffling', () => {
  assert.equal(SESSIONS.length, keys.length);
  SESSIONS.forEach(({ id, quiz }, i) => {
    assert.equal(id, i + 1);
    assert.equal(quiz.length, keys[i].length);
    const round = shuffleQuiz(quiz);
    round.forEach(({ answerIndex, options, matching }, j) => {
      assert.match(options[answerIndex], keys[i][j]);
      assert.equal(Boolean(matching), id <= 2);
      assert.equal(new Set(options).size, options.length);
    });
    if (id <= 2) {
      assert.equal(new Set(round.map((q) => q.answerIndex)).size, 5);
      for (const q of round) assert.deepEqual(q.options, round[0].options);
    }
  });
});
