import type { GeneScenario } from './curriculum';
import { transcribeCoding, translateMrna, splitCodons } from './genetics';

export function modelOutcome(gene: GeneScenario, target: string) {
  const dna = gene.normalDna.slice(0, 3) + target + gene.normalDna.slice(6);
  const mrna = transcribeCoding(dna);
  const codons = splitCodons(mrna);
  const chain = translateMrna(mrna).proteinChain;
  const original = translateMrna(transcribeCoding(gene.normalDna)).proteinChain;
  const edited = dna !== gene.normalDna;
  const same = original.join() === chain.join();
  const impact = !edited
    ? 'Original'
    : target.length === 0
      ? 'Codon deleted'
      : target.length < 3
        ? 'Frameshift'
        : chain.includes('STOP')
          ? 'Early stop'
          : same
            ? 'Silent'
            : 'Amino acid swap';
  const pigment = gene.id === 'MC1R';
  const sickle = gene.id === 'HBB' && target === 'GTG';
  const low = gene.id === 'HBB' && !same && !sickle;
  const effect = same
    ? gene.normal
    : low
      ? 'Less working hemoglobin carries oxygen. Tissues may receive too little oxygen.'
      : gene.altered;
  const reason = same
    ? 'The amino acid chain stays the same.'
    : low
      ? 'Reduced oxygen delivery affects tissues.'
      : gene.reason;
  const classification = !edited ? 'Original' : same || pigment ? 'Neutral' : 'Harmful';
  return {
    dna,
    mrna,
    codons,
    chain,
    original,
    edited,
    same,
    impact,
    effect,
    reason,
    classification,
    low,
  };
}

export const recall = [
  [
    'What is a mutation?',
    'A change in DNA sequence or chromosome structure or number.',
    'A temporary change in breathing.',
    'A protein moving through a membrane.',
  ],
  [
    'When is a mutation beneficial?',
    'It helps survival or reproduction in a particular environment.',
    'It changes any visible trait.',
    'It always makes a protein longer.',
  ],
  [
    'Which example can give an advantage?',
    'Adults digest milk where dairy is a food source.',
    'Thick mucus blocks airways.',
    'Earlobes vary without affecting health.',
  ],
];
export const clues = [
  'One change can lead to thick mucus or crescent-shaped blood cells. Another variation affects earlobe attachment without harming health.',
  'Why doesn’t every DNA change cause trouble? A letter can change while the same amino acid goes into the protein.',
  'Depending on where a change occurs and how cells respond, it can help, harm or make no difference. What topic connects the clues?',
];
export const drill = [
  [
    'One DNA letter changes. The same amino acid goes into the protein and its function stays the same.',
    'Neutral',
    'A silent substitution leaves this protein working normally.',
  ],
  [
    'Stiff, crescent-shaped red blood cells slow blood flow and cause fatigue.',
    'Harmful',
    'Altered hemoglobin affects cell shape and reduces oxygen delivery.',
  ],
  [
    'A change in a gene involved in DNA repair and division lets damaged cells divide unchecked.',
    'Harmful',
    'Loss of cell-cycle control can lead to tumors.',
  ],
  [
    'An animal’s coat changes color without affecting survival or reproduction in its habitat.',
    'Neutral',
    'Neither shade gives an advantage in this environment.',
  ],
  [
    'A single gene change disrupts membrane transport. Thick mucus blocks airways and digestive ducts.',
    'Harmful',
    'Loss of channel function disrupts breathing and digestion.',
  ],
];
export const comparisons = [
  [
    'How can a mutation cause harm?',
    'An essential protein or cell control can fail. For example, altered hemoglobin can interfere with blood flow.',
  ],
  [
    'Why can a change be neutral?',
    'A silent change can preserve the protein, or a change may be in a noncritical region. Earlobe shape and many eye or coat colors have little effect on survival.',
  ],
  [
    'How can you tell the difference?',
    'Look for evidence about cell function, health, survival and reproduction. Compare interpretations with a partner. Would the evidence change in another habitat?',
  ],
];
