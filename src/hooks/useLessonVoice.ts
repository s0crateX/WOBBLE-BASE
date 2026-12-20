import { useCallback, useEffect, useRef, useState } from 'react';
import { isSpeechSupported, stopSpeaking } from '../lib/audio';

type Status = 'idle' | 'starting' | 'playing' | 'paused' | 'unavailable';

export function spokenLesson(text: string) {
  return text
    .replace(/\b(HBB|CFTR)\b/g, gene => gene.split('').join(' '))
    .replace(/\bTP53\b/g, 'T P fifty three')
    .replace(/\bMC1R\b/g, 'M C one R')
    .replace(/\btRNA\b/g, 'transfer R N A')
    .replace(/\bCCR5-delta32\b/g, 'C C R five delta thirty two')
    .replace(/5′/g, 'five prime')
    .replace(/3′/g, 'three prime')
    .replace(/\bRNA\b/g, 'R N A')
    .replace(/\bC–G\b/g, 'cytosine and guanine')
    .replace(/_{3,}/g, 'blank')
    .replace(/\bmRNA\b/g, 'messenger R N A')
    .replace(/\b[ACGTU]{3}\b/g, (triplet) => triplet.split('').join(' '))
    .replace(/\s*→\s*/g, ', then ')
    .replace(/\bDNA\b/g, 'D N A')
    .replace(/\bA and T\b/g, 'adenine and thymine')
    .replace(/\bG and C\b/g, 'guanine and cytosine')
    .replace(/PO₄/g, 'phosphate')
    .replace(/A[–=]T/g, 'adenine and thymine')
    .replace(/G–C/g, 'guanine and cytosine')
    .replace(/C≡G/g, 'cytosine and guanine')
    .replace(/\s*\+\s*/g, ' plus ')
    .replace(/\bA, T, C, and G/g, 'adenine, thymine, cytosine, and guanine');
}

export function useLessonVoice(enabled: boolean, introduction: string) {
  const [status, setStatus] = useState<Status>('idle');
  const [caption, setCaption] = useState(introduction);
  const currentMessage = useRef(introduction);
  const active = useRef<SpeechSynthesisUtterance | null>(null);
  const cursor = useRef(0);
  const timeout = useRef<number | undefined>(undefined);
  const cancel = useCallback(() => {
    window.clearTimeout(timeout.current);
    active.current = null;
    stopSpeaking();
  }, []);

  const read = useCallback(
    (text: string, offset = 0) => {
      cancel();
      currentMessage.current = text;
      setCaption(text);
      cursor.current = offset;
      if (!enabled) {
        setStatus('idle');
        return;
      }
      if (!isSpeechSupported()) {
        setStatus('unavailable');
        return;
      }
      try {
        const engine = window.speechSynthesis;
        const utter = new SpeechSynthesisUtterance(spokenLesson(text).slice(offset));
        const voices = engine.getVoices().filter((v) => /^en[-_]/i.test(v.lang));
        const voice =
          voices.find((v) => v.localService && v.lang === 'en-US') ??
          voices.find((v) => v.localService);
        if (voice) utter.voice = voice;
        utter.lang = voice?.lang ?? 'en-US';
        utter.rate = 0.92;
        active.current = utter;
        setStatus('starting');
        utter.onstart = () => {
          if (active.current !== utter) return;
          window.clearTimeout(timeout.current);
          setStatus('playing');
        };
        utter.onboundary = (e) => {
          if (active.current === utter && e.name === 'word') cursor.current = offset + e.charIndex;
        };
        const finish = (next: Status) => {
          if (active.current !== utter) return;
          window.clearTimeout(timeout.current);
          active.current = null;
          setStatus(next);
        };
        utter.onend = () => finish('idle');
        utter.onerror = () => finish('unavailable');
        timeout.current = window.setTimeout(() => {
          if (active.current === utter) {
            cancel();
            setStatus('unavailable');
          }
        }, 5000);
        engine.speak(utter);
      } catch {
        cancel();
        setStatus('unavailable');
      }
    },
    [enabled, cancel],
  );

  useEffect(() => {
    if (!enabled) {
      cancel();
      setStatus('idle');
    }
    return cancel;
  }, [enabled, cancel]);

  // Start only on entry. Later messages run directly within the learner's tap.
  const initialRead = useRef(read);
  useEffect(() => {
    const start = window.setTimeout(() => initialRead.current(currentMessage.current), 0);
    const hide = () => {
      if (document.hidden) {
        cancel();
        setStatus('idle');
      }
    };
    document.addEventListener('visibilitychange', hide);
    return () => {
      window.clearTimeout(start);
      document.removeEventListener('visibilitychange', hide);
    };
  }, [cancel]);

  return {
    status,
    caption,
    read,
    stop: () => {
      cancel();
      setStatus('idle');
    },
    // Mobile speech engines can implement pause as cancel. Restart at the
    // last reported word, or the beginning for voices without boundary events.
    pause: () => {
      cancel();
      setStatus('paused');
    },
    resume: () => read(caption, cursor.current),
    replay: () => read(caption),
  };
}
