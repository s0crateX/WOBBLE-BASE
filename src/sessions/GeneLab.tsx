import { useState } from 'react';
import { ArrowRight, BookOpen, RotateCcw, Award } from 'lucide-react';
import { OutcomeScene } from '../components/OutcomeScene';
import { LessonVoice, type Voice } from '../components/LessonVoice';
import { GENE_SCENARIOS as genes } from '../lib/curriculum';
import { shuffled } from '../lib/shuffle';
import { modelOutcome } from '../lib/outcomes';
import { playSuccessSfx, playErrorSfx } from '../lib/audio';
import type { SessionComponentProps } from './types';

export const intro =
  'Try a preset or tap a gold DNA letter. These short sequences model possible effects.';
export function GeneLab({
  props,
  voice,
  finish,
}: {
  props: SessionComponentProps;
  voice: Voice;
  finish: () => void;
}) {
  const { geneBadges: badges, narrationOn } = props;
  const [index, setIndex] = useState(0);
  const gene = genes[index];
  const [targets, setTargets] = useState(genes.map((g) => g.normalDna.slice(3, 6)));
  const target = targets[index];
  const [position, select] = useState<number | null>(null);
  const [compare, setCompare] = useState(false);
  const [checking, setChecking] = useState(false);
  const [choice, setChoice] = useState('');
  const [why, setWhy] = useState('');
  const [won, setWon] = useState(false);
  const [orders] = useState(() =>
    genes.map(() => ({ effects: shuffled(['Neutral', 'Harmful']), reasons: shuffled([0, 1, 2]) })),
  );
  const result = modelOutcome(gene, target);
  const shown = compare ? modelOutcome(gene, gene.normalDna.slice(3, 6)) : result;
  const count = genes.filter((g) => badges[g.id]).length;
  const reasons = [
    result.reason,
    result.same
      ? 'A different amino acid disrupts the protein.'
      : 'The amino acid chain stays the same.',
    {
      MC1R: 'The coat change prevents reproduction.',
      HBB: 'The new chain improves oxygen delivery.',
      CFTR: 'The channel transports extra chloride.',
      TP53: 'The change improves DNA repair.',
    }[gene.id],
  ];
  const guide = (
    <LessonVoice
      voice={voice.caption.endsWith(shown.effect) ? { ...voice, caption: shown.effect } : voice}
      on={narrationOn}
    />
  );
  function resetAnswer() {
    setCompare(false);
    setChecking(false);
    select(null);
    setChoice('');
    setWhy('');
    setWon(false);
  }
  function switchGene(i: number) {
    resetAnswer();
    setIndex(i);
    voice.read(genes[i].name + '. ' + modelOutcome(genes[i], targets[i]).effect);
    window.scrollTo(0, 0);
  }
  function edit(value: string) {
    resetAnswer();
    setTargets(targets.map((v, i) => (i === index ? value : v)));
    const next = modelOutcome(gene, value);
    voice.read(next.impact + '. ' + next.effect);
  }
  function check() {
    if (choice !== result.classification || why !== result.reason) {
      playErrorSfx();
      voice.read(
        choice !== result.classification
          ? 'Try again. Does the change reduce health or survival in this model?'
          : 'Your classification fits. Check the chain and the effect to find the best reason.',
      );
      return;
    }
    setWon(true);
    props.onUnlockGeneBadge(gene.id);
    playSuccessSfx();
    window.scrollTo(0, 0);
    voice.read(gene.id + ' badge earned. ' + result.classification + '. ' + why);
    props.onAddLabEntry({
      sessionId: 8,
      sessionTitle: props.session.title,
      title: gene.id + ' · ' + choice,
      originalDna: gene.normalDna,
      mutatedDna: result.dna,
      mrna: result.mrna,
      aminoAcids: result.chain,
      traitOrEffect: result.effect,
      notes: 'Classroom model · ' + result.impact + '. ' + why,
    });
  }
  const canContinue = count === 4 || props.teacherUnlocked;
  return (
    <section className="lesson-panel o-lab">
      <div className="lesson-heading">
        <h2>{checking ? 'Check your reasoning' : 'Gene lab'}</h2>
        <span>{count} of 4 badges</span>
      </div>
      <div className="o-row">
        {genes.map((g, i) => (
          <button key={g.id} aria-pressed={index === i} onClick={() => switchGene(i)}>
            {badges[g.id] && <Award size={14} />}
            {g.id}
          </button>
        ))}
      </div>
      <div className="o-model">
        <div className="o-title">
          <strong>{gene.name}</strong>
          <span>{shown.impact}</span>
        </div>
        {!checking && (
          <div className="o-line">
            <b>DNA</b>
            <span>ATG</span>
            <div className="o-target">
              {Array.from(gene.normalDna.slice(3, 6), (base, i) => (
                <button
                  key={i}
                  disabled={compare || target.length !== 3}
                  aria-label={'Base ' + (i + 4) + ' ' + (target[i] || 'deleted')}
                  aria-pressed={position === i}
                  onClick={() => select(position === i ? null : i)}
                >
                  {compare ? base : target[i] || '–'}
                </button>
              ))}
            </div>
            <span>{gene.normalDna.slice(6, 9)}</span>
            <span>{gene.normalDna.slice(9)}</span>
          </div>
        )}
        <div key={shown.dna}>
          {[shown.codons, shown.chain].map((list, i) => (
            <div key={i} className="o-line">
              <b>{i ? 'Chain' : 'mRNA'}</b>
              {shown.original.map((_, j) => (
                <span
                  key={j}
                  className={
                    list[j] !==
                    (i
                      ? shown.original[j]
                      : gene.normalDna.slice(j * 3, j * 3 + 3).replaceAll('T', 'U'))
                      ? 'o-changed'
                      : ''
                  }
                >
                  {list[j] || '–'}
                </span>
              ))}
            </div>
          ))}
          <div className="o-protein">
            <svg aria-hidden="true" viewBox="0 0 76 29" width="68" height="26">
              <path
                fill="none"
                stroke={shown.same ? '#70ebd6' : '#ffba75'}
                strokeWidth="5"
                strokeLinecap="round"
                pathLength="1"
                d={
                  shown.chain.includes('STOP')
                    ? 'M4 19 C30 -18 30 46 12 18 L31 11'
                    : shown.same
                      ? 'M4 19 C30 -18 30 46 12 18 S64 0 49 19 S29 -7 71 13'
                      : 'M4 19 C30 -18 30 46 12 18 S35 24 42 10 S52 31 72 8'
                }
              />
            </svg>
            <span>
              {shown.same
                ? ['Working hemoglobin', 'Open channel', 'Active checkpoint', 'Brown pigment'][
                    index
                  ]
                : shown.low
                  ? 'Less hemoglobin'
                  : [
                      'Hemoglobin fibers',
                      'Impaired channel',
                      'Failed checkpoint',
                      'Lighter pigment',
                    ][index]}
            </span>
          </div>
          <OutcomeScene id={gene.id} label={shown.effect} changed={!shown.same} low={shown.low} />
        </div>
      </div>
      {!checking && (
        <>
          {position === null ? (
            <div className="o-row">
              {gene.presets.map(([name, value]) => (
                <button
                  disabled={compare}
                  key={name}
                  aria-pressed={target === value && !compare}
                  onClick={() => edit(value)}
                >
                  {name}
                </button>
              ))}
            </div>
          ) : (
            <div className="o-row">
              {['A', 'T', 'C', 'G', 'DEL'].map((base) => (
                <button
                  key={base}
                  disabled={base === target[position]}
                  onClick={() =>
                    edit(
                      target.slice(0, position) +
                        (base === 'DEL' ? '' : base) +
                        target.slice(position + 1),
                    )
                  }
                >
                  {base}
                </button>
              ))}
            </div>
          )}
          <div className="o-row tools">
            <button onClick={() => props.onOpenCodonChart(shown.codons[1])}>
              <BookOpen size={14} /> Codons
            </button>
            <button
              disabled={!result.edited}
              aria-pressed={compare}
              onClick={() => {
                setCompare(!compare);
                select(null);
                voice.read(
                  compare ? result.impact + '. ' + result.effect : 'Original. ' + gene.normal,
                );
              }}
            >
              {compare ? 'See edit' : 'See original'}
            </button>
            <button onClick={() => edit(gene.normalDna.slice(3, 6))}>
              <RotateCcw size={13} /> Reset
            </button>
          </div>
          {guide}
          {result.edited && !compare && (
            <button
              className="lesson-next"
              onClick={() => {
                setChecking(true);
                voice.read('Which effect and reason fit? ' + result.effect);
                window.scrollTo(0, 0);
              }}
            >
              Classify effect <ArrowRight />
            </button>
          )}
          {canContinue && (
            <button className="o-link" onClick={finish}>
              Compare the cases →
            </button>
          )}
          <details className="discussion">
            <summary>How to read this model</summary>
            <p>
              These four codons represent a short coding DNA fragment, read 5′ to 3′. Tap a gold
              letter, then choose a base or DEL. Reset after a deletion to edit again.
            </p>
            <p>
              Read mRNA in groups of three after a deletion. Partial groups make no amino acid. STOP
              ends translation.
            </p>
            <p>
              The sequence determines the chain shown. The ribbon is a symbol for protein function.
              Protein behavior and health effects are illustrative assumptions for each case. Real
              effects require more evidence.
            </p>
            <a
              target="_blank"
              rel="noreferrer"
              href={'https://medlineplus.gov/genetics/gene/' + gene.id.toLowerCase() + '/'}
            >
              MedlinePlus Genetics · {gene.id} ↗
            </a>
          </details>
        </>
      )}
      {checking && (
        <>
          {guide}
          {!won ? (
            <>
              <div className="o-row">
                {orders[index].effects.map((v) => (
                  <button key={v} aria-pressed={choice === v} onClick={() => setChoice(v)}>
                    {v}
                  </button>
                ))}
              </div>
              <div className="o-list">
                {orders[index].reasons.map((i) => (
                  <button
                    key={i}
                    aria-pressed={why === reasons[i]}
                    onClick={() => setWhy(reasons[i])}
                  >
                    {reasons[i]}
                  </button>
                ))}
              </div>
              <button className="lesson-next" disabled={!choice || !why} onClick={check}>
                Check answer <ArrowRight />
              </button>
            </>
          ) : (
            <>
              <div className="o-award">
                <Award />
                {gene.id} · Saved to Lab Log
              </div>
              <button
                className="lesson-next"
                onClick={() =>
                  count === 4 ? finish() : switchGene(genes.findIndex((g) => !badges[g.id]))
                }
              >
                {count === 4 ? 'Compare the cases' : 'Next gene'}
                <ArrowRight />
              </button>
            </>
          )}
          <button
            className="o-link"
            onClick={() => {
              setChecking(false);
              voice.read(result.impact + '. ' + result.effect);
            }}
          >
            Back to editor
          </button>
        </>
      )}
    </section>
  );
}
