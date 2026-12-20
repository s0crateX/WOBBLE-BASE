import {
  useActivity,
  integer,
  stringValue,
  flag,
  list,
  optional,
  textMap,
} from '../hooks/useActivity';
import { LabModel } from '../components/LabModel';
import { GrowingTextarea } from '../components/GrowingTextarea';
import { useState, type ReactNode } from 'react';
import { ArrowRight, CheckCircle2, ExternalLink, LockKeyhole } from 'lucide-react';
import { LessonVoice, LessonTitle, VoiceSwitch } from '../components/LessonVoice';
import { useLessonVoice } from '../hooks/useLessonVoice';
import { useGuidedCheck } from '../components/GuidedCheck';
import { BenefitArt } from '../components/BenefitArt';
import { BENEFICIAL_CASES as cases } from '../lib/curriculum';
import {
  enzymeScenario,
  referenceDNA,
  reference,
  describeEdit,
  examples,
  type traceSequence,
} from '../lib/wobble';
import { shuffled } from '../lib/shuffle';
import type { SessionComponentProps } from './types';
import './anatomy.css';
import './organization.css';
import './chromosomes.css';
import './beneficial.css';

const validDNA = (v: unknown): v is string =>
  stringValue(v) && v.length === referenceDNA.length && /^[ATCG]+$/.test(v);
const labGuide = 'Try a preset or tap one DNA base. Does the amino acid change?';
const standGuide =
  'A helpful mutation can become neutral or harmful if the environment changes. Do you agree? Use one case as evidence.';
const caseLabels = ['Lactase', 'Sickle trait', 'CCR5', 'Nylon'];

const notes =
  'Trade charts with a partner. Check the protein change and whether the environmental effect makes sense.';

function FoodComparison({
  dna,
  includeSequence = false,
}: {
  dna: string;
  includeSequence?: boolean;
}) {
  const { trace, message } = describeEdit(dna);
  const original = enzymeScenario(referenceDNA),
    mutant = enzymeScenario(dna);
  return (
    <section className="b7-food">
      <h3>{includeSequence ? 'From DNA to growth' : 'What if the food changes?'}</h3>
      <p>
        Imagine a cell that needs one enzyme to use its only food. These traits are assumptions for
        this exercise.
      </p>
      <table>
        <thead>
          <tr>
            <th scope="col">Model</th>
            <th scope="col">Original</th>
            <th scope="col">Edited</th>
          </tr>
        </thead>
        <tbody>
          {includeSequence &&
            (
              [
                ['DNA', reference.template, trace.template],
                ['mRNA', reference.codons, trace.codons],
                ['Chain', reference.chain, trace.chain],
              ] as const
            ).map(([label, before, after]) => (
              <tr className="b7-sequence" key={label}>
                <th scope="row">{label}</th>
                {[before, after].map((row, j) => (
                  <td key={j}>
                    {row.length ? (
                      <div>
                        {row.map((v, i) => (
                          <span key={i} data-edited={v !== before[i]}>
                            {v}
                          </span>
                        ))}
                      </div>
                    ) : (
                      'No start'
                    )}
                  </td>
                ))}
              </tr>
            ))}
          {[
            ['Enzyme', original.trait, mutant.trait],
            ['Only A', original.a, mutant.a],
            ['Only B', original.b, mutant.b],
          ].map(([label, before, after]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>{before}</td>
              <td
                data-gain={before !== after && after === 'Can grow'}
                data-loss={before !== after && after === 'Cannot grow'}
              >
                {after}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        {includeSequence && message + ' '}
        {mutant.sentence}
      </p>
    </section>
  );
}

const mechanisms = {
  lactase:
    'This switch changes how much lactase mRNA is made. The enzyme sequence can stay the same.',
  sickle: 'mRNA GAG → GUG replaces glutamate with valine in beta-globin.',
  ccr5: 'The missing segment shifts the reading frame in the mRNA. Translation ends early.',
  nylon: 'This example describes enzyme activity. The exact codon change is not specified.',
};
function Panel({
  title,
  status,
  children,
}: {
  title: string;
  status?: string;
  children: ReactNode;
}) {
  return (
    <section className="lesson-panel org-sheet">
      <div className="lesson-heading">
        <h2>{title}</h2>
        <span>{status}</span>
      </div>
      {children}
    </section>
  );
}

function Comparison({
  trace,
  index,
  selected,
  onSelect,
}: {
  trace: ReturnType<typeof traceSequence>;
  index: number;
  selected: number | null;
  onSelect: (i: number) => void;
}) {
  const rows = [
    ['DNA', reference.template, trace.template],
    ['mRNA', reference.codons, trace.codons],
    ['tRNA', reference.anticodons, trace.anticodons],
    ['Chain', reference.chain, trace.chain],
  ] as const;
  return (
    <div className="b7-chart">
      <div className="b7-dna" role="group" aria-label="Choose a template base">
        {Array.from(trace.template.join('')).map((v, i) => (
          <button
            key={i}
            aria-pressed={selected === i}
            data-edited={index === i}
            aria-label={'Base ' + (i + 1) + ' ' + v}
            onClick={() => onSelect(i)}
          >
            {v}
            <small>{i + 1}</small>
          </button>
        ))}
      </div>
      <table aria-label="Original and edited sequences">
        <thead>
          <tr>
            <th>Type</th>
            <th>Original</th>
            {index >= 0 && <th>Edited</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, a, b], r) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              {(index >= 0 ? [a, b] : [a]).map((values, col) => (
                <td key={col}>
                  <div>
                    {[0, 1, 2].map((i) => {
                      const diff = a[i] !== b[i];
                      const value = values[i] ?? '—';
                      return (
                        <span
                          key={i + value}
                          data-change={diff && col === 1}
                          style={{ animationDelay: r * 60 + 'ms' }}
                        >
                          {value}
                        </span>
                      );
                    })}
                  </div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Session7Beneficial(props: SessionComponentProps) {
  const {
    session,
    narrationOn,
    onToggleNarration,
    onOpenCodonChart,
    onAddLabEntry,
    teacherUnlocked,
    onCheer,
  } = props;

  const [step, setStep] = useState(0);
  const [dna, setDNA] = useActivity('dna', referenceDNA, validDNA);
  const [position, setPosition] = useActivity<number | null>(
    'position',
    null,
    optional(integer(8)),
  );
  const [bank] = useState(() => shuffled(['A', 'C', 'G', 'T']));
  const [trials, setTrials] = useActivity<string[]>('trials', [], list(validDNA));
  const [savedTrials, setSavedTrials] = useActivity<string[]>('savedTrials', [], list(validDNA));
  const edit = describeEdit(dna);
  const [caseIndex, setCaseIndex] = useActivity('caseIndex', 0, integer(cases.length - 1));
  const [setting, setSetting] = useActivity('setting', 0, integer(1));
  const [seen, setSeen] = useActivity<number[]>('seen', [], list(integer(7)));
  const [logged, setLogged] = useActivity<number[]>('logged', [], list(integer(3)));
  const [casesOpen, setCasesOpen] = useActivity('casesOpen', false, flag);
  const [stances] = useState(() => shuffled(['Agree', 'Disagree']));
  const [stance, setStance] = useActivity('stance', '', stringValue);
  const [caseNotes, setCaseNotes] = useActivity<Record<string, string>>('caseNotes', {}, textMap);
  const [submitted, setSubmitted] = useActivity('submitted', '', stringValue);
  const current = cases[caseIndex];
  const evidence = caseNotes[current.id] ?? '';
  const both = (i: number) => seen.includes(i * 2) && seen.includes(i * 2 + 1);
  const explored = cases.filter((_, i) => both(i)).length;
  const selectionGuide = (i: number) =>
    'Replace the original ' +
    referenceDNA[i] +
    ' at position ' +
    (i + 1) +
    '. Each test starts from the original.';
  const labPrompt =
    position !== null ? selectionGuide(position) : dna === referenceDNA ? labGuide : edit.message;
  const voice = useLessonVoice(narrationOn, casesOpen ? caseText(caseIndex, setting) : labPrompt);
  const guide = <LessonVoice voice={voice} on={narrationOn} />;

  const quiz = useGuidedCheck(
    props,
    voice,
    step,
    setStep,
    go,
    <details className="discussion text-left">
      <summary>Mutation research assignment</summary>
      <p>
        Research one harmful mutation using a textbook, science article or other reliable secondary
        source. Name the mutation, explain how it affects an organism and cite your source. Present
        a short paragraph or a simple infographic.
      </p>
    </details>,
  );

  const trial = dna === referenceDNA ? trials.at(-1) : dna;
  const comparison = trial ? describeEdit(trial).trace : null;
  const [observations, setObservations] = useActivity<Record<string, string>>(
    'observations',
    {},
    textMap,
  );
  const observation = trial ? (observations[trial] ?? '') : '';
  const response = [stance, evidence.trim(), current.id, trial, observation].join('|');

  const activityDone = explored === 4 && !!stance;
  const max = Math.max(
    props.checkpoint?.unlocked ?? 0,
    teacherUnlocked
      ? 2
      : !trials.length || explored < 4
        ? 0
        : !(submitted === response || activityDone)
          ? 1
          : 2,
  );

  function caseText(i: number, s: number) {
    const c = cases[i];
    return (
      c.title + '. ' + (s === 0 ? c.proteinTrait + ' ' : '') + c.settings[s] + '. ' + c.outcomes[s]
    );
  }

  function visit(i: number, s: number) {
    setCaseIndex(i);
    setSetting(s);
    const id = i * 2 + s;
    if (!seen.includes(id)) {
      setSeen([...seen, id]);
      if (seen.length + 1 === cases.length * 2) onCheer('All 4 cases compared!');
    }
    voice.read(caseText(i, s));
  }

  function go(n: number) {
    if (n === step || (!teacherUnlocked && n > max)) return;
    if (step === 3) quiz.resetScore();
    setStep(n);
    if (n === 0 && casesOpen) visit(caseIndex, setting);
    else voice.read([labPrompt, standGuide, quiz.prompt][n]);
    window.scrollTo(0, 0);
  }

  function next(label: string, click: () => void, disabled = false) {
    return (
      <button className="lesson-next" disabled={disabled} onClick={click}>
        {label}
        <ArrowRight />
      </button>
    );
  }

  function apply(value: string) {
    setDNA(value);
    setPosition(null);
    if (value !== referenceDNA) {
      setTrials((prev) => [...prev.filter((d) => d !== value), value]);
      onCheer('Edit tested!');
    }
    const result = describeEdit(value);
    voice.read(
      result.index < 0 ? labGuide : 'Base ' + (result.index + 1) + ' changed. ' + result.message,
    );
  }

  function saveTrial() {
    onAddLabEntry({
      sessionId: 7,
      sessionTitle: session.title,
      title: 'Wobble lab · base ' + (edit.index + 1),
      originalDna: referenceDNA,
      mutatedDna: dna,
      mrna: edit.trace.codons.join(' '),
      aminoAcids: edit.trace.chain,
      traitOrEffect: edit.message + ' Food model · ' + enzymeScenario(dna).sentence,
      notes:
        'Original mRNA AUG CCU GAA · Met Pro Glu. A short sequence alone cannot establish a trait or survival advantage.',
    });
    setSavedTrials([...savedTrials, dna]);
    onCheer('Saved to Lab Log!');
    voice.read('Comparison saved. ' + edit.message);
  }

  function saveCase() {
    onAddLabEntry({
      sessionId: 7,
      sessionTitle: session.title,
      title: current.title,
      traitOrEffect: current.proteinTrait,
      notes: [
        current.baseline,
        current.dnaChange,
        mechanisms[current.id],
        ...current.settings.map((s, i) => s + ' · ' + current.outcomes[i]),
        current.source,
        current.url,
      ].join('\n'),
    });
    setLogged([...logged, caseIndex]);
    onCheer('Case saved!');
    voice.read('Comparison saved. ' + current.outcomes[setting]);
  }

  function finish() {
    if (response !== submitted) {
      onAddLabEntry({
        sessionId: 7,
        sessionTitle: session.title,
        title: 'Mutation in real life',
        originalDna: trial ? referenceDNA : undefined,
        mutatedDna: trial,
        mrna: comparison?.codons.join(' '),
        aminoAcids: comparison?.chain,
        notes: [
          comparison && 'Lab model · Original AUG CCU GAA → Met Pro Glu',
          comparison &&
            'Mutated ' +
              comparison.codons.join(' ') +
              ' → ' +
              (comparison.chain.join(' ') || 'No start'),
          trial && 'Hypothetical food model · ' + enzymeScenario(trial).sentence,
          observation.trim(),
          'Real-life comparison · ' + current.title,
          current.baseline,
          current.dnaChange,
          mechanisms[current.id],
          current.proteinTrait,
          ...current.settings.map((s, i) => s + ' · ' + current.outcomes[i]),
          standGuide + ' ' + stance,
          current.title + ' · ' + (evidence.trim() || 'Discussed with a partner'),
          current.source + ' · ' + current.url,
        ]
          .filter(Boolean)
          .join('\n'),
      });
      setSubmitted(response);
    }
    go(2);
  }

  const environments = (
    <span className="b7-options b7-environments" role="group" aria-label="Environment">
      {current.settings.map((name, i) => (
        <button key={name} aria-pressed={setting === i} onClick={() => visit(caseIndex, i)}>
          {name}
        </button>
      ))}
    </span>
  );

  return (
    <div className="anatomy organization beneficial">
      <div className="flex items-center justify-between gap-2">
        <LessonTitle lesson={{ ...props, cheerMessage: null }} />
        <VoiceSwitch on={narrationOn} toggle={onToggleNarration} />
      </div>
      <nav aria-label="Lesson activities" className="org-progress">
        {session.stepLabels.map((label, i) => {
          const locked = !teacherUnlocked && i > max;
          const completed =
            (i === 2 && step === 3) ||
            (i === 0 && trials.length > 0 && explored === 4) ||
            (i === 1 && (submitted === response || activityDone));
          return (
            <button
              key={label}
              aria-label={label}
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
              {label}
            </button>
          );
        })}
      </nav>

      {step === 0 && !casesOpen && (
        <Panel
          title="Wobble lab"
          status={trials.length === 1 ? '1 edit tested' : trials.length + ' edits tested'}
        >
          <div className="b7-options three" role="group" aria-label="Example edits">
            {examples.map((e) => (
              <button key={e.title} aria-pressed={dna === e.dna} onClick={() => apply(e.dna)}>
                {e.title}
              </button>
            ))}
          </div>
          <LabModel
            lesson={props}
            title="Codon translation"
            model={{ kind: 'expression', dna, round: 6, edit: edit.index }}
            keepDiagram
          >
            <Comparison
              trace={edit.trace}
              index={edit.index}
              selected={position}
              onSelect={(i) => {
                setPosition(i);
                voice.read(selectionGuide(i));
              }}
            />
          </LabModel>
          {position !== null && (
            <div className="b7-options three" role="group" aria-label="Replacement base">
              {bank
                .filter((v) => v !== referenceDNA[position])
                .map((v) => (
                  <button
                    key={v}
                    onClick={() =>
                      apply(referenceDNA.slice(0, position) + v + referenceDNA.slice(position + 1))
                    }
                  >
                    {v}
                  </button>
                ))}
            </div>
          )}
          {guide}
          <div className="b7-tools">
            <button
              data-codon-trigger=""
              onClick={() => {
                voice.stop();
                onOpenCodonChart(edit.trace.codons[edit.group] ?? 'CCU');
              }}
            >
              Codon chart
            </button>
            <button
              disabled={dna === referenceDNA && position === null}
              onClick={() => apply(referenceDNA)}
            >
              Reset
            </button>
            {edit.index >= 0 && (
              <button disabled={savedTrials.includes(dna)} onClick={saveTrial}>
                {savedTrials.includes(dna) ? 'Saved' : 'Save run'}
              </button>
            )}
          </div>
          {edit.index >= 0 && <FoodComparison dna={dna} />}
          {(trials.length > 0 || teacherUnlocked) &&
            next('Explore real-life cases', () => {
              setCasesOpen(true);
              visit(caseIndex, setting);
              window.scrollTo(0, 0);
            })}
          <details className="discussion">
            <summary>Read the comparison chart</summary>
            <p>
              Read template DNA from 3′ to 5′ and mRNA from 5′ to 3′. The tRNA row shows one
              possible complementary anticodon from 3′ to 5′. Wobble can let one tRNA recognize
              several codons.
            </p>
            <p>
              A dash means no anticodon or amino acid is shown. STOP ends translation. Three codons
              alone cannot predict a trait. The sugar example assumes a change in enzyme function to
              show why the environment matters.
            </p>
          </details>
        </Panel>
      )}

      {step === 0 && casesOpen && (
        <Panel title="When does it help?" status={explored + ' of 4 compared'}>
          <div
            className="b7-options four"
            role="group"
            aria-label="Compare both environments for each case"
          >
            {caseLabels.map((name, i) => (
              <button
                key={name}
                aria-pressed={caseIndex === i}
                data-done={both(i)}
                aria-label={name + (both(i) ? ', compared' : '')}
                onClick={() => visit(i, i === caseIndex ? setting : 0)}
              >
                {name}
              </button>
            ))}
          </div>
          <div className="b7-scene">
            <LabModel
              lesson={props}
              title={current.title}
              model={{
                kind: 'environment',
                index: caseIndex,
                present: setting === 0,
                both: both(caseIndex),
              }}
              legend={environments}
            >
              {both(caseIndex) ? (
                <div className="lab-pair">
                  {current.settings.map((name, i) => (
                    <figure key={name} aria-label={name}>
                      <BenefitArt index={caseIndex} present={i === 0} />
                    </figure>
                  ))}
                </div>
              ) : (
                <BenefitArt key={current.id + setting} index={caseIndex} present={setting === 0} />
              )}
              {environments}
            </LabModel>
            <p>
              {current.dnaChange} {mechanisms[current.id]}
            </p>
            <p>{current.proteinTrait}</p>
          </div>
          <LessonVoice
            voice={{
              ...voice,
              caption:
                voice.caption === caseText(caseIndex, setting)
                  ? current.outcomes[setting]
                  : voice.caption,
            }}
            on={narrationOn}
          />
          {!both(caseIndex) && (
            <p className="b7-prompt">
              Select “{current.settings[setting === 0 ? 1 : 0]}” to compare.
            </p>
          )}
          {both(caseIndex) && (
            <>
              {next(explored === 4 ? 'Take a stand' : 'Next case', () => {
                if (explored === 4) {
                  go(1);
                } else
                  visit(
                    cases.findIndex((_, i) => !both(i)),
                    0,
                  );
                window.scrollTo(0, 0);
              })}
              <button className="b7-save" disabled={logged.includes(caseIndex)} onClick={saveCase}>
                {logged.includes(caseIndex) ? 'Comparison saved' : 'Save comparison'}
              </button>
            </>
          )}
          <button
            className="b7-save"
            onClick={() => {
              setCasesOpen(false);
              voice.read(labPrompt);
              window.scrollTo(0, 0);
            }}
          >
            Back to DNA lab
          </button>
          <details className="discussion" key={current.id}>
            <summary>Baseline and evidence</summary>
            <p>{current.baseline}</p>
            <p>The model shows objects at different scales.</p>
            <p>Check the author, evidence and context before accepting the claim.</p>
            <a href={current.url} target="_blank" rel="noreferrer">
              {current.source} <ExternalLink size={13} />
            </a>
          </details>
        </Panel>
      )}

      {step === 1 && (
        <Panel title="Take a stand" status="Pair discussion">
          <p>
            A beneficial mutation improves survival or reproduction in a particular environment.
            Natural selection can make helpful traits more common over generations.
          </p>
          {guide}
          <div className="b7-options" role="group" aria-label="Your position">
            {stances.map((v) => (
              <button key={v} aria-pressed={stance === v} onClick={() => setStance(v)}>
                {v}
              </button>
            ))}
          </div>
          <strong id="support-case">Which case supports your view?</strong>
          <div className="b7-options four" role="group" aria-labelledby="support-case">
            {caseLabels.map((v, i) => (
              <button key={v} aria-pressed={i === caseIndex} onClick={() => setCaseIndex(i)}>
                {v}
              </button>
            ))}
          </div>
          <label>
            My evidence (or discuss aloud)
            <GrowingTextarea
              rows={2}
              maxLength={600}
              placeholder="Where does the trait help? When might that change?"
              value={evidence}
              onChange={(e) => setCaseNotes({ ...caseNotes, [current.id]: e.target.value })}
            />
          </label>
          <section className="discussion" aria-label="Partner chart">
            {trial && comparison && (
              <>
                <FoodComparison dna={trial} includeSequence />
                <label>
                  What changed in the codons and chain?
                  <GrowingTextarea
                    rows={2}
                    maxLength={400}
                    value={observation}
                    onChange={(e) => setObservations({ ...observations, [trial]: e.target.value })}
                  />
                </label>
              </>
            )}
            <table className="b7-chart">
              <caption>Real-life comparison · {current.title}</caption>
              <tbody>
                <tr>
                  <th scope="row">Baseline</th>
                  <td>{current.baseline}</td>
                </tr>
                <tr>
                  <th scope="row">Variant</th>
                  <td>
                    {current.dnaChange} {mechanisms[current.id]}
                  </td>
                </tr>
                <tr>
                  <th scope="row">Trait</th>
                  <td>{current.proteinTrait}</td>
                </tr>
                {current.settings.map((s, i) => (
                  <tr key={s}>
                    <th scope="row">{s}</th>
                    <td>{current.outcomes[i]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p>{notes}</p>
          </section>
          {next(
            evidence.trim() ? 'Save and start check' : 'Start knowledge check',
            finish,
            !stance && !teacherUnlocked,
          )}
          <button
            className="b7-save"
            onClick={() => {
              setCasesOpen(true);
              setStep(0);
              visit(caseIndex, 0);
              window.scrollTo(0, 0);
            }}
          >
            Review cases
          </button>
        </Panel>
      )}
      {quiz.content}
    </div>
  );
}
