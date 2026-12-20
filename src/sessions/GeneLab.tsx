import { useActivity, integer, stringValue, flag, list, optional } from '../hooks/useActivity';
import { LabModel } from '../components/LabModel';
import { useState } from 'react';
import { ArrowRight, Award } from 'lucide-react';
import { OutcomeScene } from '../components/OutcomeScene';
import { LessonVoice, type Voice } from '../components/LessonVoice';
import { GENE_SCENARIOS as genes } from '../lib/curriculum';
import { shuffled } from '../lib/shuffle';
import { modelOutcome } from '../lib/outcomes';
import { playSuccessSfx, playErrorSfx } from '../lib/audio';
import type { SessionComponentProps } from './types';

export const intro = 'Choose a preset or tap a gold DNA base to test a change.';
export function useGeneLab() {
  const [index, setIndex] = useActivity('gene.index', 0, integer(genes.length - 1));
  const gene = genes[index];
  const [targets, setTargets] = useActivity(
    'gene.targets',
    genes.map((g) => g.normalDna.slice(3, 6)),
    list((v): v is string => stringValue(v) && /^[ATCG]{0,3}$/.test(v), genes.length),
  );
  const target = targets[index];
  const [position, select] = useActivity<number | null>(
    'gene.position',
    null,
    optional(integer(2)),
  );
  const [compare, setCompare] = useActivity('gene.compare', false, flag);
  const [checking, setChecking] = useActivity('gene.checking', false, flag);
  const [choice, setChoice] = useActivity('gene.choice', '', stringValue);
  const [why, setWhy] = useActivity('gene.why', '', stringValue);
  const [won, setWon] = useActivity('gene.won', false, flag);
  const [orders] = useState(() =>
    genes.map(() => ({ effects: shuffled(['Neutral', 'Harmful']), reasons: shuffled([0, 1, 2]) })),
  );
  const result = modelOutcome(gene, target);
  const shown = compare ? modelOutcome(gene, gene.normalDna.slice(3, 6)) : result;
  const basePrompt = (i: number) => 'Choose a replacement for base ' + (i + 4) + ' or delete it.';
  const prompt = won
    ? result.classification + '. ' + why
    : position !== null
      ? basePrompt(position)
      : checking
        ? result.effect
        : compare
          ? 'Original. ' + gene.normal
          : result.edited
            ? result.impact + '. ' + result.effect
            : intro;
  return {
    prompt,
    basePrompt,
    index,
    setIndex,
    gene,
    targets,
    setTargets,
    target,
    position,
    select,
    compare,
    setCompare,
    checking,
    setChecking,
    choice,
    setChoice,
    why,
    setWhy,
    won,
    setWon,
    orders,
    result,
    shown,
  };
}

export function GeneLab({
  props,
  voice,
  finish,
  lab,
}: {
  props: SessionComponentProps;
  voice: Voice;
  finish: () => void;
  lab: ReturnType<typeof useGeneLab>;
}) {
  const { geneBadges: badges, narrationOn } = props;
  const {
    index,
    setIndex,
    gene,
    targets,
    setTargets,
    target,
    position,
    select,
    compare,
    setCompare,
    checking,
    setChecking,
    choice,
    setChoice,
    why,
    setWhy,
    won,
    setWon,
    orders,
    result,
    shown,
  } = lab;
  const [inspectProtein, setInspectProtein] = useState(false);
  const spatial = props.activeGraphicsMode === '3d';
  const protein = spatial && inspectProtein;
  const effectLabel = ['Blood cells', 'Airway', 'Cell division', 'Coat color'][index];
  const proteinName = ['Hemoglobin', 'CFTR channel', 'p53', 'MC1R'][index];
  const absent = result.chain.includes('STOP') || (gene.id === 'CFTR' && target === '');
  const explanation =
    protein && absent && !compare && gene.id !== 'HBB'
      ? gene.id === 'CFTR'
        ? 'In this model, no working channel reaches the surface. Chloride stays inside the cell.'
        : gene.id === 'TP53'
          ? 'Translation stops early. Without working p53 on the DNA, damaged cells can keep dividing.'
          : 'Translation stops early. The missing receptor reduces the signal for dark pigment.'
      : protein
        ? [
            shown.low
              ? 'Fewer working hemoglobin molecules carry less oxygen.'
              : shown.same
                ? 'Each hemoglobin has four chains. Teal pairs show oxygen leaving the gold heme sites.'
                : 'At low oxygen, altered hemoglobin molecules can stick together in stiff fibers.',
            shown.same
              ? 'Teal chloride ions pass through the open channel. Water helps keep mucus thin.'
              : 'Less chloride moves through the membrane. Less water reaches the mucus.',
            shown.same
              ? 'The purple p53 complex binds DNA and can switch on genes that pause division for repair.'
              : 'In this example, p53 cannot bind DNA properly. Damaged cells may keep dividing.',
            shown.same
              ? 'The MC1R receptor signals pigment cells to make dark pigment, shown below.'
              : 'Weaker MC1R signaling can reduce dark pigment and give the rat a lighter coat.',
          ][index]
        : spatial && gene.id === 'CFTR'
          ? shown.same
            ? 'Thin mucus moves trapped particles along the airway.'
            : 'Thick mucus traps particles that are harder to clear.'
          : shown.effect;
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
      voice={
        !checking && voice.caption.endsWith(shown.effect)
          ? { ...voice, caption: shown.effect }
          : voice
      }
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
    if (i === index) return;
    resetAnswer();
    setIndex(i);
    const next = modelOutcome(genes[i], targets[i]);
    voice.read(next.edited ? next.impact + '. ' + next.effect : intro);
    window.scrollTo(0, 0);
  }
  function edit(value: string) {
    resetAnswer();
    setTargets(targets.map((v, i) => (i === index ? value : v)));
    const next = modelOutcome(gene, value);
    voice.read(next.edited ? next.impact + '. ' + next.effect : intro);
  }
  function check() {
    if (choice !== result.classification || why !== result.reason) {
      playErrorSfx();
      voice.read(
        result.effect +
          (choice !== result.classification
            ? ' Try again. Does this affect health or survival?'
            : ' The effect is correct. Try another reason.'),
      );
      return;
    }
    setWon(true);
    props.onUnlockGeneBadge(gene.id);
    playSuccessSfx();
    window.scrollTo(0, 0);
    voice.read(result.classification + '. ' + why);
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
  function viewOriginal(original: boolean) {
    setCompare(original);
    select(null);
    voice.read(original ? 'Original. ' + gene.normal : result.impact + '. ' + result.effect);
  }
  const comparison = result.edited && (
    <span className="o-row o-comparison" role="group" aria-label="Sequence to inspect">
      <button aria-pressed={compare} onClick={() => viewOriginal(true)}>
        Original {gene.normalDna.slice(3, 6)}
      </button>
      <button aria-pressed={!compare} onClick={() => viewOriginal(false)}>
        {target ? 'Edited ' + target : 'Codon removed'}
      </button>
    </span>
  );
  const canContinue = count === 4 || props.teacherUnlocked;
  return (
    <section className="lesson-panel o-lab">
      <div className="lesson-heading">
        <h2>{won ? gene.id + ' badge earned' : checking ? 'Check your reasoning' : 'Gene lab'}</h2>
        <span>{count} of 4 badges</span>
      </div>
      <div className="o-row" role="group" aria-label="Gene">
        {genes.map((g, i) => (
          <button
            key={g.id}
            data-done={!!badges[g.id]}
            aria-pressed={index === i}
            onClick={() => switchGene(i)}
          >
            {badges[g.id] && <Award size={14} />}
            {g.id}
          </button>
        ))}
      </div>
      {!checking && (
        <>
          {position === null ? (
            <div className="o-row" role="group" aria-label="Example edits">
              {gene.presets.map(([name, value]) => (
                <button
                  key={name}
                  aria-pressed={target === value && !compare}
                  onClick={() => edit(value)}
                >
                  {name}
                </button>
              ))}
            </div>
          ) : (
            <div className="o-row" role="group" aria-label={'Replace base ' + (position + 4)}>
              {['A', 'T', 'C', 'G', 'DEL'].map((base) => (
                <button
                  key={base}
                  disabled={base === target[position]}
                  aria-label={base === 'DEL' ? 'Delete base' : base}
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
        </>
      )}
      <div className="o-model" data-checking={checking}>
        {checking && (
          <div className="o-title">
            <strong>{gene.name}</strong>
            <span>{shown.impact}</span>
          </div>
        )}
        {!checking && (
          <div className="o-line">
            <b>DNA</b>
            <span>ATG</span>
            <div className="o-target">
              {Array.from(gene.normalDna.slice(3, 6), (base, i) => (
                <button
                  key={i}
                  disabled={compare || target.length !== 3}
                  aria-label={'Base ' + (i + 4) + ' ' + (compare ? base : target[i] || 'deleted')}
                  aria-pressed={position === i}
                  onClick={() => {
                    const cancel = position === i;
                    select(cancel ? null : i);
                    voice.read(
                      cancel ? (result.edited ? result.effect : intro) : lab.basePrompt(i),
                    );
                  }}
                >
                  {compare ? base : target[i] || '–'}
                </button>
              ))}
            </div>
            <span>{gene.normalDna.slice(6, 9)}</span>
            <span>{gene.normalDna.slice(9)}</span>
          </div>
        )}
        <div>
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
          {!checking && spatial && (
            <div className="o-row o-layers" role="group" aria-label="Model level">
              {[proteinName, effectLabel].map((name, i) => (
                <button
                  key={name}
                  aria-pressed={protein === (i === 0)}
                  onClick={() => setInspectProtein(i === 0)}
                >
                  {name}
                </button>
              ))}
            </div>
          )}
          <div className="o-protein">
            <span>
              {shown.same
                ? [
                    'Hemoglobin carries oxygen',
                    'CFTR passes chloride · thin mucus',
                    'p53 can pause cell division',
                    'MC1R signaling · brown coat',
                  ][index]
                : shown.low
                  ? 'Less hemoglobin · less oxygen carried'
                  : [
                      'Hemoglobin fibers stiffen cells',
                      'Less chloride passes · thick mucus',
                      'Loss of p53 control · excess division',
                      'Altered MC1R signaling · lighter coat',
                    ][index]}
            </span>
          </div>
          {!checking && (
            <LabModel
              lesson={props}
              title={shown.edited ? shown.impact : compare ? 'Original' : gene.name}
              model={{
                kind: 'outcome',
                protein,
                absent,
                explanation,
                edit: target,
                id: gene.id,
                changed: !result.same,
                edited: result.edited,
                low: result.low,
              }}
              legend={comparison}
            >
              {result.edited ? (
                <div className="lab-pair" key={gene.id + target}>
                  <figure>
                    <OutcomeScene id={gene.id} label={gene.normal} />
                  </figure>
                  <figure>
                    <OutcomeScene
                      id={gene.id}
                      label={result.effect}
                      changed={!result.same}
                      low={result.low}
                    />
                  </figure>
                </div>
              ) : (
                <OutcomeScene id={gene.id} label={shown.effect} />
              )}
              {comparison}
            </LabModel>
          )}
        </div>
      </div>
      {!checking && (
        <>
          {(protein || (spatial && gene.id === 'CFTR')) && (
            <p className="o-mechanism" aria-live="polite">
              {explanation}
            </p>
          )}
          {guide}
          <div className="o-row tools">
            <button
              data-codon-trigger=""
              onClick={() => {
                voice.stop();
                props.onOpenCodonChart(shown.codons[1]);
              }}
            >
              Codon chart
            </button>
            <button
              disabled={!result.edited && position === null}
              onClick={() => edit(gene.normalDna.slice(3, 6))}
            >
              Reset
            </button>
          </div>
          {result.edited && !compare && position === null && (
            <button
              className="lesson-next"
              onClick={() => {
                setChecking(true);
                voice.read(result.effect);
                window.scrollTo(0, 0);
              }}
            >
              Classify effect <ArrowRight />
            </button>
          )}
          {canContinue && position === null && (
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
              The sequence determines the chain shown. Protein behavior and health effects are
              illustrative assumptions for each case. Real effects require more evidence.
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
              <strong className="o-question">What is the effect?</strong>
              <div className="o-row" role="group" aria-label="Effect">
                {orders[index].effects.map((v) => (
                  <button key={v} aria-pressed={choice === v} onClick={() => setChoice(v)}>
                    {v}
                  </button>
                ))}
              </div>
              <strong className="o-question">Which reason supports it?</strong>
              <div className="o-list" role="group" aria-label="Reason">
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
              <div className="o-award">Saved to Lab Log</div>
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
              window.scrollTo(0, 0);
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
