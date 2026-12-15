import { OfflineStatus } from './OfflineStatus';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronRight,
  Dna,
  Lock,
  Sparkles,
  HardDrive,
  Layers,
  Binary,
  Copy,
  Replace,
  Split,
  Sprout,
  Microscope,
} from 'lucide-react';
import { useState } from 'react';
import { GENE_SCENARIOS, SESSIONS } from '../lib/curriculum';
import type { WobbleStoreState } from '../lib/storage';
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
      <div className="wb-card home-welcome">
        <div className="home-art">
          <div className="home-brand">
            <Dna size={23} />
            WOBBLE BASE
          </div>
          <OfflineStatus />
          <HelixArt />
        </div>
        <div className="home-intro">
          <p className="home-kicker">Grade 9 Science · 8 sessions</p>
          <h1>DNA, genes &amp; mutations</h1>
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
            <button type="submit" className="home-action">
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
  [Dna, 'Build and label a double helix.'],
  [Layers, 'Arrange the levels from cell to gene.'],
  [Binary, 'Translate codons and compare traits.'],
  [Copy, 'Unzip, build and seal DNA strands.'],
  [Replace, 'Swap, add or remove a DNA base.'],
  [Split, 'Sort chromosome changes and their causes.'],
  [Sprout, 'Explore when a mutation helps.'],
  [Microscope, 'Compare four genes and their effects.'],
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
  const count = store.highestCompleted;
  const next = SESSIONS[count];
  const badges = GENE_SCENARIOS.filter((g) => store.geneBadges[g.id]);
  return (
    <div className="session-home">
      <section className="wb-card home-progress">
        <div className="home-line">
          <div>
            <p className="home-kicker">Grade 9 Science</p>
            <h1>{teacherDemo ? 'Teacher demo' : store.nickname}</h1>
            <OfflineStatus />
          </div>
          {teacherDemo && (
            <a href="/" className="home-link">
              Exit teacher mode
            </a>
          )}
        </div>
        <div className="home-track">
          <div className="home-line">
            <strong>{count} of 8 sessions complete</strong>
            <span>{Math.round((count / 8) * 100)}%</span>
          </div>
          <progress value={count} max={8} aria-label="Sessions complete" />
          <div className="home-badges">
            <Award size={15} />
            Gene badges {badges.length}/4
            {GENE_SCENARIOS.map((g) => (
              <span data-earned={store.geneBadges[g.id]} key={g.id}>
                {store.geneBadges[g.id] && <CheckCircle2 size={12} />}
                {g.id}
              </span>
            ))}
          </div>
        </div>
      </section>
      <div className="home-line home-section">
        <h2>Lab sessions</h2>
        {store.teacherUnlockedAll ? (
          <span>All sessions unlocked</span>
        ) : next ? (
          <button className="home-link" onClick={() => openSession(next.id)}>
            {store.checkpoint ? 'Resume' : count ? 'Continue' : 'Start'} session {next.id}
            <ArrowRight size={15} />
          </button>
        ) : (
          <span>All sessions complete</span>
        )}
      </div>
      <section aria-label="Lab sessions" className="home-cards">
        {SESSIONS.map((s, i) => {
          const completed = s.id <= count;
          const available = store.teacherUnlockedAll || s.id <= count + 1;
          const current = !store.teacherUnlockedAll && s === next;
          const [Icon, description] = lessons[i];
          return (
            <button
              type="button"
              className="wb-card home-session"
              key={s.id}
              disabled={!available}
              aria-current={current ? 'step' : undefined}
              onClick={() => openSession(s.id)}
            >
              <span className="home-icon" style={{ backgroundColor: s.accent + '22' }}>
                <Icon size={21} />
              </span>
              <span className="home-copy">
                <small>
                  Session {s.id}
                  {completed ? ' · Review' : current ? ' · Up next' : ''}
                </small>
                <strong>{s.title}</strong>
                <span>{description}</span>
              </span>
              {completed ? (
                <CheckCircle2 size={18} color="#097556" aria-label="Completed" />
              ) : available ? (
                <ChevronRight size={18} />
              ) : (
                <Lock size={15} aria-label={'Complete session ' + (s.id - 1) + ' to unlock'} />
              )}
            </button>
          );
        })}
      </section>
    </div>
  );
}
