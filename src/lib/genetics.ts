// Mean rotation per base pair of right-handed B-DNA (about 10.5 pairs per turn).
export const B_DNA_TWIST = (2 * Math.PI) / 10.5;

export type DnaBase = 'A' | 'T' | 'C' | 'G';
export type RnaBase = 'A' | 'U' | 'C' | 'G';

// Short illustrative coding segment shared by both organization views.
export const GENE_EXCERPT: readonly DnaBase[] = ['A', 'T', 'G', 'C', 'C', 'A', 'G', 'A', 'A'];
export const ORGANIZATION_DNA: readonly DnaBase[] = ['C', 'G', 'A', ...GENE_EXCERPT, 'T', 'A', 'G'];

export interface BaseInfo {
  base: DnaBase;
  name: string;
  pair: DnaBase;
  mrnaComplement: RnaBase;
  ringType: 'purine' | 'pyrimidine';
  hBonds: 2 | 3;
  color: string;
  textColor: string;
}

export const DNA_BASE_INFO: Record<DnaBase, BaseInfo> = {
  A: {
    base: 'A',
    name: 'Adenine',
    pair: 'T',
    mrnaComplement: 'U',
    ringType: 'purine',
    hBonds: 2,
    color: '#2FA8FF',
    textColor: '#241C47',
  },
  T: {
    base: 'T',
    name: 'Thymine',
    pair: 'A',
    mrnaComplement: 'A',
    ringType: 'pyrimidine',
    hBonds: 2,
    color: '#FFD23F',
    textColor: '#241C47',
  },
  C: {
    base: 'C',
    name: 'Cytosine',
    pair: 'G',
    mrnaComplement: 'G',
    ringType: 'pyrimidine',
    hBonds: 3,
    color: '#FF4FA3',
    textColor: '#241C47',
  },
  G: {
    base: 'G',
    name: 'Guanine',
    pair: 'C',
    mrnaComplement: 'C',
    ringType: 'purine',
    hBonds: 3,
    color: '#22C58B',
    textColor: '#241C47',
  },
};

export const RNA_BASE_COLOR: Record<RnaBase, string> = {
  A: '#2FA8FF',
  U: '#FFB703',
  C: '#FF4FA3',
  G: '#22C58B',
};

export interface AminoAcidInfo {
  code: string;
  short: string;
  name: string;
  isStart?: boolean;
  isStop?: boolean;
  property: 'hydrophobic' | 'polar' | 'charged' | 'special' | 'stop';
}

const AA: Record<string, AminoAcidInfo> = {
  Phe: { code: 'F', short: 'Phe', name: 'Phenylalanine', property: 'hydrophobic' },
  Leu: { code: 'L', short: 'Leu', name: 'Leucine', property: 'hydrophobic' },
  Ile: { code: 'I', short: 'Ile', name: 'Isoleucine', property: 'hydrophobic' },
  Met: { code: 'M', short: 'Met', name: 'Methionine (START)', isStart: true, property: 'hydrophobic' },
  Val: { code: 'V', short: 'Val', name: 'Valine', property: 'hydrophobic' },
  Ser: { code: 'S', short: 'Ser', name: 'Serine', property: 'polar' },
  Pro: { code: 'P', short: 'Pro', name: 'Proline', property: 'special' },
  Thr: { code: 'T', short: 'Thr', name: 'Threonine', property: 'polar' },
  Ala: { code: 'A', short: 'Ala', name: 'Alanine', property: 'hydrophobic' },
  Tyr: { code: 'Y', short: 'Tyr', name: 'Tyrosine', property: 'polar' },
  His: { code: 'H', short: 'His', name: 'Histidine', property: 'charged' },
  Gln: { code: 'Q', short: 'Gln', name: 'Glutamine', property: 'polar' },
  Asn: { code: 'N', short: 'Asn', name: 'Asparagine', property: 'polar' },
  Lys: { code: 'K', short: 'Lys', name: 'Lysine', property: 'charged' },
  Asp: { code: 'D', short: 'Asp', name: 'Aspartic acid', property: 'charged' },
  Glu: { code: 'E', short: 'Glu', name: 'Glutamic acid', property: 'charged' },
  Cys: { code: 'C', short: 'Cys', name: 'Cysteine', property: 'special' },
  Trp: { code: 'W', short: 'Trp', name: 'Tryptophan', property: 'hydrophobic' },
  Arg: { code: 'R', short: 'Arg', name: 'Arginine', property: 'charged' },
  Gly: { code: 'G', short: 'Gly', name: 'Glycine', property: 'special' },
  STOP: { code: '*', short: 'STOP', name: 'Stop Codon', isStop: true, property: 'stop' },
};

export const CODON_TABLE: Record<string, AminoAcidInfo> = {
  UUU: AA.Phe, UUC: AA.Phe, UUA: AA.Leu, UUG: AA.Leu,
  CUU: AA.Leu, CUC: AA.Leu, CUA: AA.Leu, CUG: AA.Leu,
  AUU: AA.Ile, AUC: AA.Ile, AUA: AA.Ile, AUG: AA.Met,
  GUU: AA.Val, GUC: AA.Val, GUA: AA.Val, GUG: AA.Val,

  UCU: AA.Ser, UCC: AA.Ser, UCA: AA.Ser, UCG: AA.Ser,
  CCU: AA.Pro, CCC: AA.Pro, CCA: AA.Pro, CCG: AA.Pro,
  ACU: AA.Thr, ACC: AA.Thr, ACA: AA.Thr, ACG: AA.Thr,
  GCU: AA.Ala, GCC: AA.Ala, GCA: AA.Ala, GCG: AA.Ala,

  UAU: AA.Tyr, UAC: AA.Tyr, UAA: AA.STOP, UAG: AA.STOP,
  CAU: AA.His, CAC: AA.His, CAA: AA.Gln, CAG: AA.Gln,
  AAU: AA.Asn, AAC: AA.Asn, AAA: AA.Lys, AAG: AA.Lys,
  GAU: AA.Asp, GAC: AA.Asp, GAA: AA.Glu, GAG: AA.Glu,

  UGU: AA.Cys, UGC: AA.Cys, UGA: AA.STOP, UGG: AA.Trp,
  CGU: AA.Arg, CGC: AA.Arg, CGA: AA.Arg, CGG: AA.Arg,
  AGU: AA.Ser, AGC: AA.Ser, AGA: AA.Arg, AGG: AA.Arg,
  GGU: AA.Gly, GGC: AA.Gly, GGA: AA.Gly, GGG: AA.Gly,
};

export function sanitizeDna(seq: string): string {
  return seq.toUpperCase().replace(/[^ATCG]/g, '');
}

export function complementDna(strand: string): string {
  const clean = sanitizeDna(strand);
  let out = '';
  for (const ch of clean) {
    out += DNA_BASE_INFO[ch as DnaBase].pair;
  }
  return out;
}

/**
 * Transcribes a 3'->5' DNA template strand into 5'->3' mRNA:
 * DNA A -> mRNA U, DNA T -> mRNA A, DNA C -> mRNA G, DNA G -> mRNA C.
 */
export function transcribeTemplate(templateDna: string): string {
  const clean = sanitizeDna(templateDna);
  let out = '';
  for (const ch of clean) {
    out += DNA_BASE_INFO[ch as DnaBase].mrnaComplement;
  }
  return out;
}

/**
 * Converts a 5'->3' DNA coding strand into mRNA (same sequence, T -> U).
 */
export function transcribeCoding(codingDna: string): string {
  return sanitizeDna(codingDna).replace(/T/g, 'U');
}

export function dnaTriplets(dna: string): string[] {
  return sanitizeDna(dna).match(/.{1,3}/g) ?? [];
}

export function splitCodons(mrna: string): string[] {
  const clean = mrna.toUpperCase().replace(/[^AUCG]/g, '');
  const codons: string[] = [];
  for (let i = 0; i < clean.length; i += 3) {
    const chunk = clean.slice(i, i + 3);
    if (chunk.length > 0) codons.push(chunk);
  }
  return codons;
}

export interface TranslatedCodon {
  codon: string;
  aminoAcid: AminoAcidInfo | null;
  incomplete: boolean;
  terminatedBefore: boolean;
}

export function translateMrna(mrna: string): {
  codons: TranslatedCodon[];
  proteinChain: string[];
  hasEarlyStop: boolean;
} {
  const raw = splitCodons(mrna);
  const codons: TranslatedCodon[] = [];
  const proteinChain: string[] = [];
  let stopped = false;
  let hasEarlyStop = false;

  raw.forEach((codon, idx) => {
    const incomplete = codon.length < 3;
    const info = incomplete ? null : (CODON_TABLE[codon] ?? null);
    const terminatedBefore = stopped;

    codons.push({ codon, aminoAcid: info, incomplete, terminatedBefore });

    if (!stopped && info) {
      if (info.isStop) {
        stopped = true;
        if (idx < raw.length - 1) {
          hasEarlyStop = true;
        }
        proteinChain.push('STOP');
      } else {
        proteinChain.push(info.short);
      }
    }
  });

  return { codons, proteinChain, hasEarlyStop };
}

export function getSynonymousCodons(shortName: string): string[] {
  return Object.entries(CODON_TABLE)
    .filter(([, info]) => info.short === shortName)
    .map(([codon]) => codon);
}

export type PointMutationKind = 'none' | 'substitution' | 'insertion' | 'deletion' | 'complex';

export interface PointMutationAnalysis {
  kind: PointMutationKind;
  original: string;
  mutated: string;
  originalLength: number;
  mutatedLength: number;
  deltaLength: number;
  frameshift: boolean;
  changedIndex: number;
  description: string;
}

export function analyzePointMutation(originalRaw: string, mutatedRaw: string): PointMutationAnalysis {
  const original = sanitizeDna(originalRaw);
  const mutated = sanitizeDna(mutatedRaw);
  const deltaLength = mutated.length - original.length;

  if (original === mutated) {
    return {
      kind: 'none',
      original,
      mutated,
      originalLength: original.length,
      mutatedLength: mutated.length,
      deltaLength: 0,
      frameshift: false,
      changedIndex: -1,
      description: 'No change yet — matches the original sequence.',
    };
  }

  // Same length -> check single or multiple substitutions
  if (deltaLength === 0) {
    const diffs: number[] = [];
    for (let i = 0; i < original.length; i++) {
      if (original[i] !== mutated[i]) diffs.push(i);
    }
    if (diffs.length === 1) {
      const pos = diffs[0];
      return {
        kind: 'substitution',
        original,
        mutated,
        originalLength: original.length,
        mutatedLength: mutated.length,
        deltaLength: 0,
        frameshift: false,
        changedIndex: pos,
        description: `Base #${pos + 1} swapped from ${original[pos]} to ${mutated[pos]}. Base count stays ${mutated.length}.`,
      };
    }
    return {
      kind: 'complex',
      original,
      mutated,
      originalLength: original.length,
      mutatedLength: mutated.length,
      deltaLength: 0,
      frameshift: false,
      changedIndex: diffs[0] ?? 0,
      description: `${diffs.length} bases were changed while length stayed ${mutated.length}.`,
    };
  }

  // Insertion of 1 base
  if (deltaLength === 1) {
    let i = 0;
    while (i < original.length && original[i] === mutated[i]) i++;
    if (original.slice(i) === mutated.slice(i + 1)) {
      return {
        kind: 'insertion',
        original,
        mutated,
        originalLength: original.length,
        mutatedLength: mutated.length,
        deltaLength: 1,
        frameshift: true,
        changedIndex: i,
        description: `Extra base ${mutated[i]} inserted at position ${i + 1}. Base count increased from ${original.length} to ${mutated.length} (frameshift!).`,
      };
    }
  }

  // Deletion of 1 base
  if (deltaLength === -1) {
    let i = 0;
    while (i < mutated.length && original[i] === mutated[i]) i++;
    if (original.slice(i + 1) === mutated.slice(i)) {
      return {
        kind: 'deletion',
        original,
        mutated,
        originalLength: original.length,
        mutatedLength: mutated.length,
        deltaLength: -1,
        frameshift: true,
        changedIndex: i,
        description: `Base ${original[i]} removed at position ${i + 1}. Base count dropped from ${original.length} to ${mutated.length} (frameshift!).`,
      };
    }
  }

  return {
    kind: deltaLength > 0 ? 'insertion' : 'deletion',
    original,
    mutated,
    originalLength: original.length,
    mutatedLength: mutated.length,
    deltaLength,
    frameshift: Math.abs(deltaLength) % 3 !== 0,
    changedIndex: 0,
    description:
      deltaLength > 0
        ? `${deltaLength} bases added (${original.length} → ${mutated.length}).`
        : `${Math.abs(deltaLength)} bases removed (${original.length} → ${mutated.length}).`,
  };
}

export type TranslationImpact = 'identical' | 'silent' | 'missense' | 'nonsense' | 'frameshift';

export interface PipelineComparison {
  originalMrna: string;
  mutatedMrna: string;
  originalProtein: string[];
  mutatedProtein: string[];
  impact: TranslationImpact;
  wobbleBuffered: boolean;
  summary: string;
}

export function compareTemplateMutation(
  originalTemplate: string,
  mutatedTemplate: string,
  strandMode: 'template' | 'coding' = 'template',
): PipelineComparison {
  const originalMrna =
    strandMode === 'template'
      ? transcribeTemplate(originalTemplate)
      : transcribeCoding(originalTemplate);
  const mutatedMrna =
    strandMode === 'template'
      ? transcribeTemplate(mutatedTemplate)
      : transcribeCoding(mutatedTemplate);

  const orig = translateMrna(originalMrna);
  const mut = translateMrna(mutatedMrna);
  const point = analyzePointMutation(originalTemplate, mutatedTemplate);

  if (point.kind === 'none') {
    return {
      originalMrna,
      mutatedMrna,
      originalProtein: orig.proteinChain,
      mutatedProtein: mut.proteinChain,
      impact: 'identical',
      wobbleBuffered: false,
      summary: 'Normal sequence — no mutation applied.',
    };
  }

  if (point.frameshift) {
    return {
      originalMrna,
      mutatedMrna,
      originalProtein: orig.proteinChain,
      mutatedProtein: mut.proteinChain,
      impact: 'frameshift',
      wobbleBuffered: false,
      summary: 'Frameshift mutation! Adding or removing a base shifted every codon after the change.',
    };
  }

  const sameProtein =
    orig.proteinChain.length === mut.proteinChain.length &&
    orig.proteinChain.every((aa, idx) => aa === mut.proteinChain[idx]);

  if (sameProtein) {
    return {
      originalMrna,
      mutatedMrna,
      originalProtein: orig.proteinChain,
      mutatedProtein: mut.proteinChain,
      impact: 'silent',
      wobbleBuffered: true,
      summary: 'Silent (wobble-buffered) mutation! The DNA codon changed, yet it still codes for the exact same amino acid.',
    };
  }

  const gainedEarlyStop =
    mut.proteinChain.includes('STOP') &&
    mut.proteinChain.length < orig.proteinChain.length;

  if (gainedEarlyStop || (mut.hasEarlyStop && !orig.hasEarlyStop)) {
    return {
      originalMrna,
      mutatedMrna,
      originalProtein: orig.proteinChain,
      mutatedProtein: mut.proteinChain,
      impact: 'nonsense',
      wobbleBuffered: false,
      summary: 'Nonsense mutation! The new codon created an early STOP signal, cutting the protein short.',
    };
  }

  return {
    originalMrna,
    mutatedMrna,
    originalProtein: orig.proteinChain,
    mutatedProtein: mut.proteinChain,
    impact: 'missense',
    wobbleBuffered: false,
    summary: 'Missense mutation! One amino acid changed in the chain, which can alter how the protein folds and works.',
  };
}

export type ChromosomalMutationType =
  | 'deletion'
  | 'duplication'
  | 'inversion'
  | 'translocation';

export function applyChromosomalMutation(
  segments: string[],
  type: ChromosomalMutationType,
  partnerSegments: string[] = ['X', 'Y', 'Z'],
): string[] {
  const copy = [...segments];
  if (copy.length < 4) return copy;
  switch (type) {
    case 'deletion':
      copy.splice(2, 1);
      return copy;
    case 'duplication':
      copy.splice(3, 0, copy[1], copy[2]);
      return copy;
    case 'inversion': {
      const sub = copy.slice(1, 4).reverse();
      return [copy[0], ...sub, ...copy.slice(4)];
    }
    case 'translocation':
      return [...copy.slice(0, 3), ...partnerSegments.slice(0, 2), ...copy.slice(5)];
  }
}
