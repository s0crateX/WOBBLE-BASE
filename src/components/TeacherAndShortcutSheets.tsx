import React, { useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Download,
  LockOpen,
  RotateCcw,
  Share,
  Smartphone,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import type { GraphicsPreference, WobbleStoreState } from '../lib/storage';
import { playSuccessSfx, playTapSfx } from '../lib/audio';
import { BottomSheet } from './SharedUI';

/* ---------- Teacher Mode & Classroom Settings Sheet ---------- */
interface TeacherSheetProps {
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
      title="Teacher Mode & Device Settings"
      subtitle="Unlock sessions for class demos, switch 3D/Lite graphics, or adjust audio"
      onClose={() => {
        setConfirmReset(false);
        onClose();
      }}
    >
      <div className="space-y-4">
        {/* Teacher Unlock Toggle */}
        <div className="bg-[#EEF6FF] border-2 border-[#241C47] rounded-2xl p-4 space-y-2.5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-[#241C47] flex items-center gap-1.5">
                <LockOpen className="w-4 h-4 text-[#D91C79]" />
                Teacher Mode: Unlock All 8 Sessions
              </h3>
              <p className="text-xs text-[#58507A] mt-0.5">
                Jump freely to any session or step for class projection. Shortcut:{' '}
                <span className="font-mono font-bold">Ctrl + Shift + T</span>
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={store.teacherUnlockedAll}
              onClick={() => {
                playSuccessSfx();
                onToggleTeacherUnlock();
              }}
              className={`min-w-[68px] min-h-[42px] px-3 rounded-xl border-2 border-[#241C47] font-extrabold text-xs shrink-0 ${
                store.teacherUnlockedAll
                  ? 'bg-[#22C58B] text-[#241C47]'
                  : 'bg-white text-[#58507A]'
              }`}
            >
              {store.teacherUnlockedAll ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* Graphics Performance Selector (Zero-Lag Low-Spec Phone Control) */}
        <div className="bg-[#FAF9FF] border-2 border-[#241C47] rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-[#241C47] flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-[#2FA8FF]" />
              Graphics Mode ({activeGraphicsMode === '3d' ? '3D WebGL active' : 'Lite 2D active'})
            </h3>
          </div>
          <p className="text-xs text-[#58507A]">
            {isLowSpec
              ? 'Optimized low-power GPU settings detected automatically. Switch to Lite 2D anytime for zero-GPU battery saving.'
              : '3D WebGL uses batched instanced rendering with idle pause. Switch to Lite 2D anytime for older phones.'}
          </p>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'auto', label: 'Auto' },
                { id: '3d', label: '3D WebGL' },
                { id: 'lite2d', label: 'Lite 2D' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  playTapSfx();
                  onSetGraphicsPref(opt.id);
                }}
                className={`min-h-[44px] rounded-xl border-2 border-[#241C47] font-extrabold text-xs sm:text-sm ${
                  store.graphicsPref === opt.id
                    ? 'bg-[#FFD23F] text-[#241C47] shadow-[0_2px_0_#241C47]'
                    : 'bg-white text-[#241C47]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Audio & Offline Narration Controls */}
        <div className="bg-[#FAF9FF] border-2 border-[#241C47] rounded-2xl p-4 space-y-2.5">
          <h3 className="text-sm font-extrabold text-[#241C47]">
            Offline Sound & Voice Narration
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                playTapSfx();
                onToggleSfx();
              }}
              className={`min-h-[46px] px-3 rounded-xl border-2 border-[#241C47] font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 ${
                store.sfxOn ? 'bg-[#DCFCE7] text-[#14532D]' : 'bg-white text-[#58507A]'
              }`}
            >
              {store.sfxOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              Sound Effects: {store.sfxOn ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={() => {
                playTapSfx();
                onToggleNarration();
              }}
              className={`min-h-[46px] px-3 rounded-xl border-2 border-[#241C47] font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 ${
                store.narrationOn ? 'bg-[#DCFCE7] text-[#14532D]' : 'bg-white text-[#58507A]'
              }`}
            >
              {store.narrationOn ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
              Voice Readout: {store.narrationOn ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* Reset Student Progress */}
        <div className="border-t-2 border-[#EDE9FE] pt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-[#58507A]">
            Reset progress for <strong>{store.nickname || 'current student'}</strong> on this device
          </div>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[40px] px-3.5 rounded-xl border-2 border-[#D4235F] text-[#D4235F] font-extrabold text-xs flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Progress
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                  onClose();
                }}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#D4235F] text-white font-extrabold text-xs"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[40px] px-3 rounded-xl border-2 border-[#241C47] text-xs font-bold"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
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
      title="Offline Mode & Phone Shortcut"
      subtitle="Works 100% in your browser — no app store download required"
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="bg-[#DCFCE7] border-2 border-[#0F8F55] rounded-2xl p-3.5 flex items-start gap-2.5 text-sm text-[#14532D]">
          <WifiOff className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-extrabold">
              {offlineReady
                ? 'Cached for Offline Classroom Use!'
                : 'Caching Automatically in Your Browser'}
            </p>
            <p className="text-xs font-semibold mt-0.5">
              Once opened once, all 8 DNA labs, the 3D helix, Codon Chart, and Lab Log stay inside
              your phone browser even with zero Wi-Fi or mobile data.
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
            className="wb-btn w-full min-h-[50px] px-5 py-3 rounded-2xl bg-[#D91C79] text-white font-extrabold text-base flex items-center justify-center gap-2"
          >
            <Download className="w-5 h-5" />
            Add WOBBLE BASE Shortcut to Home Screen
          </button>
        )}

        {(isInstalled || installedNow) && (
          <div className="bg-[#EEF6FF] border-2 border-[#241C47] rounded-2xl p-3.5 text-sm font-bold text-[#241C47] flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-[#0F8F55] shrink-0" />
            WOBBLE BASE shortcut is already added on this phone!
          </div>
        )}

        {/* iPhone / iPad Safari Step-by-Step Guide */}
        <div
          className={`border-2 border-[#241C47] rounded-2xl p-4 space-y-2.5 ${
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
          <div className="bg-[#FAF9FF] border-2 border-[#241C47] rounded-2xl p-4 space-y-2">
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
