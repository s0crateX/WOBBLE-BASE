import { OfflineStatus } from './OfflineStatus';
import { FloatingBubbles, WobbleMascot } from './SharedUI';
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Dna,
  Lock,
  Sparkles,
  HardDrive,
} from 'lucide-react';
import { useState } from 'react';
import { GENE_SCENARIOS, SESSIONS } from '../lib/curriculum';
import { completedCount, type WobbleStoreState } from '../lib/storage';
import { playTapSfx } from '../lib/audio';
import './home.css';

const names = [
  'Helix Explorer',
  'Codon Scout',
  'Gene Detective',
  'Base Builder',
  'Ribbon Runner',
  'Team Nucleotide',
];

const dnaBaseChips = [
  { letter: 'A', bg: '#2fa8ff', delay: '0ms' },
  { letter: 'T', bg: '#ffd23f', delay: '55ms' },
  { letter: 'C', bg: '#ff4fa3', delay: '110ms' },
  { letter: 'G', bg: '#3ddc97', delay: '165ms' },
];

const titleColors = ['#e0237f', '#2fa8ff', '#7c5cff', '#0f8f55', '#ff8a2b', '#e0237f'];

function HelixArt() {
  return (
    <svg className="home-helix" aria-hidden="true" viewBox="0 0 240 128" fill="none">
      <g transform="rotate(-22 120 64)" strokeLinecap="round">
        {Array.from({ length: 23 }, (_, i) => {
          const x = 10 + i * 10,
            y = 33 * Math.cos(((x - 20) * Math.PI) / 100);
          return (
            <g key={x} strokeWidth="6">
              <path d={'M' + x + ' ' + (64 - y) + 'V64'} stroke={i % 2 ? '#ffbd49' : '#41b8df'} />
              <path d={'M' + x + ' 64V' + (64 + y)} stroke={i % 2 ? '#fd6598' : '#2dc9ad'} />
            </g>
          );
        })}
        <path
          d="M-10 45 Q5 31 20 31 C60 31 80 97 120 97 S180 31 220 31 Q235 31 250 45"
          stroke="#5336b5"
          strokeWidth="10"
        />
        <path
          d="M-10 83 Q5 97 20 97 C60 97 80 31 120 31 S180 97 220 97 Q235 97 250 83"
          stroke="#9670f9"
          strokeWidth="10"
        />
        <path d="M139 92 C166 76 174 46 202 35" stroke="#5336b5" strokeWidth="10" />
      </g>
    </svg>
  );
}

export function Welcome({ start }: { start: (name: string) => void }) {
  const [draft, edit] = useState('');
  const [error, setError] = useState(false);
  return (
    <main className="home-entry">
      <FloatingBubbles />
      <div className="wb-card home-welcome">
        <div className="home-art">
          <div className="home-brand">
            <span className="home-brand-badge" aria-hidden="true">
              <Dna size={18} />
            </span>
            <span className="home-wordmark" aria-label="WOBBLE BASE">
              {'WOBBLE BASE'.split('').map((ch, idx) =>
                ch === ' ' ? (
                  <span key={idx} className="w-1.5" />
                ) : (
                  <span key={idx} style={{ color: titleColors[idx % titleColors.length] }}>
                    {ch}
                  </span>
                ),
              )}
            </span>
          </div>
          <div className="home-art-meta">
            <div className="home-base-pills" aria-hidden="true">
              {dnaBaseChips.map((chip) => (
                <span
                  key={chip.letter}
                  className="wb-base-wobble"
                  style={{ backgroundColor: chip.bg, animationDelay: chip.delay }}
                >
                  {chip.letter}
                </span>
              ))}
            </div>
            <OfflineStatus />
          </div>
          <div className="home-mascot-corner">
            <WobbleMascot size={58} />
          </div>
          <HelixArt />
        </div>
        <div className="home-intro">
          <h1>DNA, genes &amp; mutations</h1>
          <p className="home-subtitle">Grade 9 Science · 8 interactive sessions</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.trim()) {
                setError(true);
                e.currentTarget.querySelector('input')?.focus();
                return;
              }
              start(draft.trim());
            }}
          >
            <div className="home-line">
              <label htmlFor="wb-nickname">Nickname or group</label>
              <button
                type="button"
                className="home-link"
                onClick={() => {
                  playTapSfx();
                  const pool = names.filter((name) => name !== draft);
                  edit(pool[Math.floor(Math.random() * pool.length)]);
                  setError(false);
                }}
              >
                <Sparkles size={14} aria-hidden="true" /> Suggest name
              </button>
            </div>
            <input
              id="wb-nickname"
              autoComplete="off"
              maxLength={24}
              value={draft}
              aria-invalid={error}
              aria-describedby={error ? 'nick-error' : 'nick-note'}
              onChange={(e) => {
                edit(e.target.value);
                setError(false);
              }}
              placeholder="Alex or Group 2"
            />
            {error && (
              <p id="nick-error" role="alert">
                Enter a name or tap Suggest name.
              </p>
            )}
            <button type="submit" className="wb-btn home-action">
              Open sessions <ArrowRight size={17} />
            </button>
          </form>
          <p id="nick-note">
            <HardDrive size={14} aria-hidden="true" /> Progress autosaves in this browser
          </p>
        </div>
      </div>
    </main>
  );
}

const lessons = [
  'Explore the 3D helix and label its parts.',
  'Zoom from a cell to a gene in 3D.',
  'Trace a gene to a trait using codons.',
  'Unzip, build and seal DNA strands.',
  'Swap, add or remove a DNA base.',
  'Identify chromosome changes and causes.',
  'Explore when a mutation helps.',
  'Compare four genes and their effects.',
] as const;

export function SessionHub({
  store,
  teacherDemo,
  openSession,
}: {
  store: WobbleStoreState;
  teacherDemo: boolean;
  openSession: (id: number) => void;
}) {
  const count = completedCount(store);
  const next = SESSIONS[store.highestCompleted];
  const badges = GENE_SCENARIOS.filter((g) => store.geneBadges[g.id]);
  const pct = Math.round((count / 8) * 100);
  return (
    <div className="session-home">
      <section className="wb-card home-progress">
        <div className="home-progress-hero">
          <WobbleMascot size={54} mood={count === 8 ? 'cheer' : 'happy'} bob={false} />
          <div className="home-progress-copy">
            <div className="home-line">
              <h1>{teacherDemo ? 'Teacher demo' : `Hi, ${store.nickname}!`}</h1>
              {teacherDemo && (
                <a href="/" className="home-link">
                  Exit teacher mode
                </a>
              )}
            </div>
            <p className="home-subtitle">Grade 9 Science · DNA, Genes &amp; Mutations</p>
            {store.teacherUnlockedAll && <p className="home-unlocked">All sessions unlocked</p>}
            {!teacherDemo && count > 0 && next && (
              <button className="home-link" onClick={() => openSession(next.id)}>
                {store.checkpoint ? 'Resume' : 'Continue'} session {next.id}{' '}
                <ArrowRight size={14} />
              </button>
            )}
          </div>
        </div>
        <div className="home-track">
          <div className="home-line">
            <strong>{count} of 8 sessions complete</strong>
            <span>{pct}%</span>
          </div>
          <div
            className="home-rainbow-bar"
            role="progressbar"
            aria-label="Sessions complete"
            aria-valuemin={0}
            aria-valuemax={8}
            aria-valuenow={count}
          >
            <span style={{ transform: `scaleX(${count / SESSIONS.length})` }} />
          </div>
          <div className="home-badges">
            <strong>Gene badges {badges.length}/4</strong>
            {GENE_SCENARIOS.map((g) => (
              <span data-earned={store.geneBadges[g.id]} key={g.id}>
                {store.geneBadges[g.id] && <i className="sr-only">Earned </i>}
                {g.id}
              </span>
            ))}
          </div>
        </div>
      </section>

      <div className="home-section">
        <h2>Lab sessions</h2>
        <details className="lab-how">
          <summary>How to play</summary>
          <ol>
            <li>
              <strong>Explore</strong> · Follow Wobble’s hints and try the model. Drag 3D models to
              rotate them.
            </li>
            <li>
              <strong>Activity</strong> · Use what you discovered to solve the challenge.
            </li>
            <li>
              <strong>Check</strong> · Pick A, B, C or D. If you miss one, read the hint and try
              again.
            </li>
          </ol>
          <p>
            Use the voice button to listen or read along silently. Finish the check to open the next
            session.
          </p>
        </details>
      </div>

      <section aria-label="Lab sessions" className="home-cards">
        {SESSIONS.map((s, i) => {
          const completed =
            s.id <= store.highestCompleted || !!store.extraCompleted?.includes(s.id);
          const available = store.teacherUnlockedAll || completed || s === next;
          const current = !store.teacherUnlockedAll && s === next;
          const description = lessons[i];
          return (
            <button
              type="button"
              className="home-session"
              key={s.id}
              disabled={!available}
              aria-current={current ? 'step' : undefined}
              data-completed={completed}
              style={{ '--card-accent': s.accent } as React.CSSProperties}
              onClick={() => openSession(s.id)}
            >
              <span className="home-num" style={{ backgroundColor: s.accent }}>
                {s.id}
              </span>
              <span className="home-copy">
                <span className="home-session-title">{s.title}</span>
                <span className="home-session-desc">{description}</span>
              </span>
              {current ? (
                <span className="home-next">
                  {count ? 'Up next' : store.checkpoint ? 'Resume' : 'Start'}
                </span>
              ) : completed ? (
                <CheckCircle2 size={18} color="#097556" aria-label="Completed" role="img" />
              ) : available ? (
                <ChevronRight size={17} aria-hidden="true" />
              ) : (
                <Lock
                  size={15}
                  role="img"
                  aria-label={'Complete session ' + (s.id - 1) + ' to unlock'}
                />
              )}
            </button>
          );
        })}
      </section>
    </div>
  );
}
