import { useLayoutEffect, useRef, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { CODON_TABLE, getSynonymousCodons } from '../lib/genetics';
import { playTapSfx, speakText, stopSpeaking } from '../lib/audio';
import { BottomSheet } from './SharedUI';

const bases = ['U', 'C', 'A', 'G'] as const;
const spell = (codon: string) => codon.split('').join(' ');

interface CodonChartSheetProps {
  open: boolean;
  initialCodon?: string;
  onClose: () => void;
}

export function CodonChartSheet({ open, initialCodon, onClose }: CodonChartSheetProps) {
  const initial = initialCodon?.trim().toUpperCase().replaceAll('T', 'U');
  return (
    <BottomSheet
      open={open}
      title="mRNA codon chart"
      subtitle="Read 5′ → 3′. Pick bases or tap a codon."
      onClose={onClose}
    >
      <CodonLookup initial={initial && /^[UCAG]{3}$/.test(initial) ? initial : 'AUG'} />
    </BottomSheet>
  );
}

function CodonLookup({ initial }: { initial: string }) {
  const [codon, setCodon] = useState(initial);
  const viewport = useRef<HTMLDivElement>(null);
  const reveal = useRef(true);
  const reading = useRef(false);
  const info = CODON_TABLE[codon];
  const name = info.name.replace(' (START)', '');
  const others = getSynonymousCodons(info.short).filter((key) => key !== codon);

  function stopReading() {
    if (reading.current) stopSpeaking();
    reading.current = false;
  }

  useLayoutEffect(() => stopReading, []);
  function showSelection() {
    const el = viewport.current;
    const selected = el?.querySelector('button[aria-pressed=true]');
    const header = el?.querySelector('thead');
    if (!el || !selected || !header) return;
    const bounds = selected.getBoundingClientRect();
    const top = header.getBoundingClientRect().bottom;
    const bottom = el.getBoundingClientRect().bottom;
    if (bounds.top < top || bounds.bottom > bottom)
      el.scrollTop += (bounds.top + bounds.bottom - top - bottom) / 2;
  }

  useLayoutEffect(() => {
    const el = viewport.current;
    if (!el) return;
    // The dialog gets its dimensions after showModal() and on rotation.
    const observer = new ResizeObserver(showSelection);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    if (reveal.current) showSelection();
  }, [codon]);

  function choose(next: string, fromPicker = false) {
    stopReading();
    playTapSfx();
    reveal.current = fromPicker;
    if (fromPicker && next === codon) showSelection();
    setCodon(next);
  }

  return (
    <div className="codon-lookup">
      <div className="base-picker">
        {['1st base', '2nd base', '3rd base'].map((label, index) => (
          <div key={label} role="group" aria-label={label}>
            <span>
              {label}
              {index === 2 && <small>Wobble</small>}
            </span>
            {bases.map((base) => (
              <button
                key={base}
                aria-pressed={codon[index] === base}
                onClick={() => choose(codon.slice(0, index) + base + codon.slice(index + 1), true)}
              >
                {base}
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className="codon-result">
        <div aria-live="polite" aria-atomic="true">
          <h3>
            <code>{codon}</code> {name} {!info.isStop && <small>({info.short})</small>}
            {info.isStart && <span>Start</span>}
          </h3>
          <p>
            {others.length ? (
              <>
                {info.isStop
                  ? 'Other stops'
                  : 'Other ' + info.short + ' codon' + (others.length === 1 ? '' : 's')}{' '}
                · <strong>{others.join(', ')}</strong>
              </>
            ) : (
              'Only codon for ' + name.toLowerCase()
            )}
          </p>
        </div>
        <button
          aria-label="Read codon decoding aloud"
          onClick={() => {
            reading.current = true;
            speakText(
              spell(codon) +
                (info.isStop ? ' signals a stop.' : ' codes for ' + name + '.') +
                (info.isStart ? ' This is the start codon.' : '') +
                (others.length
                  ? ' Related codons include ' + others.map(spell).join(', ') + '.'
                  : ''),
              true,
            );
          }}
        >
          <Volume2 size={17} />
        </button>
      </div>
      <div className="codon-scroll" ref={viewport} role="region" aria-label="All 64 codons">
        <table
          className="codon-table"
          aria-label="All 64 mRNA codons. First base on the left, second across the top, third on the right."
        >
          <thead>
            <tr>
              <th scope="col">1st</th>
              {bases.map((base) => (
                <th scope="col" key={base} data-match={codon[1] === base}>
                  2nd {base}
                </th>
              ))}
              <th scope="col">3rd</th>
            </tr>
          </thead>
          {bases.map((first) => (
            <tbody key={first} data-selected={first === codon[0]}>
              {bases.map((third, i) => (
                <tr key={third}>
                  {i === 0 && (
                    <th scope="rowgroup" rowSpan={4} data-match={first === codon[0]}>
                      {first}
                    </th>
                  )}
                  {bases.map((second) => {
                    const key = first + second + third;
                    const entry = CODON_TABLE[key];
                    return (
                      <td key={key}>
                        <button
                          aria-pressed={key === codon}
                          aria-label={key + ' ' + entry.name}
                          className={entry.isStart ? 'start' : entry.isStop ? 'stop' : ''}
                          onClick={() => choose(key)}
                        >
                          <code>{key}</code>
                          <span>{entry.short}</span>
                        </button>
                      </td>
                    );
                  })}
                  <th scope="row" data-match={first === codon[0] && third === codon[2]}>
                    {third}
                  </th>
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </div>
  );
}
