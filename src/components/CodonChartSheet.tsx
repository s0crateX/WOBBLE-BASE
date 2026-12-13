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
      title="Interactive mRNA Codon Chart"
      subtitle="Pick 1st, 2nd, and 3rd mRNA bases (U, C, A, G)"
      onClose={onClose}
    >
      <div className="space-y-4">
        {/* Interactive 3-Base Picker */}
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { label: '1st Base', val: b1, setter: setB1 },
              { label: '2nd Base', val: b2, setter: setB2 },
              { label: '3rd (Wobble)', val: b3, setter: setB3 },
            ] as const
          ).map((col) => (
            <div
              key={col.label}
              className="bg-[#FAF9FF] border-2 border-[#241C47] rounded-2xl p-2 space-y-1.5"
            >
              <div className="text-[11px] font-extrabold text-[#58507A] text-center truncate">
                {col.label}
              </div>
              <div className="grid grid-cols-2 gap-1">
                {RNA_BASES.map((base) => {
                  const selected = col.val === base;
                  return (
                    <button
                      key={base}
                      type="button"
                      onClick={() => {
                        playTapSfx();
                        col.setter(base);
                      }}
                      className={`min-h-[40px] rounded-xl border-2 font-mono font-extrabold text-sm transition-transform ${
                        selected
                          ? 'border-[#241C47] ring-2 ring-[#D91C79] scale-[1.03]'
                          : 'border-[#241C47]/40 opacity-85 hover:opacity-100'
                      }`}
                      style={{
                        backgroundColor: selected ? RNA_BASE_COLOR[base] : '#FFFFFF',
                        color: '#241C47',
                      }}
                    >
                      {base}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Decoded Result Card */}
        {info && (
          <div className="bg-[#EEF6FF] border-2 border-[#241C47] rounded-2xl p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#58507A]">
                  mRNA Codon {codon}
                </div>
                <div className="text-xl font-extrabold text-[#241C47] flex flex-wrap items-center gap-2">
                  <span>{info.name}</span>
                  <span className="font-mono text-base text-[#D91C79]">({info.short})</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  speakText(
                    `Codon ${codon.split('').join(' ')} codes for ${info.name}. ${
                      synonyms.length > 1
                        ? `Wobble synonyms include ${synonyms.join(', ')}.`
                        : ''
                    }`,
                    true,
                  )
                }
                aria-label="Read codon decoding aloud"
                className="min-w-[42px] min-h-[42px] rounded-xl border-2 border-[#241C47] bg-white hover:bg-[#FFD23F] flex items-center justify-center shrink-0"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs font-semibold text-[#241C47]">
              {info.isStart && (
                <span className="font-extrabold text-[#0F8F55]">START signal · </span>
              )}
              {info.isStop && (
                <span className="font-extrabold text-[#D4235F]">STOP signal · </span>
              )}
              <span>
                Synonymous (Wobble) codons ({synonyms.length}):{' '}
                <strong className="font-mono">{synonyms.join(', ')}</strong>
              </span>
            </div>
          </div>
        )}

        {/* Compact Full 64-Codon Reference Table */}
        <div className="space-y-1.5">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#58507A]">
            Tap any codon in the 64-codon reference grid:
          </p>
          <div className="overflow-x-auto border-2 border-[#241C47] rounded-2xl">
            <table className="w-full text-[11px] border-collapse">
              <thead className="bg-[#FFD23F] text-[#241C47]">
                <tr>
                  <th className="p-1.5 border-b-2 border-r border-[#241C47] font-extrabold">1st</th>
                  {RNA_BASES.map((colB) => (
                    <th key={colB} className="p-1.5 border-b-2 border-r last:border-r-0 border-[#241C47] font-mono font-extrabold">
                      2nd: {colB}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-[#241C47]">
                {RNA_BASES.map((rowB) => (
                  <tr key={rowB}>
                    <td className="p-1.5 border-r border-[#241C47] bg-[#FAF9FF] font-mono font-extrabold text-center">
                      {rowB}
                    </td>
                    {RNA_BASES.map((colB) => (
                      <td key={colB} className="p-1 border-r last:border-r-0 border-[#EDE9FE] align-top">
                        <div className="space-y-0.5">
                          {RNA_BASES.map((thirdB) => {
                            const key = `${rowB}${colB}${thirdB}`;
                            const entry = CODON_TABLE[key];
                            const isCurrent = key === codon;
                            return (
                              <button
                                key={key}
                                type="button"
                                onClick={() => {
                                  playTapSfx();
                                  setB1(rowB);
                                  setB2(colB);
                                  setB3(thirdB);
                                }}
                                className={`w-full text-left px-1.5 py-0.5 rounded font-mono flex items-center justify-between gap-1 ${
                                  isCurrent
                                    ? 'bg-[#D91C79] text-white font-extrabold'
                                    : entry.isStart
                                    ? 'bg-[#DCFCE7] text-[#14532D] font-bold'
                                    : entry.isStop
                                    ? 'bg-[#FFE4EC] text-[#881337] font-bold'
                                    : 'hover:bg-[#EEF6FF] text-[#241C47]'
                                }`}
                              >
                                <span>{key}</span>
                                <span className="font-sans font-bold">{entry.short}</span>
                              </button>
                            );
                          })}
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </BottomSheet>
  );
};
