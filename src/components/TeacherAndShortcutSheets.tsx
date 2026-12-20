import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  LockOpen,
  RotateCcw,
  Share,
  Smartphone,
  ChevronRight,
  Users,
  WifiOff,
} from 'lucide-react';
import type { GraphicsPreference, WobbleStoreState } from '../lib/storage';
import { playSuccessSfx, playTapSfx } from '../lib/audio';
import { BottomSheet } from './SharedUI';

/* ---------- Teacher Mode & Classroom Settings Sheet ---------- */
interface TeacherSheetProps {
  onSwitchLearner: () => void;
  onOpenShortcut: () => void;
  teacherDemo: boolean;
  open: boolean;
  store: WobbleStoreState;
  activeGraphicsMode: '3d' | 'lite2d';
  isLowSpec: boolean;
  onToggleTeacherUnlock: () => void;
  onSetGraphicsPref: (pref: GraphicsPreference) => void;
  onToggleSfx: () => void;
  onToggleNarration: () => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export const TeacherSettingsSheet: React.FC<TeacherSheetProps> = ({
  onSwitchLearner,
  onOpenShortcut,
  teacherDemo,
  open,
  store,
  activeGraphicsMode,
  isLowSpec,
  onToggleTeacherUnlock,
  onSetGraphicsPref,
  onToggleSfx,
  onToggleNarration,
  onResetProgress,
  onClose,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <BottomSheet
      open={open}
      title={teacherDemo ? 'Teacher mode' : 'Device settings'}
      subtitle={teacherDemo ? 'Demo progress and notes are separate from student work.' : store.nickname}
      onClose={() => {
        setConfirmReset(false);
        onClose();
      }}
    >
      <div className="device-options">
        {teacherDemo && (
          <button role="switch" aria-checked={store.teacherUnlockedAll}
            onClick={() => { playSuccessSfx(); onToggleTeacherUnlock(); }}>
            <LockOpen size={16} /> Unlock all 8 sessions
          </button>
        )}
        <section>
          <h3>Simulation graphics</h3>
          <p>Auto uses 3D when WebGL is available.{isLowSpec ? ' Try 2D if the model feels slow.' : ''}</p>
          <div role="group" aria-label="Graphics mode" className="mode-choice">
            {(['auto', 'lite2d', '3d'] as const).map(mode => (
              <button key={mode} aria-pressed={store.graphicsPref === mode}
                onClick={() => { playTapSfx(); onSetGraphicsPref(mode); }}>
                {mode === 'auto' ? 'Auto' : mode === '3d' ? '3D' : '2D'}
              </button>
            ))}
          </div>
          {store.graphicsPref === '3d' && activeGraphicsMode !== '3d' &&
            <p>3D is unavailable. The model is using 2D.</p>}
        </section>
        <div>
          <button role="switch" aria-checked={store.sfxOn}
            onClick={() => { playTapSfx(); onToggleSfx(); }}>Sound effects</button>
          <button role="switch" aria-checked={store.narrationOn}
            onClick={() => { playTapSfx(); onToggleNarration(); }}>Voice narration</button>
        </div>
        <div>
          <button onClick={() => { setConfirmReset(false); onOpenShortcut(); }}>
            <Smartphone size={16} /> Phone shortcut and offline access <ChevronRight size={16} />
          </button>
          {!teacherDemo && (
            <button onClick={() => { setConfirmReset(false); onSwitchLearner(); }}>
              <Users size={16} /> Switch learner <ChevronRight size={16} />
            </button>
          )}
        </div>
        {!confirmReset ? (
          <button className="danger-link" onClick={() => setConfirmReset(true)}>
            <RotateCcw size={15} /> Reset progress
          </button>
        ) : (
          <section>
            <h3>Reset progress for {store.nickname}?</h3>
            <p>This deletes all session progress, badges and lab notes on this device.</p>
            <div className="sheet-actions">
              <button onClick={() => setConfirmReset(false)}>Cancel</button>
              <button className="danger" onClick={() => {
                onResetProgress();
                setConfirmReset(false);
                onClose();
              }}>Confirm reset</button>
            </div>
          </section>
        )}
      </div>
    </BottomSheet>
  );
};

/* ---------- Zero-Install Offline & Phone Shortcut Sheet (iOS Safari + Android Chrome) ---------- */
interface ShortcutSheetProps {
  open: boolean;
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  offlineReady: boolean;
  onInstall: () => Promise<boolean>;
  onClose: () => void;
}

export const ShortcutGuideSheet: React.FC<ShortcutSheetProps> = ({
  open,
  isInstallable,
  isInstalled,
  isIOS,
  offlineReady,
  onInstall,
  onClose,
}) => {
  const [installedNow, setInstalledNow] = useState(false);

  return (
    <BottomSheet
      open={open}
      title="Phone shortcut"
      subtitle="Open lessons from your home screen."
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="bg-[#f5f3fc] rounded-2xl p-3 flex items-start gap-2 text-sm">
          <WifiOff className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-extrabold">
              {offlineReady
                ? 'All 8 sessions are ready offline'
                : 'Offline access is not confirmed'}
            </p>
            <p className="text-xs font-semibold mt-0.5">
              {offlineReady
                ? 'Your browser has saved the app for offline use.'
                : 'Stay connected while using the labs. Adding a shortcut alone does not save the lessons offline.'}
            </p>
          </div>
        </div>

        {/* One-tap Android / Chrome PWA shortcut button */}
        {isInstallable && !isInstalled && !installedNow && (
          <button
            type="button"
            onClick={async () => {
              const ok = await onInstall();
              if (ok) {
                playSuccessSfx();
                setInstalledNow(true);
              }
            }}
            className="wb-btn w-full min-h-10 px-3 py-2 rounded-xl bg-[#5539b4] text-white font-bold text-sm flex items-center justify-center gap-2"
          >
            <Download className="w-5 h-5" />
            Add to home screen
          </button>
        )}

        {(isInstalled || installedNow) && (
          <div className="bg-[#EEF6FF] border border-[#d4d1df] rounded-2xl p-3.5 text-sm font-bold text-[#241C47] flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-[#0F8F55] shrink-0" />
            WOBBLE BASE shortcut is already added on this phone!
          </div>
        )}

        {/* iPhone / iPad Safari Step-by-Step Guide */}
        <div
          className={`border border-[#d4d1df] rounded-2xl p-4 space-y-2.5 ${
            isIOS ? 'bg-[#FFFBEB]' : 'bg-[#FAF9FF]'
          }`}
        >
          <h3 className="text-sm font-extrabold text-[#241C47] flex items-center gap-1.5">
            <Smartphone className="w-4 h-4 text-[#2FA8FF]" />
            iPhone / iPad (Safari) — 2-Step Home Screen Shortcut
          </h3>
          <ol className="text-xs sm:text-sm font-semibold text-[#241C47] space-y-2 list-decimal pl-5">
            <li>
              Tap the <strong>Share</strong> icon (
              <Share className="inline w-3.5 h-3.5 -mt-0.5 text-[#2FA8FF]" /> square with up arrow)
              at the bottom of Safari.
            </li>
            <li>
              Scroll down and tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>
              . Open it anytime full-screen—even offline!
            </li>
          </ol>
        </div>

        {/* Android Chrome Fallback Guide (when browser prompt hasn't fired yet) */}
        {!isIOS && !isInstallable && !isInstalled && (
          <div className="bg-[#FAF9FF] border border-[#d4d1df] rounded-2xl p-4 space-y-2">
            <h3 className="text-sm font-extrabold text-[#241C47]">
              Android (Chrome / Edge) — Manual Shortcut
            </h3>
            <ol className="text-xs sm:text-sm font-semibold text-[#241C47] space-y-1.5 list-decimal pl-5">
              <li>
                Tap the <strong>three-dot menu (⋮)</strong> in the top-right corner of Chrome.
              </li>
              <li>
                Tap <strong>Add to Home screen</strong> (or <strong>Install app</strong>) for a
                full-screen classroom shortcut.
              </li>
            </ol>
          </div>
        )}
      </div>
    </BottomSheet>
  );
};
