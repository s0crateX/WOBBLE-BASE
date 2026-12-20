import type { ChromosomalMutationType } from './genetics';
import type { GeneCaseId } from './storage';

export interface QuizQuestion {
  prompt: string;
  options: string[];
  answerIndex: number;
  hint: string;
  explanation: string;
}

export interface SessionMeta {
  id: number; // 1..8
  title: string;
  shortTitle: string;
  competency: string;
  topicTag: string;
  accent: string;
  summary: string;
  stepLabels: [string, string, string];
  thinkPrompt: string;
  quiz: QuizQuestion[];
}

export const SESSIONS: SessionMeta[] = [
  {
    id: 1,
    title: 'Anatomy of DNA',
    shortTitle: 'Anatomy of DNA',
    competency: 'Use models and labeled diagrams to represent the double helix structure of DNA.',
    topicTag: 'Double Helix Model',
    accent: '#FF4FA3',
    summary: 'Explore the 3D DNA double helix, label the ladder, and check your understanding.',
    stepLabels: ['Explore', 'Activity', 'Check'],
    thinkPrompt: 'Why do you think DNA is shaped like a twisted ladder instead of a flat one?',
    quiz: [
      {
        prompt: 'What is the twisted ladder shape of the DNA molecule called?',
        options: ['Double helix', 'Single strand', 'Flat sheet', 'Circular ring'],
        answerIndex: 0,
        hint: 'Two strands twist around each other like a spiral staircase.',
        explanation: 'DNA forms a double helix, described by Watson and Crick in 1953 using X-ray images from Franklin and Wilkins.',
      },
      {
        prompt: 'Which structure forms the sides of the ladder from alternating sugars and phosphates?',
        options: ['Sugar-phosphate backbone', 'Nitrogenous base pair', 'Protein coat', 'Cell membrane'],
        answerIndex: 0,
        hint: 'Two parts alternate along each outer rail.',
        explanation: 'Alternating deoxyribose sugar and phosphate groups form the sugar-phosphate backbone.',
      },
      {
        prompt: 'Which part of DNA carries the genetic code using A, T, C, and G?',
        options: ['Nitrogenous base', 'Deoxyribose sugar', 'Phosphate group', 'Nuclear pore'],
        answerIndex: 0,
        hint: 'These form the colored rungs of the ladder.',
        explanation: 'The order of nitrogenous bases (Adenine, Thymine, Cytosine, Guanine) stores the genetic code.',
      },
      {
        prompt: 'What holds the two paired bases together across each rung (2 between A–T, 3 between G–C)?',
        options: ['Hydrogen bonds', 'Cell walls', 'Ribosome links', 'Lipid layers'],
        answerIndex: 0,
        hint: 'They are weak individually, allowing DNA to unzip for copying.',
        explanation: 'Weak hydrogen bonds hold paired bases together—2 between A and T, and 3 between G and C.',
      },
      {
        prompt: 'What is one sugar, one phosphate, and one nitrogenous base together called?',
        options: ['Nucleotide', 'Chromosome', 'Amino acid', 'Organelle'],
        answerIndex: 0,
        hint: 'It is the single repeating building block of DNA.',
        explanation: 'A nucleotide (sugar + phosphate + base) is the basic building block of DNA.',
      },
    ],
  },
  {
    id: 2,
    title: 'Levels of Genetic Organization',
    shortTitle: 'Ladder of Life',
    competency: 'Explain the role of DNA, genes, and chromosomes in the transmission of traits.',
    topicTag: 'Cell → Gene',
    accent: '#2FA8FF',
    summary:
      'Zoom through a 3D cell from organelles to gene, then arrange and label all five levels.',
    stepLabels: ['Explore', 'Activity', 'Check'],
    thinkPrompt: 'How do genes on chromosomes help explain why children resemble their parents?',
    quiz: [
      {
        prompt: 'Which level is a segment of DNA that carries instructions for a trait?',
        options: ['Gene', 'Organelle', 'Cell membrane', 'Cytoplasm'],
        answerIndex: 0,
        hint: 'Look for one section of the DNA molecule.',
        explanation: 'A gene can provide instructions for a protein that affects a trait.',
      },
      {
        prompt: 'Which thread-like structure packages tightly coiled DNA and holds many genes?',
        options: ['Chromosome', 'Mitochondrion', 'Ribosome', 'Vesicle'],
        answerIndex: 0,
        hint: 'Humans typically have 23 pairs of these in a body cell.',
        explanation: 'A chromosome is made of DNA and proteins and contains many genes.',
      },
      {
        prompt: 'Which part of an animal or plant cell protects and holds its chromosomes?',
        options: ['Nucleus', 'Golgi body', 'Cell wall', 'Chloroplast'],
        answerIndex: 0,
        hint: 'This compartment has a protective envelope.',
        explanation: 'The nucleus protects the chromosomes in plant and animal cells.',
      },
      {
        prompt: 'Which double-helix molecule stores genetic information in the order of its bases?',
        options: ['DNA', 'Starch', 'Glucose', 'Water'],
        answerIndex: 0,
        hint: 'Its two strands form a double helix.',
        explanation: 'DNA stores information in the sequence of its four bases.',
      },
      {
        prompt: 'Which level is the basic living unit that encloses the nucleus and other organelles?',
        options: ['Cell', 'Codon', 'Base pair', 'Histone'],
        answerIndex: 0,
        hint: 'In the model, it surrounds all the other levels.',
        explanation: 'A cell is the smallest living unit of an organism.',
      },
    ],
  },
  {
    id: 3,
    title: 'From DNA to Protein',
    shortTitle: 'DNA to Protein',
    competency: 'Explain how chromosomes, DNA and genes contribute to traits. Use a codon chart to translate mRNA.',
    topicTag: 'Transcription & Codons',
    accent: '#FFD23F',
    summary: 'Explore transcription and translation, build the gene-to-trait pathway, and check your understanding.',
    stepLabels: ['Explore', 'Activity', 'Check'],
    thinkPrompt: 'Share one insight about how a gene can influence a trait through a protein.',
    quiz: [
      {
        prompt: 'Structures in cells that contain tightly packaged DNA are called ____.',
        options: ['Chromosomes', 'Ribosomes', 'Codons', 'Amino acids'],
        answerIndex: 0,
        hint: 'Think of the structures inside the nucleus.',
        explanation: 'Chromosomes package DNA with proteins.',
      },
      {
        prompt: 'Specific sections of DNA that carry instructions for making a functional product are called ____.',
        options: ['Genes', 'Cells', 'Proteins', 'Nuclei'],
        answerIndex: 0,
        hint: 'One chromosome carries many of these sections.',
        explanation: 'Genes carry instructions for products such as proteins or functional RNA.',
      },
      {
        prompt: 'The four bases that store information in DNA are ____.',
        options: ['A, T, C and G', 'A, U, C and G', 'A, T, U and G', 'T, U, C and G'],
        answerIndex: 0,
        hint: 'Which set leaves out uracil?',
        explanation: 'DNA stores information in the order of its bases A, T, C, and G.',
      },
      {
        prompt: 'During ____, a gene’s DNA sequence is copied into messenger RNA.',
        options: ['Transcription', 'Translation', 'Replication', 'Folding'],
        answerIndex: 0,
        hint: 'Think of the step that makes a messenger copy.',
        explanation: 'Transcription uses a DNA template to make messenger RNA.',
      },
      {
        prompt: 'During translation, mRNA is read in groups of three bases called ____.',
        options: ['Codons', 'Genes', 'Chromosomes', 'Proteins'],
        answerIndex: 0,
        hint: 'Think of the groups you looked up in the chart.',
        explanation: 'Each codon specifies an amino acid or signals a stop.',
      },
    ],
  },
  {
    id: 4,
    title: 'DNA Replication Lab',
    shortTitle: 'Replication Lab',
    competency: 'Explain how DNA replication passes genetic instructions for traits to new cells.',
    topicTag: 'Unzip · Build · Seal',
    accent: '#22C58B',
    summary: 'Unzip DNA, build matching strands, and seal fragments, then apply how replication passes traits on.',
    stepLabels: ['Explore', 'Activity', 'Check'],
    thinkPrompt: 'How does accurate DNA replication pass genetic instructions to new cells?',
    quiz: [
      {
        prompt: 'What base pairs with thymine (T) in DNA?',
        options: ['Adenine (A)', 'Cytosine (C)', 'Guanine (G)', 'Thymine (T)'],
        answerIndex: 0,
        hint: 'Cytosine pairs with guanine. Which other base pairs with thymine?',
        explanation: 'Adenine pairs with thymine in DNA.',
      },
      {
        prompt: 'Which enzyme unwinds and unzips the DNA double helix at the replication fork?',
        options: ['DNA ligase', 'Helicase', 'Primase', 'Amylase'],
        answerIndex: 1,
        hint: 'Think of unzipping the hydrogen bonds between strands.',
        explanation: 'Helicase unwinds the double helix and breaks hydrogen bonds between paired bases.',
      },
      {
        prompt: 'What are Okazaki fragments?',
        options: [
          'Short RNA primers that start a new strand',
          'Short DNA sections built on the lagging strand',
          'Hydrogen bonds between A and T',
          'Enzymes that separate the two strands',
        ],
        answerIndex: 1,
        hint: 'Because DNA strands are antiparallel, one new strand is made in short pieces.',
        explanation: 'DNA polymerase only builds 5′→3′, so the lagging strand is made in short Okazaki fragments.',
      },
      {
        prompt: 'Why does DNA polymerase build in the 5′ to 3′ direction?',
        options: ['It adds bases only at the 5′ end', 'It can add nucleotides only at the 3′ end', 'Both templates run in the same direction', 'Ligase reverses the growing strand'],
        answerIndex: 1,
        hint: 'It can only add a new nucleotide to the 3′ end.',
        explanation: 'Adding each nucleotide to the growing 3′ end makes the new strand grow from 5′ to 3′.',
      },
      {
        prompt: 'What is the job of DNA ligase during the Seal stage?',
        options: [
          'Unwinds the helix',
          'Prevents tangling ahead of the fork',
          'Glues Okazaki fragments into a continuous strand',
          'Deletes old nucleotides',
        ],
        answerIndex: 2,
        hint: 'Think of molecular glue sealing the gaps.',
        explanation: 'DNA ligase seals the nicks between Okazaki fragments to form a continuous backbone.',
      },
      {
        prompt: 'Why is accurate DNA replication important for traits?',
        options: [
          'New cells receive the genetic instructions that contribute to traits',
          'Each new cell receives only half the genetic instructions',
          'Every new cell develops a different trait',
          'It prevents the environment from affecting traits',
        ],
        answerIndex: 0,
        hint: 'Think about what each new cell needs for growth and repair.',
        explanation: 'Copying DNA before division gives both cells the instructions carried by genes.',
      },
    ],
  },
  {
    id: 5,
    title: 'Types of Point Mutations',
    shortTitle: 'Mutation Makers',
    competency: 'Differentiate substitution, insertion, and deletion by modeling changes on a short DNA sequence.',
    topicTag: 'Point Mutations',
    accent: '#FF4FA3',
    summary: 'Explore point mutations on A T C G G A, identify sequence edits, and check your understanding.',
    stepLabels: ['Explore', 'Activity', 'Check'],
    thinkPrompt: 'Which changes affected the number of bases? Explain why even a single change can matter.',
    quiz: [
      {
        prompt: 'A mutation is a change in the...',
        options: ['Size of the cell', 'DNA or chromosome', 'Number of cells', 'Color of the DNA'],
        answerIndex: 1,
        hint: 'Mutations alter the genetic code itself.',
        explanation: 'A mutation is any change in the DNA sequence or in the structure/number of chromosomes.',
      },
      {
        prompt: 'A T C G G A changes to A T G G G A. What type of mutation is this?',
        options: ['Insertion', 'Deletion', 'Substitution', 'Transcription'],
        answerIndex: 2,
        hint: 'One letter was swapped, and the total stayed 6 bases.',
        explanation: 'Swapping one base for another without changing base count is a substitution.',
      },
      {
        prompt: 'A T C G G A changes to A T C A G G A. What type of mutation is this?',
        options: ['Insertion', 'Deletion', 'Substitution', 'Translation'],
        answerIndex: 0,
        hint: 'The base count increased from 6 to 7.',
        explanation: 'Adding an extra base into the sequence is an insertion.',
      },
      {
        prompt: 'A T C G G A changes to A T G G A. What type of mutation is this?',
        options: ['Insertion', 'Deletion', 'Substitution', 'Replication'],
        answerIndex: 1,
        hint: 'The base count dropped from 6 to 5.',
        explanation: 'Removing a base from the sequence is a deletion.',
      },
      {
        prompt: 'Which type of point mutation does NOT change the total number of bases?',
        options: ['Insertion', 'Substitution', 'Deletion', 'Frameshift'],
        answerIndex: 1,
        hint: 'Swapping 1 base for 1 base keeps the length equal.',
        explanation: 'A substitution replaces one base with another. The total number of bases stays the same.',
      },
    ],
  },
  {
    id: 6,
    title: 'Chromosomal Mutations & Causes',
    shortTitle: 'Chromosomes & Causes',
    competency: 'Compare chromosomal segment changes and identify radiation, chemical, infectious, and copying-error causes.',
    topicTag: 'Card Sort & Mutagens',
    accent: '#2FA8FF',
    summary: 'Sort four chromosome changes, classify mutagen causes, and check your understanding.',
    stepLabels: ['Explore', 'Activity', 'Check'],
    thinkPrompt: 'What can you do at home or at school to protect your DNA?',
    quiz: [
      {
        prompt: 'Which term means a change in DNA or a chromosome?',
        options: ['Mutation', 'Digestion', 'Respiration', 'Growth'],
        answerIndex: 0,
        hint: 'Think of the changes you sorted in the lab.',
        explanation: 'A mutation is a change in DNA or chromosomes.',
      },
      {
        prompt: 'Too much exposure to sunlight is an example of which cause?',
        options: ['Chemical', 'Radiation', 'Infectious agent', 'Copying error'],
        answerIndex: 1,
        hint: 'Think about the energy carried by ultraviolet rays.',
        explanation: 'Ultraviolet radiation in sunlight can damage DNA.',
      },
      {
        prompt: 'A virus adds its genetic material to a cell’s DNA. What is the cause?',
        options: ['Radiation', 'Chemical', 'Infectious agent', 'Inherited trait'],
        answerIndex: 2,
        hint: 'Which category includes viruses?',
        explanation: 'Some viruses are infectious agents that can disrupt genes.',
      },
      {
        prompt: 'A wrong base is added while DNA is being copied. What causes this mutation?',
        options: ['Radiation', 'Copying error', 'Translation', 'Chemical'],
        answerIndex: 1,
        hint: 'Think about the step in replication when the mistake happened.',
        explanation: 'A copying error can become a mutation if it goes uncorrected.',
      },
      {
        prompt: 'Which helps protect your DNA?',
        options: [
          'Staying out in the noon sun for a long time',
          'Inhaling smoke',
          'Using sun protection',
          'Handling chemicals without gloves',
        ],
        answerIndex: 2,
        hint: 'Which action reduces exposure to harmful rays?',
        explanation: 'Using sun protection helps reduce exposure to ultraviolet radiation.',
      },
    ],
  },
  {
    id: 7,
    title: 'Beneficial Effects of Mutations',
    shortTitle: 'Beneficial mutations',
    competency: 'Explain how DNA changes produce beneficial traits depending on the environment using real-life cases.',
    topicTag: 'Adaptation & Wobble',
    accent: '#FFD23F',
    summary: 'Test codons in the Wobble Lab, compare real-life environments, and check your understanding.',
    stepLabels: ['Explore', 'Activity', 'Check'],
    thinkPrompt: 'Can a mutation that helps an organism survive today become neutral or unhelpful if the environment changes?',
    quiz: [
      {
        prompt: 'What makes a DNA mutation "beneficial"?',
        options: [
          'It happens on purpose whenever an organism wishes to adapt',
          'It never causes any trade-offs in any environment',
          'It improves survival, reproduction, or adaptation in a specific environment',
          'It stops all future changes in DNA',
        ],
        answerIndex: 2,
        hint: 'Mutations happen randomly; natural selection filters what helps in a given setting.',
        explanation: 'A mutation is beneficial when it improves survival or reproduction in a specific environment.',
      },
      {
        prompt: 'How does lactase persistence benefit certain human populations?',
        options: [
          'It blocks HIV from entering immune cells',
          'It lets adults digest lactose in milk as a reliable food source',
          'It allows bacteria to break down synthetic nylon',
          'It prevents malaria parasites from infecting blood cells',
        ],
        answerIndex: 1,
        hint: 'Think of dairy herding communities.',
        explanation: 'Lactase persistence allows adults to keep producing lactase and digest milk nutrients.',
      },
      {
        prompt: 'Why is sickle cell trait (one mutated copy) advantageous in regions where malaria is common?',
        options: [
          'It gives complete immunity to all bacteria and viruses',
          'Carrying one mutated copy helps protect against severe malaria',
          'It increases speed and muscle strength',
          'It guarantees that no offspring inherit a genetic variant',
        ],
        answerIndex: 1,
        hint: 'One copy protects against severe malaria, while two copies cause sickle cell disease.',
        explanation: 'In high-malaria regions, carriers of one mutated hemoglobin copy gain strong protection against severe malaria.',
      },
      {
        prompt: 'How does the CCR5-delta32 deletion increase resistance to common HIV strains?',
        options: [
          'It speeds up white blood cell division',
          'It breaks down viral DNA in the stomach',
          'It alters a cell-surface receptor so the virus has trouble entering immune cells',
          'It turns milk sugar into extra energy',
        ],
        answerIndex: 2,
        hint: 'HIV relies on a specific doorway (receptor) on immune cells.',
        explanation: 'CCR5-delta32 changes the immune-cell surface receptor, making it difficult for common HIV strains to enter.',
      },
      {
        prompt: 'What do nylon-eating bacteria demonstrate about beneficial mutations?',
        options: [
          'Mutations only happen in wild animals, never in microbes',
          'A trait is always helpful regardless of surroundings',
          'Organisms can gain survival advantages in brand-new, human-made environments',
          'Beneficial mutations remove all genetic variation',
        ],
        answerIndex: 2,
        hint: 'Synthetic nylon did not exist until the 20th century!',
        explanation: 'Enzymes that break down nylon byproducts can help bacteria use a new food source.',
      },
    ],
  },
  {
    id: 8,
    title: 'Harmful & Neutral Effects',
    shortTitle: 'Mutation effects',
    competency: 'Model how DNA changes affect proteins and organisms, and classify effects as neutral or harmful.',
    topicTag: 'DNA → Organism Lab',
    accent: '#22C58B',
    summary: 'Explore the 4-gene organism simulator, classify harmful vs. neutral effects, and earn all badges.',
    stepLabels: ['Explore', 'Activity', 'Check'],
    thinkPrompt: 'What evidence tells you whether a mutation is harmful or neutral in its environment?',
    quiz: [
      {
        prompt: 'Which condition causes thick, sticky mucus in the lungs and blocked digestive ducts?',
        options: ['Sickle cell anemia', 'Cystic fibrosis', 'Color blindness', 'A silent mutation'],
        answerIndex: 1,
        hint: 'Think of the CFTR membrane channel gene.',
        explanation: 'Cystic fibrosis disrupts CFTR chloride transport across cell membranes, leading to thick mucus buildup.',
      },
      {
        prompt: 'What change to red blood cells happens in sickle cell anemia (HBB mutation)?',
        options: [
          'They become larger and rounder',
          'They lose their hemoglobin',
          'They become rigid and crescent-shaped',
          'They become transparent',
        ],
        answerIndex: 2,
        hint: 'Look at the shape of sickled cells in the HBB vessel animation.',
        explanation: 'Altered hemoglobin makes red blood cells stiff and crescent-shaped, obstructing blood flow and causing fatigue/pain.',
      },
      {
        prompt: 'How can mutations in genes like TP53 contribute to cancer?',
        options: [
          'They stop all cells from ever dividing',
          'They can disrupt genes that control cell division or repair DNA',
          'They always improve cell function',
          'They change every cell in the body',
        ],
        answerIndex: 1,
        hint: 'TP53 normally acts as the brake on damaged cell division.',
        explanation: 'Disrupting cell-cycle and DNA-repair control genes allows damaged cells to divide uncontrollably into tumors.',
      },
      {
        prompt: 'Why might a silent base substitution have NO noticeable effect on a protein?',
        options: [
          'It removes the gene from DNA',
          'It changes a DNA codon without changing the amino acid added to the protein',
          'It stops DNA replication permanently',
          'It always changes the protein’s shape',
        ],
        answerIndex: 1,
        hint: 'Check the Codon Chart—several codons code for the exact same amino acid!',
        explanation: 'Because the genetic code has wobble redundancy, a base swap can still specify the exact same amino acid.',
      },
      {
        prompt: 'Which is an example of a usually NEUTRAL inherited variation?',
        options: [
          'A mutation causing uncontrolled tumor growth',
          'A mutation that blocks blood flow',
          'Free or attached earlobes',
          'A mutation blocking lung mucus clearance',
        ],
        answerIndex: 2,
        hint: 'Pick the variation that neither helps nor harms health or survival.',
        explanation: 'Free vs. attached earlobes (and many common coat/eye variations) have no impact on survival or health.',
      },
    ],
  },
];

/* ---------- Session 6 Datasets ---------- */
export interface ChromoCard {
  id: string;
  normal: string[];
  mutated: string[];
  type: ChromosomalMutationType;
  clue: string;
  explanation: string;
}

export const CHROMO_CARDS: ChromoCard[] = [
  {
    id: 'c1',
    normal: ['A', 'B', 'C', 'D', 'E', 'F'],
    mutated: ['A', 'B', 'D', 'E', 'F'],
    type: 'deletion',
    clue: 'Compare every letter block from left to right. Is one missing?',
    explanation: 'Segment C was lost — that is a chromosomal Deletion (Missing).',
  },
  {
    id: 'c2',
    normal: ['A', 'B', 'C', 'D', 'E', 'F'],
    mutated: ['A', 'B', 'C', 'B', 'C', 'D', 'E', 'F'],
    type: 'duplication',
    clue: 'Look at the length — did a chunk repeat itself?',
    explanation: 'Segments B-C appear twice — that is a Duplication (Repeated).',
  },
  {
    id: 'c3',
    normal: ['A', 'B', 'C', 'D', 'E', 'F'],
    mutated: ['A', 'D', 'C', 'B', 'E', 'F'],
    type: 'inversion',
    clue: 'All 6 blocks are still there, but check the order of B, C, and D!',
    explanation: 'Segment B-C-D flipped backwards to D-C-B — that is an Inversion (Reversed).',
  },
  {
    id: 'c4',
    normal: ['A', 'B', 'C', 'D', 'E', 'F'],
    mutated: ['A', 'B', 'C', 'X', 'Y', 'F'],
    type: 'translocation',
    clue: 'Notice blocks X and Y arrived from a completely different chromosome!',
    explanation: 'Segments X-Y moved here from another chromosome — that is a Translocation (Rearranged).',
  },
];

export type MutagenCause = 'radiation' | 'chemical' | 'infectious' | 'copying';

export interface MutagenScenario {
  id: string;
  scenario: string;
  cause: MutagenCause;
  protection: string;
  explanation: string;
}

export const MUTAGEN_SCENARIOS: MutagenScenario[] = [
  {
    id: 'copy',
    scenario: 'A mistake occurs while DNA is being copied.',
    cause: 'copying',
    protection: 'Cells can catch many of these mistakes through proofreading and repair.',
    explanation: 'A copying error can change a DNA sequence.',
  },
  {
    id: 'rays',
    scenario: 'A cell is exposed to certain harmful rays.',
    cause: 'radiation',
    protection: 'Use sun protection and seek shade.',
    explanation: 'Ultraviolet radiation from the sun can damage DNA.',
  },
  {
    id: 'substance',
    scenario: 'A cell encounters a substance that can cause mutations.',
    cause: 'chemical',
    protection: 'Avoid tobacco smoke.',
    explanation: 'Some chemicals, including substances in tobacco smoke, can damage DNA.',
  },
  {
    id: 'virus',
    scenario: 'Certain viruses interfere with normal cell processes.',
    cause: 'infectious',
    protection: 'Discuss ways to prevent infections with your teacher.',
    explanation: 'Viruses are infectious agents. Some can disrupt genetic material in cells.',
  },
];

/* ---------- Session 7 Real-Life Beneficial Mutation Cases ---------- */
export const BENEFICIAL_CASES = [
  {
    id: 'lactase',
    title: 'Lactase persistence',
    baseline: 'Lactase levels usually fall after childhood, making milk sugar harder to digest.',
    dnaChange: 'A regulatory change near the lactase gene keeps it active after childhood.',
    proteinTrait: 'Adults continue producing lactase, an enzyme that breaks down milk sugar.',
    settings: ['With dairy', 'No dairy'],
    outcomes: ['Milk provides an extra source of nutrients when adults can digest lactose.', 'Without dairy in the diet, digesting lactose offers little advantage.'],
    source: 'MedlinePlus Genetics · Lactose intolerance',
    url: 'https://medlineplus.gov/genetics/condition/lactose-intolerance/',
  },
  {
    id: 'sickle',
    title: 'Sickle cell trait',
    baseline: 'Two typical copies of the gene produce adult hemoglobin without the sickle variant.',
    dnaChange: 'In one copy of the hemoglobin gene, the coding DNA changes from GAG to GTG.',
    proteinTrait: 'Carriers make both typical and altered hemoglobin. Two sickle copies cause sickle cell disease.',
    settings: ['Malaria common', 'No malaria'],
    outcomes: ['One sickle copy helps protect against severe malaria. It does not prevent every infection.', 'Without malaria, the trait provides no malaria-related advantage.'],
    source: 'The Lancet · Sickle cell trait and malaria',
    url: 'https://pubmed.ncbi.nlm.nih.gov/11965279/',
  },
  {
    id: 'ccr5',
    title: 'CCR5-delta32',
    baseline: 'Functional CCR5 receptors provide an entry route for certain HIV strains.',
    dnaChange: 'A deletion removes 32 base pairs from the CCR5 gene.',
    proteinTrait: 'With two copies of the deletion, immune cells lack functional CCR5 receptors on their surface.',
    settings: ['HIV exposure', 'No exposure'],
    outcomes: ['HIV strains that use CCR5 have trouble entering these cells. Other strains can use different receptors.', 'Without exposure to these strains, blocking their entry offers no advantage here.'],
    source: 'NCBI Bookshelf · CCR5 genotype',
    url: 'https://www.ncbi.nlm.nih.gov/books/NBK279895/',
  },
  {
    id: 'nylon',
    title: 'Nylon byproducts',
    baseline: 'Without the relevant enzyme, the bacteria cannot use these byproducts as food.',
    dnaChange: 'Genetic variation can give bacteria enzymes that act on new substances.',
    proteinTrait: 'Some bacteria have enzymes that break down small byproducts of nylon production.',
    settings: ['Nylon waste', 'No nylon waste'],
    outcomes: ['These bacteria can use nylon byproducts as a food source where the byproducts accumulate.', 'Without these byproducts the enzymes offer no extra source of food.'],
    source: 'PubMed · Bacteria and nylon byproducts',
    url: 'https://pubmed.ncbi.nlm.nih.gov/36838338/',
  },
] as const;

/* ---------- Session 8 Four-Gene Live Organism Simulator ---------- */
export interface GeneScenario {
  id: GeneCaseId;
  name: string;
  normalDna: string;
  presets: [string, string][];
  normal: string;
  altered: string;
  reason: string;
}

// Illustrative coding fragments. Only the target triplet is editable.
export const GENE_SCENARIOS: GeneScenario[] = [
  {
    id: 'HBB',
    name: 'Sickle cell anemia',
    normalDna: 'ATGGAGGAGAAG',
    presets: [
      ['Silent', 'GAA'],
      ['Sickle cell', 'GTG'],
      ['Delete base', 'GG'],
    ],
    normal: 'Hemoglobin carries oxygen in flexible red blood cells.',
    altered:
      'Hemoglobin fibers stiffen cells into crescents. Blocked flow can cause pain and fatigue.',
    reason: 'Rigid cells obstruct blood flow.',
  },
  {
    id: 'CFTR',
    name: 'Cystic fibrosis',
    normalDna: 'ATGTTTGGTAAA',
    presets: [
      ['Silent', 'TTC'],
      ['Delete Phe', ''],
      ['Early stop', 'TAA'],
    ],
    normal: 'Chloride passes through a membrane channel, keeping mucus thin.',
    altered:
      'Reduced chloride transport leaves thick mucus in airways and can block digestive ducts.',
    reason: 'The channel fails to move enough chloride.',
  },
  {
    id: 'TP53',
    name: 'Cell division',
    normalDna: 'ATGCAGGCTAAA',
    presets: [
      ['Silent', 'CAA'],
      ['Early stop', 'TAG'],
      ['Swap base', 'CCG'],
    ],
    normal: 'The p53 protein can pause cell division while damaged DNA is repaired.',
    altered: 'The checkpoint fails. Damaged cells can keep dividing and may form a tumor.',
    reason: 'Damaged cells divide without a working checkpoint.',
  },
  {
    id: 'MC1R',
    name: 'Grassland coat color',
    normalDna: 'ATGGGTCCTAAA',
    presets: [
      ['Silent', 'GGC'],
      ['Sandy coat', 'AGT'],
      ['Early stop', 'TGA'],
    ],
    normal: 'Pigment gives this animal a brown coat in the grassland.',
    altered: 'Both coat shades give equal chances of survival and reproduction in this grassland.',
    reason: 'Both coat colors work equally well in this habitat.',
  },
];
