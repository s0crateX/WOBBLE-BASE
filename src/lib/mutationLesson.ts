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
