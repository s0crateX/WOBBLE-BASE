import { useLayoutEffect, useRef } from 'react';
import { WobbleMascot } from './SharedUI';
import {
  ArrowLeft,
  BookOpen,
  AudioLines,
  Pause,
  Play,
  RotateCcw,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { useLessonVoice } from '../hooks/useLessonVoice';
import type { SessionComponentProps } from '../sessions/types';

export type Voice = ReturnType<typeof useLessonVoice>;

export function LessonTitle({ lesson }: { lesson: SessionComponentProps }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    if (document.activeElement === document.body) heading.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div className="lesson-title flex flex-1 items-center gap-1.5 min-w-0">
      <button
        type="button"
        className="lesson-back lg:hidden"
        aria-label="Back to sessions"
        onClick={lesson.onBackToHub}
      >
        <ArrowLeft size={19} aria-hidden="true" />
      </button>
      <h1
        ref={heading}
        tabIndex={-1}
        className={
          lesson.cheerMessage
            ? 'max-lg:sr-only font-extrabold text-xl sm:text-2xl'
            : 'font-extrabold text-xl sm:text-2xl'
        }
      >
        {lesson.session.shortTitle}
      </h1>
      <span role="status" className="lg:hidden text-xs font-extrabold text-[#573bb6]">
        {lesson.cheerMessage}
      </span>
      <button
        type="button"
        className="lesson-back lesson-log lg:hidden ml-auto"
        aria-label="Open Lab Log"
        title="Lab Log"
        onClick={lesson.onOpenLabLog}
      >
        <BookOpen size={17} aria-hidden="true" />
      </button>
    </div>
  );
}

export function VoiceSwitch({ on, toggle }: { on: boolean; toggle: () => void }) {
  return (
    <button className="voice-switch" type="button" aria-pressed={on} onClick={toggle}>
      {on ? <Volume2 size={17} /> : <VolumeX size={17} />}Voice {on ? 'on' : 'off'}
    </button>
  );
}

export function LessonVoice({
  voice,
  on,
  title,
  progress,
}: {
  voice: Voice;
  on: boolean;
  title?: string;
  progress?: string;
}) {
  const { status, caption } = voice;
  const speaking = status === 'playing' || status === 'starting';
  const paused = status === 'paused';
  return (
    <section className="lesson-caption" aria-label="Lesson guide">
      {title && (
        <div className="flex flex-wrap items-center justify-between gap-1">
          <h3 className="font-extrabold">{title}</h3>
          <span className="text-xs font-bold text-[#6246ac]">{progress}</span>
        </div>
      )}
      <div className="wb-coach">
        <WobbleMascot
          size={36}
          bob={false}
          mood={caption.startsWith('Correct') ? 'cheer' : 'happy'}
        />
        <p aria-live="polite">{caption}</p>
      </div>
      {on && (
        <>
          {status === 'unavailable' && (
            <p role="status">
              Voice unavailable. Read along above or retry with an English voice installed.
            </p>
          )}
          <div className="lesson-audio">
            <button onClick={speaking ? voice.pause : paused ? voice.resume : voice.replay}>
              {speaking ? <Pause /> : <Play />}
              {speaking ? 'Pause voice' : paused ? 'Resume' : 'Listen'}
            </button>
            {(speaking || paused) && (
              <>
                <button onClick={voice.replay}>
                  <RotateCcw />
                  Replay
                </button>
                <button onClick={voice.stop}>
                  <Square />
                  Stop
                </button>
              </>
            )}
            {status === 'playing' && (
              <AudioLines className="voice-wave motion-safe:animate-pulse" aria-label="Speaking" />
            )}
          </div>
        </>
      )}
    </section>
  );
}
