import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Dna,
  Grid,
  LockOpen,
  Settings,
  WifiOff,
} from 'lucide-react';
import { OfflineStatus } from './components/OfflineStatus';
import { SessionHub, Welcome } from './components/Home';
import { SESSIONS } from './lib/curriculum';
import {
  completeSession,
  firstActivity,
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
import { ConfettiBurst, FloatingBubbles, WobbleCompanion } from './components/SharedUI';
import { CodonChartSheet } from './components/CodonChartSheet';
import { ActivityContext } from './hooks/useActivity';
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

const teacherDemo = typeof window !== 'undefined' && /^\/teacher\/?$/.test(window.location.pathname);

export default function App() {
  const [store, setStore] = useState<WobbleStoreState>(() => {
    const autostart = new URLSearchParams(window.location.search).get('autostart') === '1';
    return loadInitialState(teacherDemo, autostart ? 'Explorer' : '');
  });

  const [activeSessionId, setActiveSessionId] = useState<number | null>(
    store.checkpoint?.open ? store.highestCompleted + 1 : null,
  );
  const [saveFailed, setSaveFailed] = useState(false);

  const [codonOpen, setCodonOpen] = useState(false);
  const [codonTarget, setCodonTarget] = useState<string | undefined>(undefined);
  const [labLogOpen, setLabLogOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shortcutOpen, setShortcutOpen] = useState(false);

  const [cheerMsg, setCheerMsg] = useState<string | null>(null);
  const [confettiKey, setConfettiKey] = useState(0);

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const { isOnline, offlineReady } = useOnlineStatus();
  const [lessonMode, setLessonMode] = useState<GraphicsPreference>();
  const deviceProfile = useDeviceProfile(lessonMode ?? store.graphicsPref);
  const saveField = useCallback((key: string, value: unknown) => {
    setStore(prev => {
      const checkpoint = prev.checkpoint;
      if (!checkpoint || activeSessionId !== prev.highestCompleted + 1 || teacherDemo) return prev;
      return { ...prev, checkpoint: {
        ...checkpoint, work: { ...checkpoint.work, [key]: value },
      } };
    });
  }, [activeSessionId]);

  // Commit before the next paint, including the last interaction before closing.
  React.useLayoutEffect(() => {
    setSfxEnabled(store.sfxOn);
    setNarrationEnabled(store.narrationOn);
    setSaveFailed(!persistState(store, teacherDemo));
  }, [store]);

  useEffect(() => {
    if (store.nickname && !teacherDemo) {
      navigator.storage?.persist?.().catch(() => false);
    }
  }, [store.nickname]);

  // iOS Safari first-tap audio unlock
  useEffect(() => {
    const unlock = () => {
      unlockAudioForIOS();
      window.removeEventListener('pointerdown', unlock);
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  const triggerCheer = useCallback((msg: string) => {
    setCheerMsg(msg);
  }, []);

  useEffect(() => {
    if (!cheerMsg) return;
    const t = window.setTimeout(() => setCheerMsg(null), 1550);
    return () => window.clearTimeout(t);
  }, [cheerMsg]);

  const handleStartWithNickname = (cleaned: string) => {
    playSuccessSfx();
    const loaded = loadProfileData(cleaned, {
      graphicsPref: store.graphicsPref,
      narrationOn: store.narrationOn,
      sfxOn: store.sfxOn,
      teacherUnlockedAll: store.teacherUnlockedAll,
    });
    setActiveSessionId(loaded.checkpoint?.open ? loaded.highestCompleted + 1 : null);
    setStore(loaded);
    window.scrollTo(0, 0);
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
        labNotebook: [full, ...prev.labNotebook],
      }));
    },
    [],
  );

  const handleUnlockGeneBadge = useCallback((gene: GeneCaseId) => {
    setStore((prev) => ({
      ...prev,
      geneBadges: { ...prev.geneBadges, [gene]: true },
    }));
  }, []);

  const handleSessionComplete = useCallback(
    (sessionId: number) => {
      window.scrollTo({ top: 0, behavior: "instant" });
      playCelebrationSfx();
      setConfettiKey((k) => k + 1);
      setStore((prev) => completeSession(prev, sessionId));
      setCheerMsg(null);
    },
    [],
  );

  const handleToggleGraphicsMode = useCallback(() => {
    playTapSfx();
    setLessonMode(deviceProfile.activeMode === '3d' ? 'lite2d' : '3d');
  }, [deviceProfile.activeMode]);

  const handleForceLite2D = useCallback(() => {
    setLessonMode('lite2d');
  }, []);

  const openSession = (sessionId: number) => {
    const unlocked = store.teacherUnlockedAll || sessionId <= store.highestCompleted + 1 || store.extraCompleted?.includes(sessionId);
    if (!unlocked) return;
    playTapSfx();
    stopSpeaking();
    if (!teacherDemo && sessionId === store.highestCompleted + 1) {
      setStore(prev => ({ ...prev, checkpoint: { ...(prev.checkpoint ?? firstActivity), open: true } }));
    }
    setLessonMode(undefined);
    setActiveSessionId(sessionId);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const backToHub = () => {
    playTapSfx();
    stopSpeaking();
    setCheerMsg(null);
    setConfettiKey(0);
    setLessonMode(undefined);
    setActiveSessionId(null);
    setStore(prev => prev.checkpoint?.open
      ? { ...prev, checkpoint: { ...prev.checkpoint, open: false } }
      : prev);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeSessionMeta = activeSessionId
    ? SESSIONS.find((s) => s.id === activeSessionId) ?? null
    : null;
  const ActiveSessionComponent = activeSessionId
    ? SESSION_COMPONENTS[activeSessionId]
    : null;

  if (!store.nickname) return <Welcome start={handleStartWithNickname} />;

  /* ---------- Main Mobile-First Workspace ---------- */
  return (
    <div className="min-h-dvh flex flex-col relative" data-in-session={!!activeSessionMeta}>
      {!activeSessionMeta && !deviceProfile.isLowSpec && <FloatingBubbles />}
      {saveFailed && (
        <div role="alert" className="bg-amber-100 px-3 py-2 text-xs relative z-20">
          Changes could not be saved. Storage may be full, blocked or changed in another tab.
        </div>
      )}
      {/* Compact sticky header */}
      <header className="sticky top-0 z-30 h-[calc(56px+env(safe-area-inset-top))] pt-safe sm:h-[calc(60px+env(safe-area-inset-top))] bg-white/95 backdrop-blur-sm border-b-2 border-[#e3dbf9] print:hidden">
        <div className="max-w-6xl mx-auto h-full px-3 sm:px-5 flex items-center justify-between gap-2">
          {/* Left: Brand or Back to Hub */}
          <div className="flex items-center gap-2 min-w-0">
            {activeSessionMeta ? (
              <button
                type="button"
                onClick={backToHub}
                className="min-h-[40px] px-2.5 border-0 bg-transparent hover:text-[#52359a] font-extrabold text-xs sm:text-sm text-[#241C47] flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Hub</span>
              </button>
            ) : (
              <span className="w-8 h-8 rounded-xl border-2 border-[#241c47] bg-[#ffd23f] flex items-center justify-center shrink-0 shadow-[0_2px_0_#241c47]">
                <Dna className="w-4 h-4 text-[#241C47]" aria-hidden="true" />
              </span>
            )}
            <span className="font-extrabold text-sm sm:text-base tracking-tight text-[#241C47] truncate">
              {activeSessionMeta
                ? <>Session {activeSessionMeta.id}</>
                : 'WOBBLE BASE'}
            </span>
          </div>

          {!activeSessionMeta && isOnline && <div className="hub-connection"><OfflineStatus /></div>}
          {/* Center (Desktop): Classroom Tools */}
          <nav className="hidden lg:flex items-center gap-2" aria-label="Classroom tools">
            <button data-global-codon=""
              type="button"
              onClick={() => {
                playTapSfx();
                setCodonTarget(undefined);
                setCodonOpen(true);
              }}
              className="min-h-[40px] px-3.5 rounded-xl border-2 border-[#241c47] bg-[#E8F6FF] hover:bg-[#D0ECFF] shadow-[0_2px_0_#241c47] font-extrabold text-xs text-[#241C47] flex items-center gap-1.5 whitespace-nowrap"
            >
              <Grid className="w-4 h-4 text-[#0284C7]" /> Codon Chart
            </button>
            <button
              type="button"
              onClick={() => {
                playTapSfx();
                setLabLogOpen(true);
              }}
              className="min-h-[40px] px-3.5 rounded-xl border-2 border-[#241c47] bg-[#E4FBF0] hover:bg-[#C9F7E1] shadow-[0_2px_0_#241c47] font-extrabold text-xs text-[#241C47] flex items-center gap-1.5 whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4 text-[#0F8F55]" /> Lab Log ({store.labNotebook.length})
            </button>
            <button
              type="button"
              onClick={() => {
                playTapSfx();
                setSettingsOpen(true);
              }}
              className={`min-h-[40px] px-3.5 rounded-xl border-2 border-[#241c47] shadow-[0_2px_0_#241c47] font-extrabold text-xs flex items-center gap-1.5 whitespace-nowrap ${
                store.teacherUnlockedAll
                  ? 'bg-[#DCFCE7] text-[#14532D]'
                  : 'bg-[#FFF5CC] hover:bg-[#FFD23F] text-[#241C47]'
              }`}
            >
              {store.teacherUnlockedAll ? (
                <LockOpen className="w-4 h-4" />
              ) : (
                <Settings className="w-4 h-4" />
              )}
              {teacherDemo ? 'Teacher' : 'Settings'}
            </button>
          </nav>

          {!isOnline && (
            <span className="text-xs font-semibold text-[#964709] flex items-center gap-1">
              <WifiOff size={15} /> Offline
            </span>
          )}
        </div>
      </header>

      {/* Main Content Area (padded for fixed mobile bottom tab bar) */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-5 pt-4 pb-24 lg:pb-10 relative z-10">
        {!activeSessionMeta ? (
          <SessionHub
            store={store}
            teacherDemo={teacherDemo}
            openSession={openSession}
          />
        ) : (
          /* ---------- Active Session Workspace ---------- */
          <div className="space-y-4">

            <Suspense
              fallback={
                <div className="wb-card p-8 text-center text-sm font-bold text-[#58507A]">
                  Loading Session {activeSessionMeta.id} lab...
                </div>
              }
            >
              {ActiveSessionComponent && (
                <ActivityContext.Provider value={{
                  work: activeSessionId === store.highestCompleted + 1 ? store.checkpoint?.work : undefined,
                  saveField,
                }}>
                <ActiveSessionComponent
                  key={activeSessionMeta.id}
                  session={activeSessionMeta}
                  checkpoint={activeSessionId === store.highestCompleted + 1 ? store.checkpoint : undefined}
                  onCheckpoint={checkpoint => setStore(prev => ({ ...prev, checkpoint: { ...checkpoint, work: prev.checkpoint?.work } }))}
                  nickname={store.nickname}
                  teacherUnlocked={store.teacherUnlockedAll}
                  activeGraphicsMode={deviceProfile.activeMode}
                  maxDpr={deviceProfile.maxDpr}
                  narrationOn={store.narrationOn}
                  onToggleNarration={() => setStore(prev => ({ ...prev, narrationOn: !prev.narrationOn }))}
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
                  cheerMessage={cheerMsg}
                  onCheer={triggerCheer}
                  onSessionComplete={handleSessionComplete}
                  onOpenLabLog={() => setLabLogOpen(true)}
                  onBackToHub={backToHub}
                />
                </ActivityContext.Provider>
              )}
            </Suspense>
          </div>
        )}
      </main>

      {/* Compact Fixed Mobile Bottom Tab Bar (52px + safe-area; hidden on lg desktop) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#dedbe6] pb-safe print:hidden"
      >
        <div className="grid grid-cols-4 h-[52px] [&_svg]:size-[18px]">
          <button
            type="button"
            onClick={backToHub}
            aria-current={activeSessionId === null ? "page" : undefined}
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
              setSettingsOpen(true);
            }}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold ${
              settingsOpen || store.teacherUnlockedAll ? 'text-[#0F8F55]' : 'text-[#58507A]'
            }`}
          >
            {store.teacherUnlockedAll ? (
              <LockOpen className="w-5 h-5" />
            ) : (
              <Settings className="w-5 h-5" />
            )}
            <span>{teacherDemo ? 'Teacher' : 'Settings'}</span>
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
        key={store.nickname}
        activeSessionId={activeSessionId}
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
        teacherDemo={teacherDemo}
        open={settingsOpen && !shortcutOpen}
        onSwitchLearner={() => {
          setSettingsOpen(false);
          backToHub();
          setStore(prev => ({ ...prev, nickname: '' }));
        }}
        onOpenShortcut={() => setShortcutOpen(true)}
        store={store}
        activeGraphicsMode={deviceProfile.activeMode}
        isLowSpec={deviceProfile.isLowSpec}
        onToggleTeacherUnlock={() =>
          setStore((prev) => ({
            ...prev,
            teacherUnlockedAll: teacherDemo && !prev.teacherUnlockedAll,
          }))
        }
        onSetGraphicsPref={(pref) => {
          setLessonMode(undefined);
          setStore((prev) => ({ ...prev, graphicsPref: pref }));
        }}
        onToggleSfx={() => setStore((prev) => ({ ...prev, sfxOn: !prev.sfxOn }))}
        onToggleNarration={() =>
          setStore((prev) => ({ ...prev, narrationOn: !prev.narrationOn }))
        }
        onResetProgress={() => {
          backToHub();
          setStore((prev) => ({
            ...prev,
            highestCompleted: 0,
            extraCompleted: undefined,
            checkpoint: undefined,
            geneBadges: getDefaultGeneBadges(),
            labNotebook: [],
          }));
        }}
        onClose={() => setSettingsOpen(false)}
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
      {confettiKey > 0 && <ConfettiBurst burstKey={confettiKey} />}
    </div>
  );
}
