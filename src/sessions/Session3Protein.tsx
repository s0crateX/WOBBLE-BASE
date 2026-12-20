import { useActivity, integer, stringValue, flag, optional } from '../hooks/useActivity';
import { LabModel } from '../components/LabModel';
import { GrowingTextarea } from '../components/GrowingTextarea';
import { useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, LockKeyhole, Save } from 'lucide-react';
import { LessonVoice, LessonTitle, VoiceSwitch } from '../components/LessonVoice';
import { describeEdit } from '../lib/wobble';
import { ZoomDiagram } from '../components/ZoomDiagram';
import { useGuidedCheck } from '../components/GuidedCheck';
import { useLessonVoice } from '../hooks/useLessonVoice';
import { playErrorSfx, playSuccessSfx, playTapSfx } from '../lib/audio';
import {
  CODON_TABLE,
  dnaTriplets,
  splitCodons,
  transcribeTemplate,
  translateMrna,
} from '../lib/genetics';
import { scrambled, shuffled } from '../lib/shuffle';
import type { SessionComponentProps } from './types';
import './anatomy.css';
import './organization.css';
import './protein.css';

const pathway = ['Chromosome', 'DNA', 'Gene', 'mRNA', 'Protein', 'Trait'];
const clues = [
  'Start with the structure that packages DNA.',
  'Which molecule is packed into a chromosome?',
  'Which section of DNA carries instructions for a product?',
  'What carries a copy of those instructions to a ribosome?',
  'What does an amino acid chain fold into?',
  'What observable feature can a protein influence?',
];
const traits = ['Flower color', 'Eye color', 'Hair type'];
const examples = [
  ['Pink', 'Pale pink'],
  ['Brown', 'Amber'],
  ['Curly', 'Wavy'],
];
const template = 'TACGGACTT';
const triplets = dnaTriplets(template);
const codons = splitCodons(transcribeTemplate(template));
const amino = codons.map((c) => CODON_TABLE[c].short);
const solutions = [...codons, ...amino];
const alternatives = [
  ['UAC', 'ATG', 'AUC'],
  ['GGA', 'CCA', 'CGU'],
  ['CUU', 'GAG', 'GUA'],
  ['Pro', 'Val', 'Trp'],
  ['Leu', 'Glu', 'Lys'],
  ['Gly', 'Arg', 'Asp'],
];
const swap = 'Choose a trait, then replace one DNA base to compare the two runs.';
const summary =
  'Proteins help traits develop. Several genes and the environment can influence the same trait.';

function challenge(i: number) {
  if (i < 3) return 'Which mRNA codon pairs with ' + triplets[i] + '?';
  return 'Which amino acid does ' + codons[i - 3] + ' specify? Use the codon chart.';
}

function TraitArt({ id, changed = false }: { id: number; changed?: boolean }) {
  return (
    <svg viewBox="0 0 100 76" aria-hidden="true">
      {id === 0 ? (
        <g transform="translate(50 38)">
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <g key={deg} transform={'rotate(' + deg + ')'}>
              <path
                d="M0 0C-40-30-2-42 0-31C9-43 36-25 0 0"
                fill={changed ? '#ffdbe7' : '#ff73aa'}
                stroke="#ad3269"
                strokeWidth="1.6"
              />
              <path d="M0-6V-22" stroke="#b83769" opacity=".5" strokeWidth="2" />
            </g>
          ))}
          <circle r="11" fill="#ffcd46" stroke="#953952" strokeWidth="2" />
          <circle r="5" fill="#f19027" />
        </g>
      ) : id === 1 ? (
        <g stroke="#392c53" strokeWidth="3">
          <path d="M6 39Q48-12 94 39Q48 88 6 39Z" fill="white" />
          <circle cx="50" cy="39" r="21" fill={changed ? '#edb447' : '#986344'} />
          <circle cx="50" cy="39" r="11" fill="#302548" />
          <circle cx="44" cy="32" r="5" stroke="none" fill="white" />
        </g>
      ) : (
        <g fill="none" strokeLinecap="round">
          {[26, 50, 74].map((x) => (
            <g key={x} transform={'translate(' + x + ' 9)'}>
              {['#432741', '#a35640'].map((c, i) => (
                <path
                  key={c}
                  d={changed ? 'M0 0Q-12 16 0 30T0 58' : 'M0 0Q-15 7 0 15T0 30T0 45T0 58'}
                  stroke={c}
                  strokeWidth={i ? 6 : 10}
                />
              ))}
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}

function Trail({ labels, count }: { labels: string[]; count: number }) {
  return (
    <ol className="protein-trail" aria-live="polite" aria-label="Your sequence">
      {labels.slice(0, count).map((l) => (
        <li key={l}>{l}</li>
      ))}
    </ol>
  );
}

function Results({ dna, trait, showArt }: { dna: string; trait: number; showArt: boolean }) {
  const rna = splitCodons(transcribeTemplate(dna));
  const lost = rna[0] !== 'AUG';
  const chain = lost ? [] : translateMrna(rna.join('')).proteinChain;
  const group = rna.findIndex((c, i) => c !== codons[i]);
  const changed = chain.join() !== amino.join();
  const rows = [
    ['DNA 3′\u00a0→\u00a05′', triplets.join(' '), dnaTriplets(dna).join(' ')],
    ['mRNA 5′\u00a0→\u00a03′', codons.join(' '), rna.join(' ')],
    ['Chain', amino.join(' · '), lost ? 'No start' : chain.join(' · ')],
  ];
  return (
    <>
      {group >= 0 && (
        <p className="lab-delta">
          Codon {group + 1} · {codons[group]} → {rna[group]}
          <br />
          {lost ? 'Start signal lost' : amino[group] + ' → ' + CODON_TABLE[rna[group]].short}
        </p>
      )}
      <table className="protein-results" aria-label="Recording table">
        <thead>
          <tr>
            <th>Run</th>
            <th>Original</th>
            <th>Changed</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, a, b]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>{a}</td>
              <td data-different={a !== b}>{b}</td>
            </tr>
          ))}
          <tr>
            <th scope="row">{traits[trait]}</th>
            {[false, changed].map((diff, i) => (
              <td key={i}>
                {showArt && <TraitArt id={trait} changed={diff} />}
                {examples[trait][Number(diff)]}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      <p className="protein-outcome">
        {lost
          ? 'The start codon is missing, so this chain cannot start here.'
          : chain.includes('STOP')
            ? 'A stop signal ends translation before the chain is complete.'
            : changed
              ? 'A different codon changed an amino acid.'
              : 'Different codons can specify the same amino acid. The chain stayed the same.'}{' '}
        This classroom model shows a trait change whenever the chain changes. Real traits can stay
        the same.
      </p>
    </>
  );
}

export function Session3Protein(props: SessionComponentProps) {
  const { session, narrationOn, onToggleNarration, onAddLabEntry, teacherUnlocked, onCheer } =
    props;
  const [step, setStep] = useState(0);
  const [trait, setTrait] = useActivity('trait', 0, integer(2));
  const [round, setRound] = useActivity('round', 0, integer(6));
  const [position, setPosition] = useActivity<number | null>(
    'position',
    null,
    optional(integer(8)),
  );
  const [replacement, setReplacement] = useActivity('replacement', '', stringValue);
  const [ran, setRan] = useActivity('ran', false, flag);
  const [saved, setSaved] = useActivity('saved', '', stringValue);
  const [linked, setLinked] = useActivity('linked', 0, integer(6));
  const [note, setNote] = useActivity('note', '', stringValue);
  const [tiles] = useState(() => scrambled(pathway));
  const [bases] = useState(() => shuffled(['A', 'C', 'G', 'T']));
  const [questions] = useState(() => {
    let last = -1;
    return solutions.map((correct, i) => {
      const choices = shuffled(alternatives[i]);
      last = shuffled([0, 1, 2, 3]).find((n) => n !== last)!;
      choices.splice(last, 0, correct);
      return choices;
    });
  });

  const voice = useLessonVoice(
    narrationOn,
    round < 6 ? challenge(round) : ran ? 'Compare your two runs.' : swap,
  );
  const guide = <LessonVoice voice={voice} on={narrationOn} />;
  const quiz = useGuidedCheck(
    props,
    voice,
    step,
    setStep,
    go,
    <details className="discussion text-left">
      <summary>Take-home assignment</summary>
      <p>
        Research a trait influenced by proteins. How does a gene’s DNA sequence contribute to this
        trait? How might a change in DNA affect it?
      </p>
    </details>,
  );

  const dna =
    position === null || !replacement
      ? template
      : template.slice(0, position) + replacement + template.slice(position + 1);
  const change =
    position === null
      ? ''
      : 'Base ' + (position + 1) + ' · ' + template[position] + ' → ' + replacement;
  const edit = describeEdit(dna);
  const recordKey = dna + trait;
  const recorded = saved === recordKey;
  const labPrompt =
    round < 6
      ? challenge(round)
      : ran
        ? 'Compare the two runs. What changed and what stayed the same?'
        : swap;
  const max = Math.max(
    props.checkpoint?.unlocked ?? 0,
    teacherUnlocked ? 2 : !recorded ? 0 : linked < 6 ? 1 : 2,
  );

  function go(n: number) {
    if (n === step || (!teacherUnlocked && n > max)) return;
    if (step === 3) quiz.resetScore();
    setStep(n);
    voice.read([labPrompt, clues[linked] ?? summary, quiz.prompt][n]);
    window.scrollTo(0, 0);
  }

  function tryAnswer(right: boolean, feedback: string) {
    if (right) playSuccessSfx();
    else playErrorSfx();
    voice.read(feedback);
    return right;
  }

  function pick(value: string) {
    if (step === 1) {
      const ok = value === pathway[linked];
      if (tryAnswer(ok, ok ? (clues[linked + 1] ?? summary) : 'Try again. ' + clues[linked])) {
        const nextLinked = linked + 1;
        setLinked(nextLinked);
        if (nextLinked === pathway.length) onCheer('Pathway complete!');
      }
    } else {
      const ok = value === solutions[round];
      const hint =
        round < 3
          ? 'Match each DNA base to its RNA partner. Use U in place of T.'
          : 'Find ' + codons[round - 3] + ' on the mRNA chart.';
      const feedback =
        round === 5
          ? 'The chain folds into a protein. ' + swap
          : round === 2
            ? 'The mRNA travels to a ribosome. ' + challenge(3)
            : 'Correct. ' + challenge(round + 1);
      if (tryAnswer(ok, ok ? feedback : 'Try again. ' + hint + ' ' + challenge(round))) {
        if (round === 5) onCheer('Translation complete!');
        setRound(round + 1);
        if (round === 5) window.scrollTo(0, 0);
      }
    }
  }

  function save() {
    const rna = transcribeTemplate(dna);
    const chain = rna.startsWith('AUG') ? translateMrna(rna).proteinChain : [];
    const [before, after] = examples[trait];
    onAddLabEntry({
      sessionId: 3,
      sessionTitle: session.title,
      title: traits[trait] + ' · ' + change,
      originalDna: template,
      mutatedDna: dna,
      mrna: splitCodons(rna).join(' '),
      aminoAcids: chain,
      traitOrEffect: 'Model: ' + before + ' → ' + (chain.join() === amino.join() ? before : after),
      notes:
        'Template DNA 3′ to 5′. Original mRNA 5′ to 3′: ' +
        codons.join(' ') +
        ' · ' +
        amino.join(' – ') +
        (!chain.length ? ' Start codon lost.' : ''),
    });
    setSaved(recordKey);
    onCheer('Saved to Lab Log!');
    voice.read('Both runs are in your Lab Log. Trace how a gene can influence a trait.');
  }

  function next(n: number, label: string) {
    return (
      <button className="lesson-next" onClick={() => go(n)}>
        {label}
        <ArrowRight />
      </button>
    );
  }

  const done = linked === pathway.length;
  const traitPicker = (
    <div className="protein-bank traits" role="group" aria-label="Choose a trait to model">
      {traits.map((t, i) => (
        <button
          key={t}
          aria-pressed={i === trait}
          onClick={() => {
            playTapSfx();
            setTrait(i);
            if (ran && i !== trait) voice.read('Compare the two runs for ' + t.toLowerCase() + '.');
          }}
        >
          <TraitArt id={i} />
          {t}
        </button>
      ))}
    </div>
  );

  return (
    <div className="anatomy organization protein">
      <div className="flex items-center justify-between gap-2">
        <LessonTitle lesson={{ ...props, cheerMessage: null }} />
        <VoiceSwitch on={narrationOn} toggle={onToggleNarration} />
      </div>
      <nav aria-label="Lesson activities" className="org-progress">
        {session.stepLabels.map((name, i) => {
          const locked = !teacherUnlocked && i > max;
          const completed = step === 3 || (i === 0 && recorded) || (i === 1 && done);
          return (
            <button
              key={name}
              aria-label={name}
              disabled={locked}
              data-done={completed && Math.min(step, 2) !== i}
              aria-current={Math.min(step, 2) === i ? 'step' : undefined}
              onClick={() => go(i)}
            >
              {locked ? (
                <LockKeyhole size={13} />
              ) : completed ? (
                <CheckCircle2 size={14} />
              ) : (
                <b>{i + 1}</b>
              )}
              {name}
            </button>
          );
        })}
      </nav>

      {step === 0 && (
        <section className="lesson-panel org-sheet">
          <div className="lesson-heading">
            <h2>
              {round < 3
                ? 'Transcription'
                : round < 6
                  ? 'Translation'
                  : ran
                    ? 'Compare the runs'
                    : 'Change one base'}
            </h2>
            <span>
              {round < 6 ? 'Run 1 · ' + ((round % 3) + 1) + ' of 3' : ran ? change : 'Run 2'}
            </span>
          </div>

          <LabModel
            lesson={props}
            title={
              ran
                ? traits[trait]
                : round < 3
                  ? 'DNA to mRNA'
                  : round < 6
                    ? 'Building the protein'
                    : replacement
                      ? 'Edit preview'
                      : 'Codons and amino acids'
            }
            model={
              ran
                ? { kind: 'trait', id: trait, changed: !edit.same }
                : { kind: 'expression', dna, round, edit: position ?? -1 }
            }
            legend={ran ? 'Original (left) · Changed (right)' : undefined}
            keepDiagram
          >
            {round < 6 ? (
              <div className="protein-board" role="group" aria-label="Sequence progress">
                <strong>
                  DNA template <small>3′ → 5′</small>
                </strong>
                <div>
                  {triplets.map((t, i) => (
                    <b key={i} data-active={round === i}>
                      {t}
                    </b>
                  ))}
                </div>
                <strong>
                  mRNA <small>5′ → 3′</small>
                </strong>
                <div>
                  {codons.map((c, i) => (
                    <b key={i} data-active={round === i + 3} data-filled={round > i}>
                      {round > i ? c : '···'}
                    </b>
                  ))}
                </div>
                <strong>Amino acids</strong>
                <div>
                  {amino.map((a, i) => (
                    <b key={i} data-filled={round > i + 3}>
                      {round > i + 3 ? a : '—'}
                    </b>
                  ))}
                </div>
              </div>
            ) : ran ? (
              <>
                <Results dna={dna} trait={trait} showArt={props.activeGraphicsMode === 'lite2d'} />
              </>
            ) : (
              <div className="protein-map">
                {!replacement && props.activeGraphicsMode === 'lite2d' && <TraitArt id={trait} />}
                <div>
                  <strong>{replacement ? 'New sequence' : 'Original sequence'}</strong>
                  <p>
                    {edit.trace.codons.join(' ')} &rarr;{' '}
                    {edit.trace.lostStart ? 'No start' : edit.trace.chain.join(' ')}
                  </p>
                </div>
              </div>
            )}
          </LabModel>
          {!ran && guide}
          {round < 6 && (
            <>
              <div className="lesson-choices codon-options">
                {questions[round].map((v, i) => (
                  <button key={v} data-letter={'ABCD'[i]} onClick={() => pick(v)}>
                    <b>{'ABCD'[i]}</b>
                    {v}
                  </button>
                ))}
              </div>
              {round < 3 ? (
                <div className="protein-key">
                  <b>Pairing key</b>
                  {['A → U', 'T → A', 'C → G', 'G → C'].map((pair) => (
                    <span key={pair}>{pair}</span>
                  ))}
                </div>
              ) : (
                <button
                  data-codon-trigger=""
                  className="protein-secondary"
                  onClick={() => {
                    voice.stop();
                    props.onOpenCodonChart(codons[round - 3]);
                  }}
                >
                  <BookOpen size={16} />
                  Open codon chart
                </button>
              )}
            </>
          )}

          {round < 6 ? (
            <>
              <details className="discussion">
                <summary>Partner roles · {traits[trait]}</summary>
                {traitPicker}
                <p>
                  One person operates the model while the other records the DNA template, mRNA
                  triplets and amino acids in order. Swap roles for run two.
                </p>
              </details>
            </>
          ) : ran ? (
            <>
              <details className="discussion">
                <summary>Compare another trait</summary>
                {traitPicker}
              </details>
              {guide}
              {recorded ? (
                next(1, 'Build the pathway')
              ) : (
                <button className="lesson-next" onClick={save}>
                  <Save />
                  Save both runs to Lab Log
                </button>
              )}
              <button
                className="protein-secondary"
                onClick={() => {
                  setRan(false);
                  setPosition(null);
                  setReplacement('');
                  voice.read(swap);
                }}
              >
                Try another change
              </button>
            </>
          ) : (
            <>
              {traitPicker}
              <strong className="protein-edit-label">DNA template · 3′ → 5′</strong>
              <div className="protein-bases">
                {template.split('').map((v, i) => (
                  <button
                    key={i}
                    aria-label={'Base ' + (i + 1) + ' ' + v}
                    aria-pressed={position === i}
                    onClick={() => {
                      setPosition(i);
                      setReplacement('');
                      voice.read('Choose a replacement for base ' + (i + 1) + '.');
                    }}
                  >
                    {v}
                    <small>{i + 1}</small>
                  </button>
                ))}
              </div>
              {position !== null && (
                <>
                  <div className="protein-bank">
                    {bases
                      .filter((v) => v !== template[position])
                      .map((v) => (
                        <button
                          key={v}
                          aria-pressed={replacement === v}
                          onClick={() => {
                            setReplacement(v);
                            voice.read(
                              'Replace ' +
                                template[position] +
                                ' with ' +
                                v +
                                ' at position ' +
                                (position + 1) +
                                '.',
                            );
                          }}
                        >
                          {v}
                        </button>
                      ))}
                  </div>
                  {replacement && (
                    <button
                      className="lesson-next"
                      onClick={() => {
                        setRan(true);
                        voice.read('Compare the two runs. What changed and what stayed the same?');
                        window.scrollTo(0, 0);
                      }}
                    >
                      Run simulation <ArrowRight />
                    </button>
                  )}
                </>
              )}
            </>
          )}
        </section>
      )}

      {step === 1 && (
        <section className="lesson-panel org-sheet">
          <div className="lesson-heading">
            <h2>From gene to trait</h2>
            <span>
              {linked} of {pathway.length}
            </span>
          </div>
          <LabModel
            illustration
            lesson={props}
            title="Pathway model"
            model={{ kind: 'pathway', step: linked, trait }}
          >
            {!done && linked < 3 ? (
              <ZoomDiagram mystery zoomIdx={linked + 2} level={{ name: pathway[linked] }} />
            ) : linked === 3 || linked === 4 ? (
              <div className="protein-map">
                <strong>{(linked === 3 ? codons : amino).join(' · ')}</strong>
              </div>
            ) : (
              <div className="protein-map">
                <TraitArt id={trait} />
                <div>
                  <strong>{traits[trait]}</strong>
                  <p>
                    {codons.join(' · ')} → {amino.join(' · ')}
                  </p>
                </div>
              </div>
            )}
          </LabModel>
          {linked > 0 && <Trail labels={pathway} count={linked} />}
          {guide}
          {!done ? (
            <div className="protein-bank pathway-options">
              {tiles.map((label) => (
                <button
                  key={label}
                  disabled={pathway.slice(0, linked).includes(label)}
                  onClick={() => pick(label)}
                >
                  {label}
                </button>
              ))}
            </div>
          ) : (
            <>
              <label>
                How does a gene relate to DNA?
                <GrowingTextarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Add a brief note or share aloud."
                />
              </label>
              <details className="discussion">
                <summary>Trace it on paper with a partner</summary>
                <p>
                  Label a chromosome, its DNA and a gene. Transcribe {triplets.join(' ')} and use
                  the codon chart to translate the message. Draw the pathway to your trait.
                </p>
                <ol>
                  <li>How did the mRNA change?</li>
                  <li>Did the amino acid sequence change?</li>
                  <li>Did the visible trait change?</li>
                  <li>What does this suggest about DNA, proteins and traits?</li>
                </ol>
              </details>
              <button
                className="lesson-next"
                onClick={() => {
                  if (note.trim())
                    onAddLabEntry({
                      sessionId: 3,
                      sessionTitle: session.title,
                      title: 'Sequence-to-trait model',
                      notes: note.trim(),
                    });
                  go(2);
                }}
              >
                {note.trim() ? 'Save note and start check' : 'Start knowledge check'}
                <ArrowRight />
              </button>
            </>
          )}
        </section>
      )}
      {quiz.content}
    </div>
  );
}
