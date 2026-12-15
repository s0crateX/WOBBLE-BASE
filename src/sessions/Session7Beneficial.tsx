import { GrowingTextarea } from '../components/GrowingTextarea';
import { useState, type ReactNode } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  LockKeyhole,
  RotateCcw,
} from 'lucide-react';
import { LessonVoice, LessonTitle, VoiceSwitch } from '../components/LessonVoice';
import { useLessonVoice } from '../hooks/useLessonVoice';
import { useGuidedCheck } from '../components/GuidedCheck';
import { BenefitArt, RecallArt } from '../components/BenefitArt';
import { BENEFICIAL_CASES as cases } from '../lib/curriculum';
import { referenceDNA, reference, describeEdit, examples, type traceSequence } from '../lib/wobble';
import { shuffled, shuffleQuiz } from '../lib/shuffle';
import { playSuccessSfx, playErrorSfx } from '../lib/audio';
import type { SessionComponentProps } from './types';
import './anatomy.css';
import './organization.css';
import './chromosomes.css';
import './beneficial.css';

const causes = ['Radiation', 'Chemicals', 'Infectious agents', 'Copying errors'];
const recall = [
  [
    'radiation',
    'Sunlight',
    'Ultraviolet rays from the sun are radiation.',
    'Think about the energy carried by light.',
  ],
  [
    'chemical',
    'Cigarette smoke',
    'Cigarette smoke contains chemicals that can damage DNA.',
    'Think about the substances carried in smoke.',
  ],
  [
    'infectious',
    'Virus',
    'Some viruses can disrupt genetic material in a cell.',
    'Which category includes viruses?',
  ],
  [
    'copying',
    'DNA being copied',
    'The highlighted bases do not pair correctly. An uncorrected mistake may become a mutation.',
    'Look for a mismatch in the new strand.',
  ],
] as const;
const claim = 'All mutations are harmful.';
const claimGuide = 'Do you trust this claim? Vote, then share one reason with a partner.';
const labGuide =
  'Compare the original with one base change. You can also try another edit to compare outcomes.';
const standGuide =
  'A mutation helps only when its environment rewards the trait. If conditions change, it could become neutral or harmful. Do you agree? Use one case as evidence.';
const caseLabels = ['Lactase', 'Sickle trait', 'CCR5', 'Nylon'];

const notes =
  'Trade charts with a partner. Check the protein change and whether the environmental effect makes sense.';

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
            <th>Step</th>
            <th>Original</th>
            <th>Edited</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, a, b], r) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              {[a, b].map((values, col) => (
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
  } = props;
  const [step, setStep] = useState(0);
  const [questions] = useState(() =>
    shuffleQuiz(
      recall.map(([, label, explanation, hint], i) => ({
        prompt: label + '. Which cause of mutation does this picture show?',
        options: causes,
        answerIndex: i,
        explanation,
        hint,
      })),
    ),
  );
  const [item, setItem] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const question = questions[item];
  const right = pick === question.answerIndex;
  const recalled = item === questions.length - 1 && right;
  const [votes] = useState(() => shuffled(['Agree', 'Disagree', 'Unsure']));
  const [vote, setVote] = useState('');
  const [reason, setReason] = useState('');
  const [dna, setDNA] = useState(referenceDNA);
  const [position, setPosition] = useState<number | null>(null);
  const [bank] = useState(() => shuffled(['A', 'C', 'G', 'T']));
  const [trials, setTrials] = useState<string[]>([]);
  const [savedTrials, setSavedTrials] = useState<string[]>([]);
  const edit = describeEdit(dna);
  const silent = trials.some((v) => describeEdit(v).same);
  const changed = trials.some((v) => !describeEdit(v).same);
  const [caseIndex, setCaseIndex] = useState(0);
  const [setting, setSetting] = useState(0);
  const [seen, setSeen] = useState<number[]>([]);
  const [logged, setLogged] = useState<number[]>([]);
  const [discussion, setDiscussion] = useState(false);
  const [stances] = useState(() => shuffled(['Agree', 'Disagree']));
  const [stance, setStance] = useState('');
  const [caseNotes, setCaseNotes] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState('');
  const current = cases[caseIndex];
  const evidence = caseNotes[current.id] ?? '';
  const both = (i: number) => seen.includes(i * 2) && seen.includes(i * 2 + 1);
  const explored = cases.filter((_, i) => both(i)).length;
  const voice = useLessonVoice(narrationOn, questions[0].prompt);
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
  const [observations, setObservations] = useState<Record<string, string>>({});
  const observation = trial ? (observations[trial] ?? '') : '';
  const response = [
    vote,
    reason.trim(),
    stance,
    evidence.trim(),
    current.id,
    trial,
    observation,
  ].join('|');
  const max = Math.max(props.checkpoint?.unlocked ?? 0, teacherUnlocked
    ? 4
    : !recalled
      ? 0
      : !vote
        ? 1
        : !trials.length
          ? 2
          : submitted !== response
            ? 3
            : 4);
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
    setSeen((prev) => (prev.includes(id) ? prev : [...prev, id]));
    voice.read(caseText(i, s));
  }
  function go(n: number) {
    if (n === step) return;
    if (step === 5) quiz.resetScore();
    setStep(n);
    if (n === 3 && !discussion) visit(caseIndex, setting);
    else
      voice.read(
        [
          right ? question.explanation : pick === null ? question.prompt : question.hint,
          claim + ' ' + claimGuide,
          dna === referenceDNA ? labGuide : edit.message,
          standGuide,
          quiz.prompt,
        ][n],
      );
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
  function choose(i: number) {
    setPick(i);
    if (i === question.answerIndex) {
      playSuccessSfx();
      voice.read('Correct. ' + question.explanation);
    } else {
      playErrorSfx();
      voice.read('Try again. ' + question.hint);
    }
  }
  function apply(value: string) {
    setDNA(value);
    setPosition(null);
    if (value !== referenceDNA)
      setTrials((prev) => (prev.includes(value) ? prev : [...prev, value]));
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
      traitOrEffect: edit.message,
      notes:
        'Original mRNA AUG CCU GAA · Met Pro Glu. A short sequence alone cannot establish a trait or survival advantage.',
    });
    setSavedTrials([...savedTrials, dna]);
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
        ...current.settings.map((s, i) => s + ' · ' + current.outcomes[i]),
        current.source,
        current.url,
      ].join('\n'),
    });
    setLogged([...logged, caseIndex]);
    voice.read('Both environments saved in your Lab Log. ' + notes);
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
          claim + ' ' + vote,
          reason.trim(),
          comparison && 'Lab model · Original AUG CCU GAA → Met Pro Glu',
          comparison &&
            'Mutated ' +
              comparison.codons.join(' ') +
              ' → ' +
              (comparison.chain.join(' ') || 'No start'),
          observation.trim(),
          current.baseline,
          current.dnaChange,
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
    go(4);
  }
  return (
    <div className="anatomy organization beneficial">
      <div className="flex items-center justify-between gap-2">
        <LessonTitle lesson={props} />
        <VoiceSwitch on={narrationOn} toggle={onToggleNarration} />
      </div>
      <nav aria-label="Lesson activities" className="org-progress">
        {[...session.stepLabels, 'Check'].map((label, i) => (
          <button
            key={label}
            aria-label={label}
            disabled={i > max}
            aria-current={Math.min(step, 4) === i ? 'step' : undefined}
            onClick={() => go(i)}
          >
            {i > max ? (
              <LockKeyhole size={12} />
            ) : i < step ? (
              <CheckCircle2 size={14} />
            ) : (
              <b>{i + 1}</b>
            )}
            {label}
          </button>
        ))}
      </nav>
      {step === 0 && (
        <Panel title="What’s the cause?" status={item + 1 + ' of 4'}>
          <progress
            className="w-full h-2"
            aria-label="Pictures identified"
            value={item + Number(right)}
            max={4}
          />
          <div key={item} className="b7-fade">
            <RecallArt cause={recall[item][0]} />
          </div>
          {guide}
          {right ? (
            next(recalled ? 'Investigate a claim' : 'Next picture', () => {
              if (recalled) {
                go(1);
                return;
              }
              setItem(item + 1);
              setPick(null);
              voice.read(questions[item + 1].prompt);
              window.scrollTo(0, 0);
            })
          ) : (
            <div className="b7-options">
              {question.options.map((v, i) => (
                <button key={v} data-wrong={pick === i} onClick={() => choose(i)}>
                  {v}
                </button>
              ))}
            </div>
          )}
        </Panel>
      )}
      {step === 1 && (
        <Panel title="Can we trust this claim?" status="Pair work">
          <blockquote>“{claim}”</blockquote>
          <div className="b7-options three">
            {votes.map((v) => (
              <button
                key={v}
                aria-pressed={vote === v}
                onClick={() => {
                  setVote(v);
                  voice.read(
                    'You chose ' +
                      v +
                      '. Share one reason with a partner. Look for evidence as you explore.',
                  );
                }}
              >
                {v}
              </button>
            ))}
          </div>
          <LessonVoice
            voice={{ ...voice, caption: voice.caption.replace(claim + ' ', '') }}
            on={narrationOn}
          />
          <label>
            My reason
            <GrowingTextarea
              rows={2}
              value={reason}
              maxLength={450}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Write here or explain aloud."
            />
          </label>
          {next('Test the claim', () => go(2), !vote)}
        </Panel>
      )}
      {step === 2 && (
        <Panel
          title="Wobble lab"
          status={trials.length === 1 ? '1 edit tested' : trials.length + ' edits tested'}
        >
          <div className="b7-options three">
            {examples.map((e) => (
              <button key={e.title} aria-pressed={dna === e.dna} onClick={() => apply(e.dna)}>
                {e.title}
              </button>
            ))}
          </div>
          <Comparison
            trace={edit.trace}
            index={edit.index}
            selected={position}
            onSelect={(i) => {
              setPosition(i);
              voice.read(
                'Replace the original ' +
                  referenceDNA[i] +
                  ' at position ' +
                  (i + 1) +
                  '. Each test starts from the original.',
              );
            }}
          />
          {position !== null && (
            <div className="b7-options three">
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
              onClick={() => {
                voice.stop();
                onOpenCodonChart(edit.trace.codons[edit.group] ?? 'CCU');
              }}
            >
              <BookOpen size={15} />
              Codon chart
            </button>
            <button
              disabled={dna === referenceDNA && position === null}
              onClick={() => apply(referenceDNA)}
            >
              <RotateCcw size={14} />
              Reset
            </button>
            {edit.index >= 0 && (
              <button disabled={savedTrials.includes(dna)} onClick={saveTrial}>
                {savedTrials.includes(dna) ? 'Saved' : 'Save run'}
              </button>
            )}
          </div>
          {trials.length > 0 && next('Explore real-life cases', () => go(3))}
          {!(silent && changed) && (
            <p className="b7-task">
              {silent
                ? 'Optional · Try “New amino acid” to compare a different outcome.'
                : changed
                  ? 'Optional · Try “Silent” to find a change that keeps the same chain.'
                  : 'Choose a preset or edit one base.'}
            </p>
          )}
          <details className="discussion">
            <summary>Read the comparison chart</summary>
            <p>
              Read template DNA from 3′ to 5′ and mRNA from 5′ to 3′. The tRNA row shows one
              possible complementary anticodon from 3′ to 5′. Wobble can let one tRNA recognize
              several codons.
            </p>
            <p>
              A dash means no anticodon or amino acid is shown. STOP ends translation. A three-codon
              example alone cannot predict a trait.
            </p>
          </details>
        </Panel>
      )}

      {step === 3 && !discussion && (
        <Panel title="When does it help?" status={explored + ' of 4 compared'}>
          <div className="b7-options four">
            {caseLabels.map((name, i) => (
              <button
                key={name}
                aria-pressed={caseIndex === i}
                data-done={both(i)}
                onClick={() => visit(i, 0)}
              >
                {name}
              </button>
            ))}
          </div>
          <div className="b7-scene">
            <BenefitArt key={current.id + setting} index={caseIndex} present={setting === 0} />
            <h3>{current.title}</h3>
            <p>{current.proteinTrait}</p>
          </div>
          <div className="b7-options" aria-label="Environment">
            {current.settings.map((s, i) => (
              <button key={s} aria-pressed={i === setting} onClick={() => visit(caseIndex, i)}>
                {s}
              </button>
            ))}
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
          {!both(caseIndex) ? (
            <p className="b7-task">Switch environments to compare the same trait.</p>
          ) : (
            <>
              {next(explored === 4 ? 'Take a stand' : 'Next case', () => {
                if (explored === 4) {
                  setDiscussion(true);
                  voice.read(standGuide);
                } else
                  visit(
                    cases.findIndex((_, i) => !both(i)),
                    0,
                  );
                window.scrollTo(0, 0);
              })}
              <button className="b7-save" disabled={logged.includes(caseIndex)} onClick={saveCase}>
                {logged.includes(caseIndex) ? 'Comparison saved' : 'Save both settings to Lab Log'}
              </button>
            </>
          )}
          <details className="discussion" key={caseIndex}>
            <summary>DNA change and evidence</summary>
            <p>{current.dnaChange}</p>
            <p>Check the author, evidence and context before accepting the claim.</p>
            <a href={current.url} target="_blank" rel="noreferrer">
              {current.source} <ExternalLink size={13} />
            </a>
          </details>
        </Panel>
      )}
      {step === 3 && discussion && (
        <Panel title="Mutation in real life" status="Pair discussion">
          <p>
            A beneficial mutation improves survival or reproduction in a particular environment.
            Natural selection can make helpful traits more common over generations.
          </p>
          {guide}
          <div className="b7-options">
            {stances.map((v) => (
              <button key={v} aria-pressed={stance === v} onClick={() => setStance(v)}>
                {v}
              </button>
            ))}
          </div>
          <label>Which case supports your view?</label>
          <div className="b7-options four">
            {caseLabels.map((v, i) => (
              <button key={v} aria-pressed={i === caseIndex} onClick={() => setCaseIndex(i)}>
                {v}
              </button>
            ))}
          </div>
          <label>
            My evidence
            <GrowingTextarea
              rows={2}
              maxLength={600}
              placeholder="Where does the trait help? When might that change?"
              value={evidence}
              onChange={(e) => setCaseNotes({ ...caseNotes, [current.id]: e.target.value })}
            />
          </label>
          <details className="discussion">
            <summary>Partner chart and first vote</summary>
            {trial && comparison && (
              <>
                <table className="b7-chart">
                  <thead>
                    <tr>
                      <th>Model</th>
                      <th>mRNA</th>
                      <th>Chain</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th>Normal</th>
                      <td>{reference.codons.join(' ')}</td>
                      <td>{reference.chain.join(' ')}</td>
                    </tr>
                    <tr>
                      <th>Mutated</th>
                      <td>{comparison.codons.join(' ')}</td>
                      <td>{comparison.chain.join(' ') || 'No start'}</td>
                    </tr>
                  </tbody>
                </table>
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
              <caption>Separate case study · {current.title}</caption>
              <tbody>
                <tr>
                  <th scope="row">Baseline</th>
                  <td>{current.baseline}</td>
                </tr>
                <tr>
                  <th scope="row">Variant</th>
                  <td>
                    {current.dnaChange} {current.proteinTrait}
                  </td>
                </tr>
              </tbody>
            </table>
            {current.settings.map((s, i) => (
              <p key={s}>
                <strong>{s}</strong> · {current.outcomes[i]}
              </p>
            ))}
            <p>{notes}</p>
            <p>How did changing one base show why mutations aren’t automatically good or bad?</p>
            <p>
              “{claim}” You chose {vote || 'no answer'}. {reason}
            </p>
            <p>
              Does a beneficial mutation help everyone, everywhere? Could it become unhelpful in the
              future? Why?
            </p>
          </details>
          {next(
            evidence.trim() ? 'Save and start check' : 'I shared my evidence aloud',
            finish,
            !stance,
          )}
          <button
            className="b7-save"
            onClick={() => {
              setDiscussion(false);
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
