/**
 * 100% offline procedural audio (Web Audio API) and browser Text-to-Speech.
 * Designed for iOS Safari & Android Chrome: lazily unlocks AudioContext on first user tap.
 */

let audioCtx: AudioContext | null = null;
let sfxEnabled = true;
let narrationEnabled = true;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function unlockAudioForIOS(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

export function setSfxEnabled(val: boolean): void {
  sfxEnabled = val;
}

export function setNarrationEnabled(val: boolean): void {
  narrationEnabled = val;
  if (!val) stopSpeaking();
}

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    'SpeechSynthesisUtterance' in window
  );
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  delay = 0,
): void {
  if (!sfxEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Gracefully ignore audio errors on restricted devices
  }
}

export function playTapSfx(): void {
  playTone(520, 0.07, 'triangle', 0.06);
}

export function playSuccessSfx(): void {
  playTone(523.25, 0.12, 'triangle', 0.08, 0);
  playTone(659.25, 0.14, 'triangle', 0.08, 0.08);
  playTone(783.99, 0.18, 'sine', 0.07, 0.16);
}

export function playErrorSfx(): void {
  playTone(230, 0.12, 'sawtooth', 0.045, 0);
  playTone(195, 0.16, 'sawtooth', 0.04, 0.09);
}

export function playCelebrationSfx(): void {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, idx) => playTone(f, 0.22, 'triangle', 0.08, idx * 0.09));
}

export function speakText(text: string, force = false): void {
  if (!isSpeechSupported()) return;
  if (!narrationEnabled && !force) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'en-US';
    utter.rate = 0.96;
    utter.pitch = 1.02;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore if device has no local TTS voice
  }
}

export function stopSpeaking(): void {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }
}
