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

test('all eight sessions use Explore / Activity / Check and distinct 4-choice A-D items', () => {
  assert.equal(SESSIONS.length, keys.length);
  SESSIONS.forEach(({ id, stepLabels, quiz }, i) => {
    assert.equal(id, i + 1);
    assert.deepEqual(stepLabels, ['Explore', 'Activity', 'Check']);
    assert.equal(quiz.length, keys[i].length);

    const seenOptionSets = new Set<string>();
    const round = shuffleQuiz(quiz);
    round.forEach(({ answerIndex, options }, j) => {
      assert.equal(options.length, 4);
      assert.match(options[answerIndex], keys[i][j]);
      assert.equal(new Set(options).size, 4);
      const signature = [...options].sort().join('||');
      assert.equal(seenOptionSets.has(signature), false);
      seenOptionSets.add(signature);
    });
  });
});
