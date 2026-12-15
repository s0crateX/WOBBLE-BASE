import test from 'node:test';
import assert from 'node:assert/strict';
import { spokenLesson } from './useLessonVoice';

test('reads strand directions and primers aloud', () => {
  assert.equal(spokenLesson('RNA primer, 5′ to 3′'), 'R N A primer, five prime to three prime');
});

test('reads the Session 3 message and assessment blanks aloud', () => {
  assert.equal(spokenLesson('DNA TAC → mRNA AUG.'), 'D N A T A C, then messenger R N A A U G.');
  assert.equal(spokenLesson('During ____, a gene'), 'During blank, a gene');
});

test('speaks the abbreviation and paired bases as words', () => {
  assert.equal(spokenLesson('DNA: A–T, G–C.'), 'D N A: adenine and thymine, guanine and cytosine.');
  assert.equal(spokenLesson('PO₄ + sugar'), 'phosphate plus sugar');
});

test('expands base letters without changing ordinary words', () => {
  assert.equal(spokenLesson('A, T, C, and G'), 'adenine, thymine, cytosine, and guanine');
  assert.equal(spokenLesson('A nucleotide carries a base.'), 'A nucleotide carries a base.');
});

test('reads the organization ladder as a sequence', () => {
  assert.equal(spokenLesson('Cell → Nucleus → DNA'), 'Cell, then Nucleus, then D N A');
});
