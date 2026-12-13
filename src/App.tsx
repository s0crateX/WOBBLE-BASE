import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  Cpu,
  Dna,
  Grid,
  Lock,
  LockOpen,
  Settings,
  Smartphone,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import { SESSIONS, GENE_SCENARIOS } from './lib/curriculum';
import {
  getDefaultGeneBadges,
  loadInitialState,
  loadProfileData,
  persistState,
  type GeneCaseId,
  type GraphicsPreference,
  type LabNotebookEntry,
  type WobbleStoreState,
} from './lib/storage';
import {
  playCelebrationSfx,
  playSuccessSfx,
  playTapSfx,
  setNarrationEnabled,
  setSfxEnabled,
  stopSpeaking,
  unlockAudioForIOS,
} from './lib/audio';
import { useDeviceProfile, useOnlineStatus, usePWAInstall } from './hooks/usePWA';
import { ConfettiBurst, WobbleCompanion } from './components/SharedUI';
import { CodonChartSheet } from './components/CodonChartSheet';
import { LabNotebookSheet } from './components/LabNotebookSheet';
import {
  ShortcutGuideSheet,
  TeacherSettingsSheet,
} from './components/TeacherAndShortcutSheets';
import type { SessionComponentProps } from './sessions/types';

/* Lazy-loaded per-session modules (all precached offline by VitePWA) so low-spec phones parse minimal JS on startup */
const Session1Anatomy = lazy(() =>
  import('./sessions/Session1Anatomy').then((m) => ({ default: m.Session1Anatomy })),
);
const Session2Organization = lazy(() =>
  import('./sessions/Session2Organization').then((m) => ({ default: m.Session2Organization })),
);
const Session3Protein = lazy(() =>
  import('./sessions/Session3Protein').then((m) => ({ default: m.Session3Protein })),
);
const Session4Replication = lazy(() =>
  import('./sessions/Session4Replication').then((m) => ({ default: m.Session4Replication })),
);
const Session5Mutations = lazy(() => import('./sessions/Session5Mutations'));
const Session6Chromosomal = lazy(() => import('./sessions/Session6Chromosomal'));
const Session7Beneficial = lazy(() => import('./sessions/Session7Beneficial'));
const Session8Outcomes = lazy(() => import('./sessions/Session8Outcomes'));

const FUN_NAMES = [
  'Helix Explorer',
  'Codon Scout',
  'Gene Detective',
  'Base Builder',
  'Ribbon Runner',
  'Team Nucleotide',
];

const SESSION_COMPONENTS: Record<number, React.LazyExoticComponent<React.ComponentType<SessionComponentProps>>> = {
  1: Session1Anatomy,
  2: Session2Organization,
  3: Session3Protein,
  4: Session4Replication,
  5: Session5Mutations,
  6: Session6Chromosomal,
  7: Session7Beneficial,
  8: Session8Outcomes,
};

export default function App() {
  const [store, setStore] = useState<WobbleStoreState>(() => {
    const initial = loadInitialState();
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1' && !initial.nickname) {
        return { ...initial, nickname: 'Explorer' };
      }
    }
    return initial;
  });

  const [nickDraft, setNickDraft] = useState(store.nickname || '');
  const [nickError, setNickError] = useState('');
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);

  const [codonOpen, setCodonOpen] = useState(false);
  const [codonTarget, setCodonTarget] = useState<string | undefined>(undefined);
  const [labLogOpen, setLabLogOpen] = useState(false);
  const [teacherOpen, setTeacherOpen] = useState(false);
  const [shortcutOpen, setShortcutOpen] = useState(false);

  const [cheerMsg, setCheerMsg] = useState<string | null>(null);
  const [confettiKey, setConfettiKey] = useState(0);

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const { isOnline, offlineReady } = useOnlineStatus();
  const deviceProfile = useDeviceProfile(store.graphicsPref);

  // Sync audio toggles & localStorage persistence
  useEffect(() => {
    setSfxEnabled(store.sfxOn);
    setNarrationEnabled(store.narrationOn);
    persistState(store);
  }, [store]);

  // iOS Safari first-tap audio unlock
  useEffect(() => {
    const unlock = () => {
      unlockAudioForIOS();
      window.removeEventListener('pointerdown', unlock);
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  // Teacher shortcut: Ctrl+Shift+T
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        setTeacherOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const triggerCheer = useCallback((msg: string) => {
    setCheerMsg(msg);
  }, []);

  useEffect(() => {
    if (!cheerMsg) return;
    const t = window.setTimeout(() => setCheerMsg(null), 2600);
    return () => window.clearTimeout(t);
  }, [cheerMsg]);

  const handleStartWithNickname = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nickDraft.trim().slice(0, 24);
    if (!cleaned) {
      setNickError('Enter a short nickname or tap "Surprise me!"');
      return;
    }
    setNickError('');
    playSuccessSfx();
    const loaded = loadProfileData(cleaned, {
      graphicsPref: store.graphicsPref,
      narrationOn: store.narrationOn,
      sfxOn: store.sfxOn,
      teacherUnlockedAll: store.teacherUnlockedAll,
    });
    setStore(loaded);
    triggerCheer(`Welcome, ${cleaned}!`);
  };

  const handleAddLabEntry = useCallback(
    (entry: Omit<LabNotebookEntry, 'id' | 'timestamp'>) => {
      const full: LabNotebookEntry = {
        ...entry,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: Date.now(),
      };
      setStore((prev) => ({
        ...prev,
        labNotebook: [full, ...prev.labNotebook].slice(0, 60),
      }));
    },
    [],
  );

  const handleUnlockGeneBadge = useCallback((gene: GeneCaseId) => {
    setStore((prev) => ({
      ...prev,
      geneBadges: { ...prev.geneBadges, [gene]: true },
    }));
    setConfettiKey((k) => k + 1);
  }, []);

  const handleSessionComplete = useCallback(
    (sessionId: number) => {
      playCelebrationSfx();
      setConfettiKey((k) => k + 1);
      setStore((prev) => ({
        ...prev,
        highestCompleted: Math.max(prev.highestCompleted, sessionId),
      }));
      triggerCheer(
        sessionId < 8
          ? `Session ${sessionId} complete! Session ${sessionId + 1} unlocked!`
          : 'All 8 WOBBLE BASE sessions mastered!',
      );
    },
    [triggerCheer],
  );

  const handleToggleGraphicsMode = useCallback(() => {
    playTapSfx();
    setStore((prev) => {
      const next: GraphicsPreference =
        deviceProfile.activeMode === '3d' ? 'lite2d' : '3d';
      return { ...prev, graphicsPref: next };
    });
  }, [deviceProfile.activeMode]);

  const handleForceLite2D = useCallback(() => {
    setStore((prev) => ({ ...prev, graphicsPref: 'lite2d' }));
  }, []);

  const openSession = (sessionId: number) => {
    const unlocked = store.teacherUnlockedAll || sessionId <= store.highestCompleted + 1;
    if (!unlocked) return;
    playTapSfx();
    stopSpeaking();
    setActiveSessionId(sessionId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const backToHub = () => {
    playTapSfx();
    stopSpeaking();
    setActiveSessionId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeSessionMeta = activeSessionId
    ? SESSIONS.find((s) => s.id === activeSessionId) ?? null
    : null;
  const ActiveSessionComponent = activeSessionId
    ? SESSION_COMPONENTS[activeSessionId]
    : null;

  const badgeCount = Object.values(store.geneBadges).filter(Boolean).length;

  /* ---------- Welcome / Nickname Gate ---------- */
  if (!store.nickname) {
    return (
      <div className="min-h-dvh flex items-center justify-center p-4">
        <div className="w-full max-w-md wb-card p-6 sm:p-7 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-11 h-11 rounded-2xl bg-[#FF4FA3] border-2 border-[#241C47] flex items-center justify-center shadow-[0_3px_0_#241C47]">
                <Dna className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-[#241C47] leading-none">
                  WOBBLE BASE
                </h1>
                <p className="text-xs font-bold text-[#58507A] mt-0.5">
                  Grade 9 DNA & Mutation Lab
                </p>
              </div>
            </div>
            {!isInstalled && (
              <button
                type="button"
                onClick={() => setShortcutOpen(true)}
                className="min-h-[40px] px-3 rounded-xl border-2 border-[#241C47] bg-[#EEF6FF] text-xs font-extrabold text-[#241C47] flex items-center gap-1 whitespace-nowrap"
              >
                <Smartphone className="w-3.5 h-3.5" /> Shortcut
              </button>
            )}
          </div>

          <p className="text-sm sm:text-[15px] text-[#241C47] leading-relaxed">
            Explore an interactive 3D DNA double helix, run live replication and mutation labs
            across all <strong>8 Grade 9 sessions</strong>, and record your findings—100% inside
            your browser, even offline.
          </p>

          <form onSubmit={handleStartWithNickname} className="space-y-3">
            <div>
              <label
                htmlFor="wb-nickname"
                className="block text-xs font-extrabold uppercase tracking-wider text-[#58507A] mb-1.5"
              >
                Learner or Group Nickname
              </label>
              <input
                id="wb-nickname"
                type="text"
                maxLength={24}
                value={nickDraft}
                onChange={(e) => {
                  setNickDraft(e.target.value);
                  setNickError('');
                }}
                placeholder="e.g., Alex or Group 2"
                className="w-full min-h-[48px] px-3.5 rounded-2xl border-2 border-[#241C47] bg-[#FAF9FF] text-base font-bold text-[#241C47] focus:bg-white"
              />
              {nickError && (
                <p className="text-xs font-bold text-[#D4235F] mt-1">{nickError}</p>
              )}
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                className="wb-btn flex-1 min-h-[48px] px-5 py-3 rounded-2xl bg-[#D91C79] text-white font-extrabold text-base"
              >
                Start Exploring
              </button>
              <button
                type="button"
                onClick={() => {
                  playTapSfx();
                  const random = FUN_NAMES[Math.floor(Math.random() * FUN_NAMES.length)];
                  setNickDraft(random);
                  setNickError('');
                }}
                className="wb-btn min-h-[48px] px-3.5 py-3 rounded-2xl bg-[#FFD23F] text-[#241C47] font-extrabold text-xs sm:text-sm whitespace-nowrap flex items-center gap-1"
              >
                <Sparkles className="w-4 h-4" /> Surprise me!
              </button>
            </div>
          </form>

          <p className="text-xs text-[#58507A] leading-snug">
            Progress and lab notes stay strictly on this phone—no login, no personal data sent
            online.
          </p>
        </div>

        <ShortcutGuideSheet
          open={shortcutOpen}
          isInstallable={isInstallable}
          isInstalled={isInstalled}
          isIOS={isIOS}
          offlineReady={offlineReady}
          onInstall={install}
          onClose={() => setShortcutOpen(false)}
        />
      </div>
    );
  }

  /* ---------- Main Mobile-First Workspace ---------- */
  return (
    <div className="min-h-dvh flex flex-col">
      {/* Compact Sticky Top Bar (52px on mobile) */}
      <header className="sticky top-0 z-30 h-[52px] sm:h-[58px] bg-white border-b-[2.5px] border-[#241C47] print:hidden">
        <div className="max-w-6xl mx-auto h-full px-3 sm:px-5 flex items-center justify-between gap-2">
          {/* Left: Brand or Back to Hub */}
          <div className="flex items-center gap-2 min-w-0">
            {activeSessionMeta ? (
              <button
                type="button"
                onClick={backToHub}
                className="min-h-[40px] px-2.5 rounded-xl border-2 border-[#241C47] bg-[#FAF9FF] hover:bg-[#FFD23F] font-extrabold text-xs sm:text-sm text-[#241C47] flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Hub</span>
              </button>
            ) : (
              <div className="w-8 h-8 rounded-xl bg-[#FF4FA3] border-2 border-[#241C47] flex items-center justify-center shrink-0">
                <Dna className="w-4 h-4 text-white" />
              </div>
            )}
            <span className="font-extrabold text-sm sm:text-base tracking-tight text-[#241C47] truncate">
              {activeSessionMeta
                ? `S${activeSessionMeta.id}: ${activeSessionMeta.shortTitle}`
                : 'WOBBLE BASE'}
            </span>
          </div>

          {/* Center (Desktop): Classroom Tools */}
          <nav className="hidden lg:flex items-center gap-2" aria-label="Classroom tools">
            <button
              type="button"
              onClick={() => {
                playTapSfx();
                setCodonTarget(undefined);
                setCodonOpen(true);
              }}
              className="min-h-[40px] px-3 rounded-xl border-2 border-[#241C47] bg-[#FAF9FF] hover:bg-[#EEF6FF] font-extrabold text-xs text-[#241C47] flex items-center gap-1.5 whitespace-nowrap"
            >
              <Grid className="w-4 h-4 text-[#2FA8FF]" /> Codon Chart
            </button>
            <button
              type="button"
              onClick={() => {
                playTapSfx();
                setLabLogOpen(true);
              }}
              className="min-h-[40px] px-3 rounded-xl border-2 border-[#241C47] bg-[#FAF9FF] hover:bg-[#EEF6FF] font-extrabold text-xs text-[#241C47] flex items-center gap-1.5 whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4 text-[#22C58B]" /> Lab Log ({store.labNotebook.length})
            </button>
            <button
              type="button"
              onClick={() => {
                playTapSfx();
                setTeacherOpen(true);
              }}
              className={`min-h-[40px] px-3 rounded-xl border-2 border-[#241C47] font-extrabold text-xs flex items-center gap-1.5 whitespace-nowrap ${
                store.teacherUnlockedAll
                  ? 'bg-[#DCFCE7] text-[#14532D]'
                  : 'bg-[#FAF9FF] hover:bg-[#FFD23F] text-[#241C47]'
              }`}
            >
              {store.teacherUnlockedAll ? (
                <LockOpen className="w-4 h-4" />
              ) : (
                <Settings className="w-4 h-4" />
              )}
              Teacher
            </button>
          </nav>

          {/* Right: Quiet Offline indicator + 3D/Lite Quick Switch + Optional Shortcut */}
          <div className="flex items-center gap-1.5 shrink-0">
            {!isOnline && (
              <span
                className="text-xs font-extrabold text-[#B45309] flex items-center gap-1 px-1.5"
                title="Offline mode active"
              >
                <WifiOff className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Offline</span>
              </span>
            )}
            <button
              type="button"
              onClick={handleToggleGraphicsMode}
              title="Toggle between 3D WebGL and Lite 2D mode"
              className="min-h-[38px] px-2.5 rounded-xl border-2 border-[#241C47] bg-[#FAF9FF] hover:bg-[#FFD23F] font-extrabold text-xs text-[#241C47] flex items-center gap-1 whitespace-nowrap"
            >
              <Cpu className="w-3.5 h-3.5 text-[#7C5CFF]" />
              {deviceProfile.activeMode === '3d' ? '3D' : 'Lite'}
            </button>
            {!isInstalled && (
              <button
                type="button"
                onClick={() => {
                  playTapSfx();
                  setShortcutOpen(true);
                }}
                aria-label="Add phone shortcut and offline info"
                className="min-h-[38px] px-2.5 rounded-xl border-2 border-[#241C47] bg-[#FFD23F] text-[#241C47] font-extrabold text-xs flex items-center gap-1 whitespace-nowrap"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Add Shortcut</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area (padded for fixed mobile bottom tab bar) */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-5 pt-4 pb-24 lg:pb-10">
        {!activeSessionMeta ? (
          /* ---------- 8-Session Mobile-First Hub ---------- */
          <div className="space-y-5">
            {/* Compact Welcome & Progress Banner */}
            <section className="wb-card p-4 sm:p-6 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#D91C79]">
                    Grade 9 Science · DNA, Genes & Mutations
                  </p>
                  <h1 className="text-xl sm:text-2xl font-extrabold text-[#241C47] mt-0.5">
                    Ready to explore, {store.nickname}?
                  </h1>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playTapSfx();
                    setStore((prev) => ({ ...prev, nickname: '' }));
                  }}
                  className="text-xs font-bold text-[#58507A] underline min-h-[36px] px-1"
                >
                  Switch learner
                </button>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs sm:text-sm font-extrabold text-[#241C47]">
                  <span>
                    Progress: {store.highestCompleted} / 8 Sessions
                    {store.teacherUnlockedAll ? ' · Teacher Mode ON' : ''}
                  </span>
                  <span className="font-mono tabular-nums text-[#0F8F55]">
                    {Math.round((store.highestCompleted / 8) * 100)}%
                  </span>
                </div>
                <div className="h-3 w-full bg-[#EDE9FE] rounded-full border-2 border-[#241C47] overflow-hidden">
                  <div
                    className="h-full bg-[#22C58B] transition-all duration-300"
                    style={{ width: `${(store.highestCompleted / 8) * 100}%` }}
                  />
                </div>
              </div>

              {/* Compact Gene Mastery Strip */}
              <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#58507A]">
                <span className="flex items-center gap-1.5 text-[#241C47]">
                  <Award className="w-4 h-4 text-[#D91C79]" />
                  Session 8 Gene Badges ({badgeCount}/4):{' '}
                  {GENE_SCENARIOS.map((g) => (
                    <span
                      key={g.id}
                      className={`font-mono font-extrabold ${
                        store.geneBadges[g.id] ? 'text-[#0F8F55]' : 'text-[#58507A]/50'
                      }`}
                    >
                      {g.id}
                    </span>
                  )).reduce<React.ReactNode[]>((acc, el, i) => {
                    if (i > 0) acc.push(<span key={`sep-${i}`}>·</span>);
                    acc.push(el);
                    return acc;
                  }, [])}
                </span>
                <span>
                  {offlineReady ? 'Offline cache ready' : 'In-browser offline mode'}
                </span>
              </div>
            </section>

            {/* 8 Curriculum Session Cards */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {SESSIONS.map((s) => {
                const completed = s.id <= store.highestCompleted;
                const unlocked =
                  store.teacherUnlockedAll || s.id <= store.highestCompleted + 1;
                return (
                  <button
                    key={s.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => openSession(s.id)}
                    className={`wb-card p-4 text-left flex flex-col justify-between gap-3 transition-transform active:scale-[0.99] ${
                      unlocked
                        ? 'hover:-translate-y-0.5 cursor-pointer'
                        : 'opacity-65 cursor-not-allowed'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-[#58507A]">
                          Session {s.id} · {s.topicTag}
                        </span>
                        {completed ? (
                          <CheckCircle2 className="w-5 h-5 text-[#0F8F55] shrink-0" />
                        ) : unlocked ? (
                          <span
                            className="w-3 h-3 rounded-full border-2 border-[#241C47] shrink-0"
                            style={{ backgroundColor: s.accent }}
                            aria-hidden="true"
                          />
                        ) : (
                          <Lock className="w-4 h-4 text-[#58507A] shrink-0" />
                        )}
                      </div>

                      <h2 className="text-base sm:text-lg font-extrabold text-[#241C47] leading-snug">
                        {s.title}
                      </h2>
                      <p className="text-xs sm:text-sm text-[#58507A] leading-snug">
                        {s.summary}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-[#EDE9FE] flex items-center justify-between text-xs font-extrabold">
                      <span className={unlocked ? 'text-[#D91C79]' : 'text-[#58507A]'}>
                        {completed
                          ? 'Review Session →'
                          : unlocked
                          ? 'Open Interactive Lab →'
                          : `Complete Session ${s.id - 1} to unlock`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </section>
          </div>
        ) : (
          /* ---------- Active Session Workspace ---------- */
          <div className="space-y-4">
            <div className="space-y-1">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#58507A]">
                Session {activeSessionMeta.id} of 8 · {activeSessionMeta.topicTag}
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#241C47]">
                {activeSessionMeta.title}
              </h1>
              <p className="text-xs sm:text-sm text-[#58507A]">
                {activeSessionMeta.competency}
              </p>
            </div>

            <Suspense
              fallback={
                <div className="wb-card p-8 text-center text-sm font-bold text-[#58507A]">
                  Loading Session {activeSessionMeta.id} lab...
                </div>
              }
            >
              {ActiveSessionComponent && (
                <ActiveSessionComponent
                  session={activeSessionMeta}
                  nickname={store.nickname}
                  teacherUnlocked={store.teacherUnlockedAll}
                  activeGraphicsMode={deviceProfile.activeMode}
                  maxDpr={deviceProfile.maxDpr}
                  narrationOn={store.narrationOn}
                  geneBadges={store.geneBadges}
                  onToggleGraphicsMode={handleToggleGraphicsMode}
                  onForceLite2D={handleForceLite2D}
                  onOpenCodonChart={(initial) => {
                    playTapSfx();
                    setCodonTarget(initial);
                    setCodonOpen(true);
                  }}
                  onAddLabEntry={handleAddLabEntry}
                  onUnlockGeneBadge={handleUnlockGeneBadge}
                  onCheer={triggerCheer}
                  onSessionComplete={handleSessionComplete}
                  onBackToHub={backToHub}
                />
              )}
            </Suspense>
          </div>
        )}
      </main>

      {/* Compact Fixed Mobile Bottom Tab Bar (58px + safe-area; hidden on lg desktop) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t-[2.5px] border-[#241C47] pb-safe print:hidden"
      >
        <div className="grid grid-cols-4 h-[58px]">
          <button
            type="button"
            onClick={backToHub}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold ${
              activeSessionId === null ? 'text-[#D91C79]' : 'text-[#58507A]'
            }`}
          >
            <Dna className="w-5 h-5" />
            <span>Sessions</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playTapSfx();
              setCodonTarget(undefined);
              setCodonOpen(true);
            }}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold ${
              codonOpen ? 'text-[#D91C79]' : 'text-[#58507A]'
            }`}
          >
            <Grid className="w-5 h-5" />
            <span>Codon</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playTapSfx();
              setLabLogOpen(true);
            }}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold ${
              labLogOpen ? 'text-[#D91C79]' : 'text-[#58507A]'
            }`}
          >
            <BookOpen className="w-5 h-5" />
            <span>Lab Log</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playTapSfx();
              setTeacherOpen(true);
            }}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold ${
              teacherOpen || store.teacherUnlockedAll ? 'text-[#0F8F55]' : 'text-[#58507A]'
            }`}
          >
            {store.teacherUnlockedAll ? (
              <LockOpen className="w-5 h-5" />
            ) : (
              <Settings className="w-5 h-5" />
            )}
            <span>Teacher</span>
          </button>
        </div>
      </nav>

      {/* Global Bottom Sheets & Companion Feedback */}
      <CodonChartSheet
        open={codonOpen}
        initialCodon={codonTarget}
        onClose={() => setCodonOpen(false)}
      />

      <LabNotebookSheet
        open={labLogOpen}
        store={store}
        onAddNote={handleAddLabEntry}
        onRemoveEntry={(id) =>
          setStore((prev) => ({
            ...prev,
            labNotebook: prev.labNotebook.filter((item) => item.id !== id),
          }))
        }
        onClearAll={() => setStore((prev) => ({ ...prev, labNotebook: [] }))}
        onClose={() => setLabLogOpen(false)}
      />

      <TeacherSettingsSheet
        open={teacherOpen}
        store={store}
        activeGraphicsMode={deviceProfile.activeMode}
        isLowSpec={deviceProfile.isLowSpec}
        onToggleTeacherUnlock={() =>
          setStore((prev) => ({
            ...prev,
            teacherUnlockedAll: !prev.teacherUnlockedAll,
          }))
        }
        onSetGraphicsPref={(pref) =>
          setStore((prev) => ({ ...prev, graphicsPref: pref }))
        }
        onToggleSfx={() => setStore((prev) => ({ ...prev, sfxOn: !prev.sfxOn }))}
        onToggleNarration={() =>
          setStore((prev) => ({ ...prev, narrationOn: !prev.narrationOn }))
        }
        onResetProgress={() =>
          setStore((prev) => ({
            ...prev,
            highestCompleted: 0,
            geneBadges: getDefaultGeneBadges(),
            labNotebook: [],
          }))
        }
        onClose={() => setTeacherOpen(false)}
      />

      <ShortcutGuideSheet
        open={shortcutOpen}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        isIOS={isIOS}
        offlineReady={offlineReady}
        onInstall={install}
        onClose={() => setShortcutOpen(false)}
      />

      <WobbleCompanion message={cheerMsg} />
      <ConfettiBurst burstKey={confettiKey} />
    </div>
  );
}
