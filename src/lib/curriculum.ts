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
  stepLabels: [string, string, string, string];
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
    summary: 'Assemble the DNA puzzle, explore the 3D double helix studio, and label all 5 core DNA parts.',
    stepLabels: ['1 Puzzle', '2 3D Lab', '3 Label', '4 Check'],
    thinkPrompt: 'Why do you think DNA is shaped like a twisted ladder instead of a flat one?',
    quiz: [
      {
        prompt: 'What is the twisted ladder shape of the DNA molecule called?',
        options: ['Single straight chain', 'Double helix', 'Flat sheet', 'Protein coil'],
        answerIndex: 1,
        hint: 'Two strands twist around each other like a spiral staircase.',
        explanation: 'DNA forms a double helix, described by Watson and Crick in 1953 using X-ray images from Franklin and Wilkins.',
      },
      {
        prompt: 'Which parts alternate to form the sides (backbone) of the DNA ladder?',
        options: ['Bases and hydrogen bonds', 'Deoxyribose sugar and phosphate', 'Proteins and fats', 'Only nitrogenous bases'],
        answerIndex: 1,
        hint: 'Two parts alternate along each outer rail.',
        explanation: 'Alternating deoxyribose sugar and phosphate groups form the sugar-phosphate backbone.',
      },
      {
        prompt: 'Which part of DNA carries the genetic code using A, T, C, and G?',
        options: ['Phosphate group', 'Nitrogenous base', 'Hydrogen bond', 'Cell membrane'],
        answerIndex: 1,
        hint: 'These form the colored rungs of the ladder.',
        explanation: 'The order of nitrogenous bases (Adenine, Thymine, Cytosine, Guanine) stores the genetic code.',
      },
      {
        prompt: 'What holds the two paired bases together across each rung (2 between A–T, 3 between G–C)?',
        options: ['Hydrogen bonds', 'Phosphate links', 'Sugar rings', 'Cell walls'],
        answerIndex: 0,
        hint: 'They are weak individually, allowing DNA to unzip for copying.',
        explanation: 'Weak hydrogen bonds hold paired bases together—2 between A and T, and 3 between G and C.',
      },
      {
        prompt: 'What is one sugar, one phosphate, and one nitrogenous base together called?',
        options: ['Chromosome', 'Nucleotide', 'Codon', 'Enzyme'],
        answerIndex: 1,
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
    summary: 'Play Reyal or DNAtotoo, zoom from a living cell down to a single gene, and build the Ladder of Life.',
    stepLabels: ['1 Hook', '2 Zoom Lab', '3 Ladder', '4 Check'],
    thinkPrompt: 'How does packaging 6 feet of DNA into 46 chromosomes help protect our genetic instructions?',
    quiz: [
      {
        prompt: 'What is the correct order of genetic organization from LARGEST to SMALLEST?',
        options: [
          'Gene → DNA → Chromosome → Nucleus → Cell',
          'Cell → Nucleus → Chromosome → DNA → Gene',
          'Nucleus → Cell → DNA → Gene → Chromosome',
          'Cell → Chromosome → Nucleus → Gene → DNA',
        ],
        answerIndex: 1,
        hint: 'Start with the whole living unit and zoom inward to the shortest DNA segment.',
        explanation: 'From largest to smallest: Cell → Nucleus → Chromosome → DNA → Gene.',
      },
      {
        prompt: 'A segment of DNA that carries the instructions for a specific trait or protein is called a...',
        options: ['Cell', 'Nucleus', 'Gene', 'Ribosome'],
        answerIndex: 2,
        hint: 'Each chromosome holds hundreds to thousands of these.',
        explanation: 'A gene is a specific segment of DNA with instructions for making a protein that affects a trait.',
      },
      {
        prompt: 'How many chromosomes are typically found in a human body cell?',
        options: ['23 total', '46 arranged in 23 pairs', '92 arranged in 46 pairs', '12 total'],
        answerIndex: 1,
        hint: 'One set of 23 comes from the mother and one set of 23 from the father.',
        explanation: 'Human body cells have 46 chromosomes (23 pairs): 22 pairs of autosomes plus XX or XY.',
      },
      {
        prompt: 'Which compartment inside plant and animal cells stores and protects chromosomes?',
        options: ['Cell wall', 'Nucleus', 'Cytoplasm only', 'Vacuole'],
        answerIndex: 1,
        hint: 'Think of the cell’s control center.',
        explanation: 'The nucleus protects the chromosomes inside the cell.',
      },
      {
        prompt: 'Which structure is a tightly coiled package of DNA and protein that holds many genes?',
        options: ['Chromosome', 'Phosphate', 'Hydrogen bond', 'Triplet'],
        answerIndex: 0,
        hint: 'Without this packaging, 6 feet of DNA could not fit inside one cell.',
        explanation: 'Chromosomes compactly package DNA and protein so it fits safely inside the nucleus.',
      },
    ],
  },
  {
    id: 3,
    title: 'From DNA to Protein',
    shortTitle: 'DNA to Protein',
    competency: 'Use a DNA sequence simulation to determine mRNA and amino acid sequences with a codon chart.',
    topicTag: 'Transcription & Codons',
    accent: '#FFD23F',
    summary: 'Trace DNA to visible traits, run the ribosome pipeline, and test how 1 base change alters a protein.',
    stepLabels: ['1 Pathway', '2 Ribosome', '3 Mutate', '4 Check'],
    thinkPrompt: 'Why does DNA usually affect a visible trait through proteins rather than directly?',
    quiz: [
      {
        prompt: 'During which process is a gene’s DNA sequence copied into messenger RNA (mRNA)?',
        options: ['Translation', 'Transcription', 'Replication', 'Digestion'],
        answerIndex: 1,
        hint: 'Think of copying a script into a messenger note.',
        explanation: 'During transcription, DNA is copied into mRNA (A→U, T→A, C→G, G→C).',
      },
      {
        prompt: 'During translation, mRNA is read in groups of three bases called...',
        options: ['Chromosomes', 'Codons', 'Nucleotides', 'Backbones'],
        answerIndex: 1,
        hint: 'For example: AUG | GCU | GAA.',
        explanation: 'Groups of three mRNA bases are called codons, and each specifies an amino acid or stop signal.',
      },
      {
        prompt: 'A DNA template strand reads T-A-C. What is the matching mRNA codon?',
        options: ['A-T-G', 'A-U-G', 'U-A-C', 'G-C-A'],
        answerIndex: 1,
        hint: 'In mRNA, Adenine pairs with Uracil (U) instead of Thymine (T).',
        explanation: 'Template T→A, A→U, C→G gives AUG (Methionine, the START codon).',
      },
      {
        prompt: 'Which pathway correctly summarizes how genetic information leads to a trait?',
        options: [
          'Protein → mRNA → DNA → Gene → Trait',
          'Chromosome → DNA → Gene → mRNA → Protein → Effect on a trait',
          'Trait → Gene → Chromosome → mRNA',
          'mRNA → Chromosome → Protein → DNA',
        ],
        answerIndex: 1,
        hint: 'Start from where DNA is packaged and end with the visible effect.',
        explanation: 'Information flows: Chromosome → DNA → gene → mRNA → protein → effect on a trait.',
      },
      {
        prompt: 'What can happen when one DNA base in a gene changes?',
        options: [
          'It always destroys the entire cell immediately',
          'It may alter an amino acid and trait, or have no visible effect',
          'It turns DNA into a fat molecule',
          'It stops all traits from being inherited',
        ],
        answerIndex: 1,
        hint: 'Remember what you saw when testing single-base changes in the simulation.',
        explanation: 'A single-base change may alter the amino acid and trait, or stay silent with no visible effect.',
      },
    ],
  },
  {
    id: 4,
    title: 'DNA Replication Lab',
    shortTitle: 'Replication Lab',
    competency: 'Explain how DNA replication copies genetic information through Unzip, Build, and Seal.',
    topicTag: 'Unzip · Build · Seal',
    accent: '#22C58B',
    summary: 'Take the prediction poll, dock all 5 replication enzymes on the fork, and build 5′→3′ daughter strands.',
    stepLabels: ['1 Poll', '2 Fork Lab', '3 Build', '4 Check'],
    thinkPrompt: 'Why is semi-conservative replication essential before a cell divides for growth and repair?',
    quiz: [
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
          'Broken chromosomes caused by sunlight',
          'Short DNA sections built on the lagging strand',
          'Hydrogen bonds between A and T',
          'RNA ribosomes outside the nucleus',
        ],
        answerIndex: 1,
        hint: 'Because DNA strands are antiparallel, one new strand is made in short pieces.',
        explanation: 'DNA polymerase only builds 5′→3′, so the lagging strand is made in short Okazaki fragments.',
      },
      {
        prompt: 'In which direction does DNA polymerase add new nucleotides to a growing strand?',
        options: ['3′ to 5′ only', '5′ to 3′ only', 'Randomly from the middle', 'Sideways across rungs'],
        answerIndex: 1,
        hint: 'It can only add a new nucleotide to the 3′ end.',
        explanation: 'DNA polymerase adds nucleotides exclusively in the 5′ to 3′ direction.',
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
        prompt: 'What is the final result of semi-conservative DNA replication?',
        options: [
          'Two DNA molecules, each with one original strand and one newly made strand',
          'One molecule with two old strands and one with two brand-new strands',
          'A single strand of RNA',
          'Half as many chromosomes',
        ],
        answerIndex: 0,
        hint: 'Semi-conservative means each copy keeps half of the original.',
        explanation: 'Each identical daughter DNA molecule keeps one original template strand and one new strand.',
      },
      {
        prompt: 'During DNA replication, which nitrogenous base pairs with Thymine (T), and why must copying be accurate?',
        options: [
          'Guanine (G); so cells randomly change traits every division',
          'Adenine (A); so new cells inherit accurate genetic instructions for traits',
          'Cytosine (C); so chromosomes disappear',
          'Uracil (U); so DNA turns into lipid',
        ],
        answerIndex: 1,
        hint: 'Remember A–T base pairing and why growing bodies need exact copies of DNA.',
        explanation: 'Adenine (A) always pairs with Thymine (T), ensuring daughter cells receive accurate instructions for traits.',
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
    summary: 'Spot word-code changes, mutate A T C G G A into 3 copies, and reflect on Sickle Cell GAG → GTG.',
    stepLabels: ['1 Word Game', '2 Builder', '3 Scientist', '4 Check'],
    thinkPrompt: 'In sickle cell anemia, changing just one letter (GAG → GTG) reshapes red blood cells. Why do tiny DNA edits matter?',
    quiz: [
      {
        prompt: 'A mutation is a change in the...',
        options: ['Size of the cell', 'DNA sequence or chromosome', 'Number of lungs', 'Color of the microscope'],
        answerIndex: 1,
        hint: 'Mutations alter the genetic code itself.',
        explanation: 'A mutation is any change in the DNA sequence or in the structure/number of chromosomes.',
      },
      {
        prompt: 'A T C G G A changes to A T G G G A (C swapped for G). What type of mutation is this?',
        options: ['Insertion', 'Deletion', 'Substitution', 'Replication'],
        answerIndex: 2,
        hint: 'One letter was swapped, and the total stayed 6 bases.',
        explanation: 'Swapping one base for another without changing base count is a substitution.',
      },
      {
        prompt: 'A T C G G A changes to A T C A G G A (an extra A is added). What type of mutation is this?',
        options: ['Insertion', 'Deletion', 'Substitution', 'Replication'],
        answerIndex: 0,
        hint: 'The base count increased from 6 to 7.',
        explanation: 'Adding an extra base into the sequence is an insertion.',
      },
      {
        prompt: 'A T C G G A changes to A T G G A (the C is removed). What type of mutation is this?',
        options: ['Insertion', 'Deletion', 'Substitution', 'Transcription'],
        answerIndex: 1,
        hint: 'The base count dropped from 6 to 5.',
        explanation: 'Removing a base from the sequence is a deletion.',
      },
      {
        prompt: 'Which type of point mutation does NOT change the total number of bases?',
        options: ['Insertion', 'Substitution', 'Deletion', 'Frameshift'],
        answerIndex: 1,
        hint: 'Swapping 1 base for 1 base keeps the length equal.',
        explanation: 'Substitution keeps the exact same number of bases, while insertion and deletion shift the reading frame.',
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
    summary: 'Beat the 5-second pattern memory test, sort G-banded chromosomes, and classify the 4 mutagen causes.',
    stepLabels: ['1 Memory', '2 Card Sort', '3 Causes', '4 Check'],
    thinkPrompt: 'What everyday habits at home or school help protect your cells’ DNA from mutagens?',
    quiz: [
      {
        prompt: 'Which term describes a change in a DNA sequence or chromosome structure?',
        options: ['Photosynthesis', 'Mutation', 'Osmosis', 'Digestion'],
        answerIndex: 1,
        hint: 'It is the core topic connecting point and chromosomal changes.',
        explanation: 'A mutation is any change in the DNA sequence or in the structure or number of chromosomes.',
      },
      {
        prompt: 'When a chromosome segment is flipped backwards (A-B-C-D-E → A-D-C-B-E), it is called...',
        options: ['Deletion', 'Duplication', 'Inversion', 'Translocation'],
        answerIndex: 2,
        hint: 'Think of reversing or inverting a section.',
        explanation: 'Inversion happens when a chromosome segment breaks off, reverses direction, and reattaches.',
      },
      {
        prompt: 'Too much unprotected exposure to ultraviolet (UV) rays from sunlight is an example of...',
        options: ['Chemical mutagen', 'Radiation', 'Infectious agent', 'Copying error'],
        answerIndex: 1,
        hint: 'Sunlight UV and X-rays are forms of energy waves.',
        explanation: 'UV rays and X-rays are radiation mutagens that can damage DNA.',
      },
      {
        prompt: 'A virus inserts its genetic material into a host cell’s DNA and disrupts a gene. What is the cause?',
        options: ['Radiation', 'Chemical', 'Infectious agent', 'Copying error'],
        answerIndex: 2,
        hint: 'Viruses like HPV and Hepatitis B are biological germs.',
        explanation: 'Certain viruses act as infectious agents that can disrupt host DNA.',
      },
      {
        prompt: 'A wrong base is accidentally added while a cell copies its DNA before dividing. What caused this?',
        options: ['Radiation', 'Copying error', 'Chemical solvent', 'Translocation'],
        answerIndex: 1,
        hint: 'Even without outside mutagens, DNA replication can occasionally make typos.',
        explanation: 'Spontaneous mistakes during DNA replication are called copying errors.',
      },
      {
        prompt: 'Which habit helps protect your DNA from environmental mutagens?',
        options: [
          'Staying long under noon sun without protection',
          'Inhaling tobacco smoke',
          'Using sun protection and avoiding cigarette smoke',
          'Handling industrial solvents with bare hands',
        ],
        answerIndex: 2,
        hint: 'Choose the option that lowers UV and chemical exposure.',
        explanation: 'Sunscreen/shade, avoiding tobacco smoke, and safe chemical handling reduce DNA damage.',
      },
    ],
  },
  {
    id: 7,
    title: 'Beneficial Effects of Mutations',
    shortTitle: 'Beneficial & Context',
    competency: 'Explain how DNA changes produce beneficial traits depending on the environment using real-life cases.',
    topicTag: 'Adaptation & Wobble',
    accent: '#FFD23F',
    summary: 'Test the claim "All mutations are harmful", compare Wobble codons, and flip real-life environments.',
    stepLabels: ['1 Claim', '2 Wobble', '3 Cases', '4 Check'],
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
          'It doubles lung capacity',
          'It prevents any genes from being inherited',
        ],
        answerIndex: 1,
        hint: 'One copy protects against severe malaria, while two copies cause sickle cell disease.',
        explanation: 'In high-malaria regions, carriers of one mutated hemoglobin copy gain strong protection against severe malaria.',
      },
      {
        prompt: 'How does the CCR5-delta32 deletion increase resistance to common HIV strains?',
        options: [
          'It speeds up red blood cell division',
          'It breaks down viral DNA in the stomach',
          'It alters a cell-surface receptor so the virus has trouble entering immune cells',
          'It converts milk sugar into energy',
        ],
        answerIndex: 2,
        hint: 'HIV relies on a specific doorway (receptor) on immune cells.',
        explanation: 'CCR5-delta32 changes the immune-cell surface receptor, making it difficult for common HIV strains to enter.',
      },
      {
        prompt: 'What do nylon-eating bacteria demonstrate about beneficial mutations?',
        options: [
          'Mutations only happen in large animals, never in microbes',
          'A trait is always helpful regardless of surroundings',
          'Organisms can gain survival advantages in brand-new, human-made environments',
          'Beneficial mutations remove all genetic variation',
        ],
        answerIndex: 2,
        hint: 'Synthetic nylon did not exist until the 20th century!',
        explanation: 'Bacteria evolved nylonase activity after synthetic nylon appeared, proving adaptation works even in human-made niches.',
      },
    ],
  },
  {
    id: 8,
    title: 'Harmful & Neutral Effects',
    shortTitle: '4-Gene Live Lab',
    competency: 'Model how DNA changes affect proteins and organisms, and classify effects as neutral or harmful.',
    topicTag: 'DNA → Organism Lab',
    accent: '#22C58B',
    summary: 'Crack the 3-clue mystery, run the live 4-gene organism lab (HBB, CFTR, TP53, MC1R), and earn all badges.',
    stepLabels: ['1 Mystery', '2 4-Gene Lab', '3 Classify', '4 Check'],
    thinkPrompt: 'Why are neutral mutations the most common outcome of DNA changes in living organisms?',
    quiz: [
      {
        prompt: 'Which condition results when a mutation disrupts membrane transport, causing thick sticky mucus in the lungs?',
        options: ['Sickle cell anemia', 'Cystic fibrosis', 'Free earlobes', 'Silent wobble mutation'],
        answerIndex: 1,
        hint: 'Think of the CFTR membrane channel gene.',
        explanation: 'Cystic fibrosis disrupts CFTR chloride transport across cell membranes, leading to thick mucus buildup.',
      },
      {
        prompt: 'What change to red blood cells happens in sickle cell anemia (HBB mutation)?',
        options: [
          'They become larger and softer',
          'They turn completely transparent',
          'They become rigid and crescent-shaped and can block blood flow',
          'They lose their nucleus twice',
        ],
        answerIndex: 2,
        hint: 'Look at the shape of sickled cells in the HBB vessel animation.',
        explanation: 'Altered hemoglobin makes red blood cells stiff and crescent-shaped, obstructing blood flow and causing fatigue/pain.',
      },
      {
        prompt: 'How can mutations in genes like TP53 contribute to cancer?',
        options: [
          'They stop all cells from ever dividing',
          'They disrupt genes that control cell division and DNA repair, allowing unchecked tumor growth',
          'They always improve protein folding',
          'They change earlobe shape',
        ],
        answerIndex: 1,
        hint: 'TP53 normally acts as the brake on damaged cell division.',
        explanation: 'Disrupting cell-cycle and DNA-repair control genes allows damaged cells to divide uncontrollably into tumors.',
      },
      {
        prompt: 'Why might a silent base substitution have NO noticeable effect on a protein?',
        options: [
          'It deletes the entire chromosome',
          'It changes a DNA codon without changing the amino acid added to the protein',
          'It stops DNA replication permanently',
          'It forces the protein to fold inside-out',
        ],
        answerIndex: 1,
        hint: 'Check the Codon Chart—several codons code for the exact same amino acid!',
        explanation: 'Because the genetic code has wobble redundancy, a base swap can still specify the exact same amino acid.',
      },
      {
        prompt: 'Which is an example of a usually NEUTRAL inherited variation?',
        options: [
          'A mutation causing uncontrolled tumor growth',
          'A mutation causing crescent-shaped red blood cells',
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
    id: 'm1',
    scenario: 'Long exposure to strong noon ultraviolet (UV) sunlight without shade or sunscreen.',
    cause: 'radiation',
    protection: 'Use sunscreen, wear hats/sleeves, and seek shade at peak noon sun.',
    explanation: 'UV light is radiation that can fuse adjacent DNA bases.',
  },
  {
    id: 'm2',
    scenario: 'Inhaling toxic chemicals in cigarette and tobacco smoke.',
    cause: 'chemical',
    protection: 'Avoid smoking and stay away from secondhand tobacco smoke.',
    explanation: 'Tobacco smoke contains chemical mutagens that directly react with DNA.',
  },
  {
    id: 'm3',
    scenario: 'Human papillomavirus (HPV) inserts viral genetic material into a host cell’s DNA.',
    cause: 'infectious',
    protection: 'Practice preventive healthcare and vaccination when recommended.',
    explanation: 'Viruses like HPV and Hepatitis B are infectious agents that can disrupt host genes.',
  },
  {
    id: 'm4',
    scenario: 'DNA polymerase accidentally pairs the wrong nucleotide while copying DNA before cell division.',
    cause: 'copying',
    protection: 'Cells rely on built-in DNA proofreading and repair enzymes.',
    explanation: 'Spontaneous mistakes during replication are copying errors.',
  },
  {
    id: 'm5',
    scenario: 'Repeated medical X-rays taken without protective lead shielding.',
    cause: 'radiation',
    protection: 'Use lead aprons and follow medical safety limits for X-rays.',
    explanation: 'X-rays are high-energy ionizing radiation capable of breaking DNA strands.',
  },
  {
    id: 'm6',
    scenario: 'Handling industrial benzene solvents with bare hands and no ventilation.',
    cause: 'chemical',
    protection: 'Wear protective gloves and work in well-ventilated spaces.',
    explanation: 'Benzene is a well-known chemical mutagen.',
  },
];

/* ---------- Session 7 Real-Life Beneficial Mutation Cases ---------- */
export interface BeneficialCase {
  id: string;
  title: string;
  organism: string;
  dnaChange: string;
  proteinTrait: string;
  envA: {
    name: string;
    verdict: 'Beneficial' | 'Neutral' | 'Costly';
    outcome: string;
    fitnessPct: number;
  };
  envB: {
    name: string;
    verdict: 'Beneficial' | 'Neutral' | 'Costly';
    outcome: string;
    fitnessPct: number;
  };
  secondarySource: string;
}

export const BENEFICIAL_CASES: BeneficialCase[] = [
  {
    id: 'lactase',
    title: 'Lactase Persistence',
    organism: 'Humans',
    dnaChange: 'Regulatory DNA base change near the LCT (lactase) gene keeps the gene switched ON after infancy.',
    proteinTrait: 'Adults keep making the lactase enzyme and can digest milk sugar (lactose) smoothly.',
    envA: {
      name: 'Dairy-Herding Diet',
      verdict: 'Beneficial',
      outcome: 'Provides a steady year-round source of calories, protein, calcium, and clean hydration.',
      fitnessPct: 92,
    },
    envB: {
      name: 'No Dairy in Diet',
      verdict: 'Neutral',
      outcome: 'Offers no survival edge where milk is absent; makes little difference to health.',
      fitnessPct: 54,
    },
    secondarySource: 'Grade 9 Science Lesson Log & Human Genetics Reference',
  },
  {
    id: 'sickle-trait',
    title: 'Sickle Cell Trait (1 Copy)',
    organism: 'Humans (HbAS Carriers)',
    dnaChange: 'Single base substitution (GAG → GTG) in one of the two hemoglobin (HBB) gene copies.',
    proteinTrait: 'Produces a mix of normal and altered hemoglobin; red blood cells resist malaria parasites.',
    envA: {
      name: 'High-Malaria Region',
      verdict: 'Beneficial',
      outcome: 'Carriers of one mutated copy gain strong protection against severe, life-threatening malaria.',
      fitnessPct: 88,
    },
    envB: {
      name: 'Malaria-Free Region',
      verdict: 'Costly',
      outcome: 'No malaria-fighting advantage, and inheriting two copies causes sickle cell disease.',
      fitnessPct: 45,
    },
    secondarySource: 'WHO / Molecular Biology & Evolution Summary',
  },
  {
    id: 'ccr5',
    title: 'CCR5-delta32 Mutation',
    organism: 'Humans',
    dnaChange: '32-base-pair deletion inside the CCR5 immune-receptor gene.',
    proteinTrait: 'Shortens a cell-surface doorway (receptor) on white blood cells so common HIV strains struggle to enter.',
    envA: {
      name: 'HIV Exposure Risk',
      verdict: 'Beneficial',
      outcome: 'Individuals with two copies show high resistance to common HIV-1 infection.',
      fitnessPct: 90,
    },
    envB: {
      name: 'No HIV Exposure',
      verdict: 'Neutral',
      outcome: 'Mostly neutral day-to-day, though it can slightly increase vulnerability to certain other viruses (e.g., West Nile).',
      fitnessPct: 52,
    },
    secondarySource: 'National Library of Medicine Genetics Reference',
  },
  {
    id: 'nylon',
    title: 'Nylon-Eating Bacteria',
    organism: 'Paenarthrobacter ureafaciens',
    dnaChange: 'Frameshift & point changes in plasmid genes created a new active enzyme (nylonase).',
    proteinTrait: 'Enables bacteria to break down synthetic nylon factory byproducts as food.',
    envA: {
      name: 'Nylon Factory Wastewater',
      verdict: 'Beneficial',
      outcome: 'Bacteria thrive on an abundant human-made food source that competitors cannot digest.',
      fitnessPct: 95,
    },
    envB: {
      name: 'Natural Forest Soil',
      verdict: 'Neutral',
      outcome: 'No synthetic nylon is present, so the nylonase enzyme gives no special benefit.',
      fitnessPct: 50,
    },
    secondarySource: 'Microbial Adaptation & Applied Biology Reports',
  },
];

/* ---------- Session 8 Four-Gene Live Organism Simulator ---------- */
export interface GenePreset {
  label: string;
  dna: string; // coding strand 5'->3'
  hint: string;
}

export interface GeneScenario {
  id: GeneCaseId;
  name: string;
  shortName: string;
  organFocus: string;
  normalDna: string; // 12-base coding strand (4 codons) so base 4..6 is target codon
  targetCodonRange: [number, number]; // 0-based inclusive indices of target codon
  normalProteinLabel: string;
  normalOrganismDesc: string;
  presets: GenePreset[];
  evaluate: (dna: string, protein: string[], impact: string) => {
    classification: 'Normal' | 'Neutral' | 'Harmful';
    proteinStatus: 'normal' | 'misfolded' | 'truncated' | 'altered-neutral';
    proteinSummary: string;
    organismSummary: string;
    correctReasonId: string;
  };
  reasonOptions: { id: string; label: string }[];
}

export const GENE_SCENARIOS: GeneScenario[] = [
  {
    id: 'HBB',
    name: 'Sickle Cell (HBB)',
    shortName: 'HBB · Blood',
    organFocus: 'Red blood cell shape & oxygen flow',
    normalDna: 'ATGGAGGAGAAG', // Met - Glu - Glu - Lys (target codon #2: GAG = Glu)
    targetCodonRange: [3, 5],
    normalProteinLabel: 'Normal Hemoglobin (Flexible Discs)',
    normalOrganismDesc: 'Smooth, flexible disc-shaped red blood cells glide easily through blood vessels.',
    presets: [
      { label: 'Silent swap (GAA)', dna: 'ATGGAAGAGAAG', hint: 'Changes GAG → GAA (still Glutamic acid!)' },
      { label: 'Sickle cell (GTG)', dna: 'ATGGTGGAGAAG', hint: 'Changes GAG → GTG (Glu → Val!)' },
      { label: 'Base deletion', dna: 'ATGGGAGAAG', hint: 'Deletes 1 base, causing a frameshift.' },
    ],
    reasonOptions: [
      { id: 'silent', label: 'The amino acid stayed the same (silent substitution), so hemoglobin still folds normally.' },
      { id: 'disrupted', label: 'Protein function was disrupted: altered hemoglobin makes red blood cells stiff and crescent-shaped.' },
      { id: 'harmless-trait', label: 'The trait variation does not reduce health or survival.' },
    ],
    evaluate(dna, protein, impact) {
      if (dna === 'ATGGAGGAGAAG') {
        return {
          classification: 'Normal',
          proteinStatus: 'normal',
          proteinSummary: 'Normal 3D hemoglobin folds properly and carries oxygen smoothly.',
          organismSummary: 'Flexible round red blood cells flow cleanly without blocking vessels.',
          correctReasonId: 'silent',
        };
      }
      if (impact === 'silent') {
        return {
          classification: 'Neutral',
          proteinStatus: 'normal',
          proteinSummary: `Still builds ${protein.join(' - ')} — exact same hemoglobin shape!`,
          organismSummary: 'Red blood cells remain flexible discs with healthy oxygen flow.',
          correctReasonId: 'silent',
        };
      }
      const isTrunc = impact === 'nonsense' || impact === 'frameshift';
      return {
        classification: 'Harmful',
        proteinStatus: isTrunc ? 'truncated' : 'misfolded',
        proteinSummary: isTrunc
          ? 'Truncated / frameshifted hemoglobin fails to assemble properly.'
          : `Glutamic acid changed (${protein[1] || '?'}), causing hemoglobin fibers to clump!`,
        organismSummary: 'Red blood cells turn rigid and crescent-shaped, clogging narrow vessels and reducing oxygen flow.',
        correctReasonId: 'disrupted',
      };
    },
  },
  {
    id: 'CFTR',
    name: 'Cystic Fibrosis (CFTR)',
    shortName: 'CFTR · Lungs',
    organFocus: 'Cell membrane chloride transport & mucus',
    normalDna: 'ATGTTTGGTAAA', // Met - Phe - Gly - Lys (target codon #2: TTT = Phe)
    targetCodonRange: [3, 5],
    normalProteinLabel: 'Open CFTR Chloride Channel',
    normalOrganismDesc: 'Membrane channels move chloride ions cleanly, keeping lung mucus thin and clear.',
    presets: [
      { label: 'Silent swap (TTC)', dna: 'ATGTTCGGTAAA', hint: 'Changes TTT → TTC (still Phenylalanine!)' },
      { label: 'Delete Phe (ΔF508)', dna: 'ATGGGTAAA', hint: 'Removes the Phe codon, misfolding the channel!' },
      { label: 'Early stop (TAA)', dna: 'ATGTAAGGTAAA', hint: 'Creates a premature STOP codon.' },
    ],
    reasonOptions: [
      { id: 'silent', label: 'The amino acid stayed the same (silent mutation), leaving the CFTR channel open.' },
      { id: 'disrupted', label: 'Protein function was disrupted: misfolded/missing CFTR blocks membrane transport and causes thick mucus.' },
      { id: 'harmless-trait', label: 'The color variation has no effect on health or survival.' },
    ],
    evaluate(dna, protein, impact) {
      if (dna === 'ATGTTTGGTAAA') {
        return {
          classification: 'Normal',
          proteinStatus: 'normal',
          proteinSummary: 'Normal CFTR channel sits in the cell membrane and transports ions smoothly.',
          organismSummary: 'Airways stay hydrated with thin, easy-to-clear mucus.',
          correctReasonId: 'silent',
        };
      }
      if (impact === 'silent') {
        return {
          classification: 'Neutral',
          proteinStatus: 'normal',
          proteinSummary: `Still codes for ${protein.join(' - ')} — CFTR channel remains open and functional.`,
          organismSummary: 'Chloride transport continues normally; airways stay clear.',
          correctReasonId: 'silent',
        };
      }
      return {
        classification: 'Harmful',
        proteinStatus: impact === 'nonsense' || impact === 'frameshift' ? 'truncated' : 'misfolded',
        proteinSummary: 'Altered CFTR protein misfolds and cannot open properly in the cell membrane.',
        organismSummary: 'Chloride transport stalls, causing thick, sticky mucus to clog airways and digestive ducts.',
        correctReasonId: 'disrupted',
      };
    },
  },
  {
    id: 'TP53',
    name: 'Cell Cycle (TP53)',
    shortName: 'TP53 · Cell Cycle',
    organFocus: 'Control of cell division & DNA repair',
    normalDna: 'ATGCAGGCTAAA', // Met - Gln - Ala - Lys (target codon #2: CAG = Gln)
    targetCodonRange: [3, 5],
    normalProteinLabel: 'Active p53 Tumor-Suppressor Brake',
    normalOrganismDesc: 'Checks damaged DNA and pauses cell division until repairs finish.',
    presets: [
      { label: 'Silent swap (CAA)', dna: 'ATGCAAGCTAAA', hint: 'Changes CAG → CAA (still Glutamine!)' },
      { label: 'Early stop (TAG)', dna: 'ATGTAGGCTAAA', hint: 'Changes CAG → TAG (early STOP breaks p53!)' },
      { label: 'Missense (CCG)', dna: 'ATGCCGGCTAAA', hint: 'Changes Gln → Pro, disabling DNA-binding domain.' },
    ],
    reasonOptions: [
      { id: 'silent', label: 'The amino acid stayed the same (silent mutation), so p53 still guards cell division.' },
      { id: 'disrupted', label: 'Cell-cycle control was disrupted: broken p53 lets damaged cells divide uncontrollably into tumors.' },
      { id: 'harmless-trait', label: 'It only changes harmless surface appearance with zero health impact.' },
    ],
    evaluate(dna, protein, impact) {
      if (dna === 'ATGCAGGCTAAA') {
        return {
          classification: 'Normal',
          proteinStatus: 'normal',
          proteinSummary: 'Functional p53 protein patrols the nucleus and triggers DNA repair.',
          organismSummary: 'Cells divide in a tidy, regulated monolayer with zero uncontrolled growth.',
          correctReasonId: 'silent',
        };
      }
      if (impact === 'silent') {
        return {
          classification: 'Neutral',
          proteinStatus: 'normal',
          proteinSummary: `Still builds ${protein.join(' - ')} — p53 checkpoint remains fully intact.`,
          organismSummary: 'Cell division stays carefully regulated and safe.',
          correctReasonId: 'silent',
        };
      }
      return {
        classification: 'Harmful',
        proteinStatus: impact === 'nonsense' || impact === 'frameshift' ? 'truncated' : 'misfolded',
        proteinSummary: 'Loss-of-function p53 protein can no longer pause division when DNA is damaged.',
        organismSummary: 'Damaged cells divide unchecked, piling into an irregular tumor mass.',
        correctReasonId: 'disrupted',
      };
    },
  },
  {
    id: 'MC1R',
    name: 'Coat Color (MC1R)',
    shortName: 'MC1R · Coat',
    organFocus: 'Fur pigment variation in a grassland habitat',
    normalDna: 'ATGGGTCCTAAA', // Met - Gly - Pro - Lys (target codon #2: GGT = Gly)
    targetCodonRange: [3, 5],
    normalProteinLabel: 'MC1R Pigment Receptor (Warm Tan Coat)',
    normalOrganismDesc: 'Healthy grassland mammal with standard tan coat pigment.',
    presets: [
      { label: 'Silent swap (GGC)', dna: 'ATGGGCCCTAAA', hint: 'Changes GGT → GGC (still Glycine — identical coat!)' },
      { label: 'Warm sandy coat (AGT)', dna: 'ATGAGTCCTAAA', hint: 'Alters pigment shade slightly — healthy & neutral in grassland!' },
      { label: 'Early stop (TGA)', dna: 'ATGTGACCTAAA', hint: 'Pale cream coat — still healthy unless predators shift.' },
    ],
    reasonOptions: [
      { id: 'silent', label: 'The amino acid stayed the same (silent mutation), so the pigment protein did not change.' },
      { id: 'disrupted', label: 'Essential cell survival protein broke and caused severe organ disease.' },
      { id: 'harmless-trait', label: 'The everyday coat-color variation does not reduce health or survival in this grassland habitat.' },
    ],
    evaluate(dna, protein, impact) {
      if (dna === 'ATGGGTCCTAAA') {
        return {
          classification: 'Normal',
          proteinStatus: 'normal',
          proteinSummary: 'Normal MC1R receptor produces standard warm tan fur pigment.',
          organismSummary: 'Healthy animal thriving in the grassland habitat.',
          correctReasonId: 'silent',
        };
      }
      if (impact === 'silent') {
        return {
          classification: 'Neutral',
          proteinStatus: 'normal',
          proteinSummary: `Still builds ${protein.join(' - ')} — exact same pigment receptor.`,
          organismSummary: 'No change in coat color or survival — completely neutral.',
          correctReasonId: 'silent',
        };
      }
      return {
        classification: 'Neutral',
        proteinStatus: 'altered-neutral',
        proteinSummary: 'Slightly shifts melanin pigment tone without harming organ health or cell function.',
        organismSummary: 'Animal shows a harmless golden-sand coat variation and stays equally healthy in the grassland (like free vs. attached earlobes in humans).',
        correctReasonId: 'harmless-trait',
      };
    },
  },
];
