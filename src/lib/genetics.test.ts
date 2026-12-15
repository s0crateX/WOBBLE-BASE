import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DNA_BASE_INFO,
  complementDna,
  transcribeTemplate,
  transcribeCoding,
  splitCodons,
  dnaTriplets,
  translateMrna,
  analyzePointMutation,
  compareTemplateMutation,
  applyChromosomalMutation,
  getSynonymousCodons,
} from './genetics';

test('DNA base pairing and hydrogen bond counts match PDF curriculum', () => {
  assert.equal(complementDna('ATCG'), 'TAGC');
  assert.equal(complementDna('TACGGA'), 'ATGCCT');
  assert.equal(DNA_BASE_INFO.A.hBonds, 2);
  assert.equal(DNA_BASE_INFO.T.hBonds, 2);
  assert.equal(DNA_BASE_INFO.C.hBonds, 3);
  assert.equal(DNA_BASE_INFO.G.hBonds, 3);
  assert.equal(DNA_BASE_INFO.A.ringType, 'purine');
  assert.equal(DNA_BASE_INFO.T.ringType, 'pyrimidine');
});

test('Session 3 retains thymine and the reading frame in both template rows', () => {
  assert.deepEqual(dnaTriplets('TACGGACTT'), ['TAC', 'GGA', 'CTT']);
  assert.deepEqual(dnaTriplets('TACAGACTT'), ['TAC', 'AGA', 'CTT']);
});

test('Session 3 & 7 transcription and translation match the TAC-GGA-CTT example', () => {
  const mrna = transcribeTemplate('TACGGACTT');
  assert.equal(mrna, 'AUGCCUGAA');
  assert.deepEqual(splitCodons(mrna), ['AUG', 'CCU', 'GAA']);
  const translated = translateMrna(mrna);
  assert.deepEqual(translated.proteinChain, ['Met', 'Pro', 'Glu']);
  assert.equal(transcribeCoding('ATGCCTGAA'), 'AUGCCUGAA');
});

test('Session 5 Mutation Makers analyzes ATCGGA substitution, insertion, and deletion accurately', () => {
  const sub = analyzePointMutation('ATCGGA', 'ATGGGA');
  assert.equal(sub.kind, 'substitution');
  assert.equal(sub.mutatedLength, 6);
  assert.equal(sub.frameshift, false);

  const ins = analyzePointMutation('ATCGGA', 'ATCAGGA');
  assert.equal(ins.kind, 'insertion');
  assert.equal(ins.mutatedLength, 7);
  assert.equal(ins.frameshift, true);

  const del = analyzePointMutation('ATCGGA', 'ATGGA');
  assert.equal(del.kind, 'deletion');
  assert.equal(del.mutatedLength, 5);
  assert.equal(del.frameshift, true);
});

test('Session 7 & 8 detects silent wobble mutations, sickle-cell missense (GAG->GTG), and early stop', () => {
  // Proline CCU -> CCC (DNA template GGA -> GGG) is silent via wobble position
  const silent = compareTemplateMutation('TACGGACTT', 'TACGGGCTT', 'template');
  assert.equal(silent.impact, 'silent');
  assert.equal(silent.wobbleBuffered, true);
  assert.deepEqual(silent.originalProtein, ['Met', 'Pro', 'Glu']);
  assert.deepEqual(silent.mutatedProtein, ['Met', 'Pro', 'Glu']);

  // Sickle cell coding strand GAG -> GTG changes Glu to Val
  const sickle = compareTemplateMutation('ATGGAG', 'ATGGTG', 'coding');
  assert.equal(sickle.impact, 'missense');
  assert.deepEqual(sickle.originalProtein, ['Met', 'Glu']);
  assert.deepEqual(sickle.mutatedProtein, ['Met', 'Val']);

  // Nonsense early STOP (coding strand CAG -> TAG -> UAG)
  const stop = compareTemplateMutation('ATGCAGGCT', 'ATGTAGGCT', 'coding');
  assert.equal(stop.impact, 'nonsense');
  assert.deepEqual(stop.mutatedProtein, ['Met', 'STOP']);
});

test('Session 6 chromosomal mutations produce expected segment rearrangements', () => {
  const normal = ['A', 'B', 'C', 'D', 'E', 'F'];
  assert.deepEqual(applyChromosomalMutation(normal, 'deletion'), ['A', 'B', 'D', 'E', 'F']);
  assert.deepEqual(applyChromosomalMutation(normal, 'duplication'), ['A', 'B', 'C', 'B', 'C', 'D', 'E', 'F']);
  assert.deepEqual(applyChromosomalMutation(normal, 'inversion'), ['A', 'D', 'C', 'B', 'E', 'F']);
  assert.deepEqual(applyChromosomalMutation(normal, 'translocation'), ['A', 'B', 'C', 'X', 'Y', 'F']);
});

test('Synonymous codon lookup supports wobble chart exploration', () => {
  const proCodons = getSynonymousCodons('Pro');
  assert.deepEqual(proCodons, ['CCU', 'CCC', 'CCA', 'CCG']);
});
