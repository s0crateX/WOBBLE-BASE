import { dnaTriplets, splitCodons, transcribeTemplate, translateMrna } from './genetics';

export const referenceDNA = 'TACGGACTT';
export const examples = [
  { title: 'Silent', dna: 'TACGGGCTT' },
  { title: 'New amino acid', dna: 'TACGTACTT' },
  { title: 'Early stop', dna: 'TACGGAATT' },
];

export function traceSequence(dna: string) {
  const message = transcribeTemplate(dna);
  const codons = splitCodons(message);
  const lostStart = codons[0] !== 'AUG';
  const chain = lostStart ? [] : translateMrna(message).proteinChain;
  const pairs: Record<string, string> = { A: 'U', U: 'A', G: 'C', C: 'G' };
  const anticodons = codons.map((codon, i) =>
    !chain[i] || chain[i] === 'STOP' ? '—' : Array.from(codon, (b) => pairs[b]).join(''),
  );
  return { template: dnaTriplets(dna), codons, anticodons, chain, lostStart };
}
export const reference = traceSequence(referenceDNA);

export function describeEdit(dna: string) {
  const trace = traceSequence(dna);
  const index = Array.from(dna).findIndex((b, i) => b !== referenceDNA[i]);
  const group = Math.floor(index / 3);
  const same = trace.chain.join() === reference.chain.join();
  const message =
    index < 0
      ? 'Choose one of the changes below, or tap a DNA base to edit it.'
      : trace.lostStart
        ? 'The start codon is gone. Translation cannot start here.'
        : trace.chain.includes('STOP')
          ? 'A stop signal ends the chain early. No transfer RNA pairs with a stop codon.'
          : same
            ? 'The codon changed but still specifies the same amino acid. This is a silent change.'
            : 'The codon now specifies a different amino acid. This may affect how a protein works.';
  return { trace, index, group, same, message };
}

// A stated thought experiment, not a prediction of folding from three codons.
export function enzymeScenario(dna: string) {
  const { same, trace } = describeEdit(dna);
  if (same)
    return {
      trait: 'Uses sugar A',
      a: 'Can grow',
      b: 'Cannot grow',
      sentence:
        'With an unchanged enzyme, the cell still uses sugar A. It gains no new food source.',
    };
  if (trace.lostStart || trace.chain.includes('STOP'))
    return {
      trait: 'No working enzyme',
      a: 'Cannot grow',
      b: 'Cannot grow',
      sentence:
        'Assume the incomplete enzyme cannot work. The cell loses its ability to use sugar A.',
    };
  return {
    trait: 'Uses sugar B',
    a: 'Cannot grow',
    b: 'Can grow',
    sentence:
      'Suppose the altered enzyme switches from sugar A to B. This helps where only B is available and hurts where only A is available.',
  };
}
