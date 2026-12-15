import { useEffect, useState, useEffectEvent, useRef } from 'react';
import { ArrowRight, Check, Delete, RotateCcw, Timer, Users } from 'lucide-react';
import { shuffled, scrambled } from '../lib/shuffle';
import { playSuccessSfx, playErrorSfx } from '../lib/audio';
import { LessonVoice, type Voice } from './LessonVoice';
import { ZoomDiagram } from './ZoomDiagram';

const cards = [
  { name: 'Nucleus', picture: 1 },
  { name: 'Chromosome', picture: 2 },
  { name: 'Cell', picture: 0 },
  { name: 'Gene', picture: 4 },
  { name: 'DNA', picture: 3 },
];
export const cardIntro =
  'Choose a card. Your group has 30 seconds to name the picture by unscrambling the letters. Each correct word earns one point.';
type Round = { id: number; group: number; correct: boolean };
function deal() {
  return shuffled(
    cards.map((card, id) => ({ ...card, id, letters: scrambled([...card.name.toUpperCase()]) })),
  );
}

export function PictureCards({
  voice,
  on,
  completed,
  next,
  busy,
}: {
  voice: Voice;
  on: boolean;
  completed: () => void;
  next: () => void;
  busy: (value: boolean) => void;
}) {
  const round = useRef<HTMLDivElement>(null);
  const [deck, setDeck] = useState(deal);
  const [groups, setGroups] = useState(1);
  const [history, setHistory] = useState<Round[]>([]);
  const [current, setCurrent] = useState<number | null>(null);
  const [picked, setPicked] = useState<number[]>([]);
  const [deadline, setDeadline] = useState(0);
  const [time, setTime] = useState(30);
  const card = current === null ? null : deck[current];
  const result = history.find((r) => r.id === card?.id);
  const team = result?.group ?? history.length % groups;
  const scores = Array.from(
    { length: groups },
    (_, i) => history.filter((r) => r.group === i && r.correct).length,
  );
  const finished = history.length === cards.length;
  const winners = scores.flatMap((score, i) => (score === Math.max(...scores) ? [i + 1] : []));
  const word = picked.map((i) => card?.letters[i]).join('');
  const [untimed, setUntimed] = useState(false);
  const playing = !!card && !result;
  function open(index: number) {
    if (card || history.some((r) => r.id === deck[index].id)) return;
    if (window.matchMedia("(max-height: 740px)").matches) {
      requestAnimationFrame(() => round.current?.scrollIntoView({block:"start"}));
    } else window.scrollTo(0, 0);
    setPicked([]);
    setCurrent(index);
    setTime(30);
    setDeadline(Date.now() + 30000);
    busy(true);
    voice.read('Tap letters to spell the word, then check it.');
  }
  function finish(correct: boolean) {
    if (!card || result) return;
    const won = correct && (untimed || Date.now() < deadline);
    setHistory((prev) =>
      prev.some((r) => r.id === card.id)
        ? prev
        : [...prev, { id: card.id, group: team, correct: won }],
    );
    busy(false);
    if (history.length + 1 === cards.length) completed();
    if (won) playSuccessSfx();
    else playErrorSfx();
    voice.read(
      (won
        ? 'Correct! One point. '
        : !untimed && Date.now() >= deadline
          ? 'Time is up. '
          : 'The answer is ') +
        card.name +
        '.',
    );
  }
  const expire = useEffectEvent(() => finish(false));
  useEffect(() => {
    if (!playing || untimed) return;
    const tick = () => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setTime(left);
      if (!left) {
        window.clearInterval(timer);
        expire();
      }
    };
    const timer = window.setInterval(tick, 200);
    return () => window.clearInterval(timer);
  }, [playing, untimed, deadline]);
  function choose(index: number) {
    if (!playing || picked.includes(index)) return;
    setPicked([...picked, index]);
  }
  function check() {
    if (!card || !playing) return;
    if (word === card.name.toUpperCase()) finish(true);
    else if (!untimed && Date.now() >= deadline) finish(false);
    else {
      playErrorSfx();
      setPicked([]);
      voice.read('Try another order. Look closely at the picture.');
    }
  }
  function back() {
    window.scrollTo(0, 0);
    setCurrent(null);
    setPicked([]);
    voice.read(
      finished
        ? 'How are these five words connected? Which structures hold the instructions for traits? Explain why.'
        : 'Choose another card.',
    );
  }
  const guide = <LessonVoice voice={voice} on={on} />;
  return (
    <section className="lesson-panel card-game">
      <div className="lesson-heading">
        <h2>Pick My Card!</h2>
        <span>{history.length} of 5 played</span>
      </div>
      {!card && history.length === 0 && (
        <>
          <div className="group-options">
            <Users size={16} />
            Groups
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} aria-pressed={groups === n} onClick={() => setGroups(n)}>
                {n}
              </button>
            ))}
          </div>
          <label className="practice">
            <input
              type="checkbox"
              checked={untimed}
              onChange={(e) => {
                setUntimed(e.target.checked);
                voice.read(
                  e.target.checked ? 'Practice without a timer. Pick a card to start.' : cardIntro,
                );
              }}
            />
            Practice without a timer
          </label>
        </>
      )}
      {groups > 1 && (
        <div className="scores">
          {scores.map((score, i) => (
            <span key={i} data-turn={!finished && team === i}>
              Group {i + 1} · {score}
            </span>
          ))}
        </div>
      )}
      {card ? (
        <div ref={round} className="round" key={card.id}>
          <div className="round-top">
            <strong>
              Card {card.id + 1}
              {groups > 1 ? ' · Group ' + (team + 1) : ''}
            </strong>
            <span data-low={time <= 5 && !result}>
              <Timer size={15} />
              {result
                ? result.correct
                  ? '+1 point'
                  : '0 points'
                : untimed
                  ? 'Practice'
                  : time + 's'}
            </span>
          </div>
          <ZoomDiagram zoomIdx={card.picture} level={card} mystery={!result} />
          {!result && (
            <>
              <div className="word-slot">
                <output aria-label="Your answer">{word || 'Your word'}</output>
                <button
                  aria-label="Remove last letter"
                  disabled={!picked.length}
                  onClick={() => setPicked(picked.slice(0, -1))}
                >
                  <Delete size={18} />
                </button>
              </div>
              <div className="letter-tray">
                {card.letters.map((letter, i) => (
                  <button key={i} disabled={picked.includes(i)} onClick={() => choose(i)}>
                    {letter}
                  </button>
                ))}
              </div>
              <div className="word-actions">
                <button className="quiet" onClick={() => finish(false)}>
                  Pass
                </button>
                <button
                  className="lesson-next"
                  disabled={picked.length !== card.letters.length}
                  onClick={check}
                >
                  Check word <Check />
                </button>
              </div>
            </>
          )}
          {guide}
          {result?.correct && groups > 1 && (
            <details className="discussion">
              <summary>Credit another group</summary>
              <p>If another group answered first, give them the point.</p>
              <div className="group-options">
                {scores.map((_, i) => (
                  <button
                    key={i}
                    aria-pressed={team === i}
                    onClick={() =>
                      setHistory((prev) =>
                        prev.map((row) => (row.id === card.id ? { ...row, group: i } : row)),
                      )
                    }
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
            </details>
          )}
          {result && (
            <button className="lesson-next" onClick={back}>
              {finished ? 'See scores' : 'Pick another card'} <ArrowRight />
            </button>
          )}
        </div>
      ) : (
        <>
          <p className="turn">
            {finished
              ? groups === 1
                ? scores[0] + ' of 5 points'
                : winners.length === 1
                  ? 'Group ' + winners[0] + ' wins!'
                  : 'Tie between groups ' + winners.join(', ')
              : groups > 1
                ? 'Group ' +
                  (team + 1) +
                  ', pick a card. The first group to answer correctly scores.'
                : 'Pick any face-down card.'}
          </p>
          <div className="deck">
            {deck.map((c, i) => {
              const played = history.find((r) => r.id === c.id);
              return (
                <button
                  className="picture-card"
                  data-card={c.id}
                  key={c.id}
                  disabled={!!played}
                  onClick={() => open(i)}
                  aria-label={'Card ' + (c.id + 1) + (played ? ' ' + c.name : '')}
                >
                  <span>{c.id + 1}</span>
                  <strong>{played ? c.name : '?'}</strong>
                  <small>{played ? (played.correct ? '+1 pt' : '0 pts') : '✦'}</small>
                </button>
              );
            })}
          </div>
          {guide}
          {finished && (
            <>
              <button className="lesson-next" onClick={next}>
                Build the ladder <ArrowRight />
              </button>
              <button
                className="quiet"
                onClick={() => {
                  setHistory([]);
                  setDeck(deal());
                  setUntimed(false);
                  voice.read(cardIntro);
                }}
              >
                <RotateCcw size={14} />
                Play again
              </button>
            </>
          )}
        </>
      )}
    </section>
  );
}
