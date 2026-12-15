import {
  ArrowLeft,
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
      <h1 className="font-extrabold text-xl sm:text-2xl">{lesson.session.shortTitle}</h1>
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
      <p aria-live="polite">{caption}</p>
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
