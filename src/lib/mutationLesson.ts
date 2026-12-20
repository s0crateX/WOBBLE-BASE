export const original = 'ATCGGA';
export const kinds = ['Substitution', 'Insertion', 'Deletion'] as const;
export type Kind = (typeof kinds)[number];
export type Edit = { sequence: string; action: string; position: number };

export function sequenceFeedback(input: string, expected: string) {
  const typed = input.toUpperCase().replace(/\s+/g, '');
  if (!typed || typed === expected) return '';
  const invalid = typed.search(/[^ATCG]/);
  if (invalid >= 0) return 'Check position ' + (invalid + 1) + '. Use only A, T, C and G.';
  if (typed.length !== expected.length) {
    return (
      'You entered ' +
      typed.length +
      (typed.length === 1 ? ' base' : ' bases') +
      '. This copy has ' +
      expected.length +
      '.'
    );
  }
  const index = [...typed].findIndex((base, i) => base !== expected[i]);
  return 'Check position ' + (index + 1) + '. Compare ' + typed[index] + ' with the copy above.';
}

// Keep the selected position even when adjacent bases have the same letter.
export function editCopy(kind: Kind, position: number, base = ''): Edit {
  const inserting = kind === 'Insertion';
  const last = inserting ? original.length : original.length - 1;
  if (!Number.isInteger(position) || position < 0 || position > last)
    throw new RangeError('Invalid position');
  const before = original[position];
  if (kind === 'Deletion') base = '';
  else if (!/^[ATCG]$/.test(base) || (!inserting && base === before))
    throw new Error('Choose a different DNA base');
  const sequence =
    original.slice(0, position) + base + original.slice(position + Number(!inserting));
  const action = inserting
    ? 'Added ' + base
    : kind === 'Deletion'
      ? 'Removed ' + before
      : before + ' → ' + base;
  return { sequence, action: action + ' at ' + (position + 1), position };
}

export const cases = [
  [original, 'ATGGGA', 0, 'C became G at position 3. Both sequences have six bases.'],
  [original, 'ATCAGGA', 1, 'An extra A at position 4 brings the total to seven bases.'],
  [original, 'ATGGA', 2, 'Removing C at position 3 leaves five bases.'],
  ['GAG', 'GTG', 0, 'Only the middle base changed. The length stayed the same.'],
  ['CTAGCT', 'CTAGCCT', 1, 'One extra C increased the length from six to seven.'],
] as const;

const comparisons = [
  ['Substitution of C by G', 'Insertion of G', 'Deletion of C', 'Reversal of CG'],
  ['Substitution of G by A', 'Insertion of A', 'Deletion of G', 'Duplication of CG'],
  ['Substitution of C by T', 'Insertion of C', 'Deletion of C', 'Reversal of TC'],
  ['Substitution of A by T', 'Insertion of T', 'Deletion of A', 'Reversal of GA'],
  ['Substitution of T by C', 'Insertion of C', 'Deletion of T', 'Duplication of CT'],
];

function activity(
  prompt: string,
  options: readonly string[],
  answerIndex: number,
  hint: string,
  explanation: string,
) {
  return { prompt, options: [...options], answerIndex, hint, explanation };
}

export const identifyQuestions = cases.map(([a, b, i, why], index) =>
  activity(
    a.split('').join(' ') + ' changes to ' + b.split('').join(' ') + '. Which mutation is it?',
    comparisons[index],
    i,
    'Count both sequences. If they have the same length, look for a replacement.',
    why,
  ),
);
