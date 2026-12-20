import assert from 'node:assert/strict';
import test from 'node:test';
import { CHROMO_CARDS } from '../lib/curriculum';
import { pictureRows } from './ChromosomeCompare';

for (const card of CHROMO_CARDS) {
  test('four independent picture clues for ' + card.type, () => {
    const rows = pictureRows(card);
    assert.equal(new Set(rows.map(([, row]) => row.join(''))).size, 4);
    for (const [i, [before, after]] of rows.entries()) {
      assert.equal(before.join(''), 'ABCDEF');
      const edited = after.join('');
      const expected = {
        deletion: ['BCDEF', 'ACDEF', 'ABDEF', 'ABCEF'],
        duplication: ['AABCDEF', 'ABBCDEF', 'ABCCDEF', 'ABCDDEF'],
        inversion: ['CBADEF', 'ADCBEF', 'ABEDCF', 'ABCFED'],
        translocation: ['XYCDEF', 'AXYDEF', 'ABXYEF', 'ABCXYF'],
      }[card.type];
      assert.equal(edited, expected[i]);
    }
  });
}
