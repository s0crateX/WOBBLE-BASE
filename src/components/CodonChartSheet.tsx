import React, { useEffect, useMemo, useState } from 'react';
import { Volume2 } from 'lucide-react';
import {
  CODON_TABLE,
  RNA_BASE_COLOR,
  getSynonymousCodons,
  type RnaBase,
} from '../lib/genetics';
import { playTapSfx, speakText } from '../lib/audio';
import { BottomSheet } from './SharedUI';

const RNA_BASES: RnaBase[] = ['U', 'C', 'A', 'G'];

interface CodonChartSheetProps {
  open: boolean;
  initialCodon?: string;
  onClose: () => void;
}

export const CodonChartSheet: React.FC<CodonChartSheetProps> = ({
  open,
  initialCodon,
  onClose,
}) => {
  const [b1, setB1] = useState<RnaBase>('A');
  const [b2, setB2] = useState<RnaBase>('U');
  const [b3, setB3] = useState<RnaBase>('G');

  useEffect(() => {
    if (!initialCodon) return;
    const clean = initialCodon.toUpperCase().replace(/T/g, 'U').replace(/[^AUCG]/g, '');
    if (clean.length === 3) {
      setB1(clean[0] as RnaBase);
      setB2(clean[1] as RnaBase);
      setB3(clean[2] as RnaBase);
    }
  }, [initialCodon, open]);

  const codon = `${b1}${b2}${b3}`;
  const info = CODON_TABLE[codon];
  const synonyms = useMemo(
    () => (info ? getSynonymousCodons(info.short) : []),
    [info],
  );

  return (
    <BottomSheet
      open={open}
      title="mRNA codon chart"
      subtitle="Choose one base per row or tap a codon below."
      onClose={onClose}
    >
      <div className="base-picker">
        {([setB1, setB2, setB3] as const).map((choose, index) => {
          const label = ['1st base', '2nd base', '3rd base'][index];
          return (
            <div key={label} role="group" aria-label={label}>
              <span>{label}{index === 2 && <small>Wobble</small>}</span>
              {RNA_BASES.map(base => (
                <button key={base} aria-pressed={codon[index] === base}
                  style={{ borderBottomColor: RNA_BASE_COLOR[base] }}
                  onClick={() => { playTapSfx(); choose(base); }}>
                  {base}
                </button>
              ))}
            </div>
          );
        })}
      </div>

      <div className="codon-result">
        <div aria-live="polite" aria-atomic="true">
          <h3>
            <code>{codon}</code> {info.name.replace(' (START)', '')} {!info.isStop && <small>({info.short})</small>}
            {info.isStart && <span>Start</span>}
          </h3>
          <p>
            {info.isStop ? 'Stop codons' : 'Codons for ' + info.short}
            {' · '}<strong>{synonyms.join(', ')}</strong>
          </p>
        </div>
        <button aria-label="Read codon decoding aloud" onClick={() =>
          speakText(codon.split('').join(' ') + (info.isStop
            ? ' signals a stop.' : ' codes for ' + info.name + '.') +
            (synonyms.length > 1 ? ' Related codons include ' + synonyms.join(', ') + '.' : ''), true)
        }>
          <Volume2 size={17} />
        </button>
      </div>

      <h3 className="reference-heading">All 64 codons</h3>
      <table className="codon-table" aria-label="First base by row, second base by column">
        <thead>
          <tr>
            <th scope="col">1st</th>
            {RNA_BASES.map(base => <th scope="col" key={base}>2nd {base}</th>)}
          </tr>
        </thead>
        <tbody>
          {RNA_BASES.map(first => (
            <tr key={first}>
              <th scope="row">{first}</th>
              {RNA_BASES.map(second => (
                <td key={second}>
                  {RNA_BASES.map(third => {
                    const key = first + second + third;
                    const entry = CODON_TABLE[key];
                    return (
                      <button key={key} aria-pressed={key === codon}
                        className={entry.isStart ? 'start' : entry.isStop ? 'stop' : ''}
                        onClick={() => {
                          playTapSfx();
                          setB1(first);
                          setB2(second);
                          setB3(third);
                        }}>
                        <code>{key}</code> <span>{entry.short}</span>
                      </button>
                    );
                  })}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </BottomSheet>
  );
};
