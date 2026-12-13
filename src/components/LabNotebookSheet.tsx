import React, { useState } from 'react';
import { Download, Plus, Printer, Trash2 } from 'lucide-react';
import {
  buildLabReportHtml,
  type LabNotebookEntry,
  type WobbleStoreState,
} from '../lib/storage';
import { playSuccessSfx, playTapSfx } from '../lib/audio';
import { BottomSheet } from './SharedUI';

interface LabNotebookSheetProps {
  open: boolean;
  store: WobbleStoreState;
  onAddNote: (entry: Omit<LabNotebookEntry, 'id' | 'timestamp'>) => void;
  onRemoveEntry: (id: string) => void;
  onClearAll: () => void;
  onClose: () => void;
}

export const LabNotebookSheet: React.FC<LabNotebookSheetProps> = ({
  open,
  store,
  onAddNote,
  onRemoveEntry,
  onClearAll,
  onClose,
}) => {
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const handleAddQuickNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() && !noteBody.trim()) return;
    playSuccessSfx();
    onAddNote({
      sessionId: Math.max(1, Math.min(8, store.highestCompleted + 1)),
      sessionTitle: 'Student Reflection',
      title: noteTitle.trim() || 'Lab Observation',
      notes: noteBody.trim(),
    });
    setNoteTitle('');
    setNoteBody('');
  };

  const handleDownloadHtml = () => {
    playSuccessSfx();
    const html = buildLabReportHtml(store);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeNick = (store.nickname || 'student').replace(/[^a-z0-9_-]/gi, '_').toLowerCase();
    a.download = `wobble-base-lab-report-${safeNick}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handlePrint = () => {
    playTapSfx();
    window.print();
  };

  return (
    <BottomSheet
      open={open}
      title="Student Lab Recording Table"
      subtitle={`${store.nickname || 'Learner'} · ${store.labNotebook.length} saved observations · Stored offline`}
      onClose={() => {
        setConfirmClear(false);
        onClose();
      }}
    >
      <div className="space-y-4">
        {/* Export Action Row */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleDownloadHtml}
            className="wb-btn min-h-[46px] px-3 py-2 rounded-2xl bg-[#22C58B] text-[#241C47] font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-4 h-4 shrink-0" />
            Save Offline Report
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="wb-btn min-h-[46px] px-3 py-2 rounded-2xl bg-[#FFD23F] text-[#241C47] font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Printer className="w-4 h-4 shrink-0" />
            Print / Save PDF
          </button>
        </div>

        {/* Add Reflection Form */}
        <form
          onSubmit={handleAddQuickNote}
          className="bg-[#FAF9FF] border-2 border-[#241C47] rounded-2xl p-3.5 space-y-2"
        >
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#58507A]">
            Add a Quick Lab Note or Group Reflection
          </p>
          <input
            type="text"
            value={noteTitle}
            onChange={(e) => setNoteTitle(e.target.value)}
            placeholder="Topic (e.g., Group 3 DNA Observation)"
            className="w-full min-h-[42px] px-3 rounded-xl border-2 border-[#241C47] bg-white text-sm font-semibold text-[#241C47]"
          />
          <textarea
            value={noteBody}
            onChange={(e) => setNoteBody(e.target.value)}
            rows={2}
            placeholder="Write what changed in the DNA, protein, or trait..."
            className="w-full px-3 py-2 rounded-xl border-2 border-[#241C47] bg-white text-sm font-semibold text-[#241C47]"
          />
          <button
            type="submit"
            className="wb-btn min-h-[42px] px-4 py-1.5 rounded-xl bg-[#EEF6FF] text-[#241C47] font-extrabold text-xs flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Add Entry
          </button>
        </form>

        {/* Recorded Table Entries */}
        {store.labNotebook.length === 0 ? (
          <div className="text-center py-6 px-4 bg-[#FAF9FF] border-2 border-dashed border-[#D4CDF0] rounded-2xl text-sm text-[#58507A]">
            No lab entries recorded yet. Tap <strong>Save to Lab Log</strong> inside any session
            activity or add a reflection above.
          </div>
        ) : (
          <div className="space-y-2.5">
            {store.labNotebook.map((entry) => (
              <div
                key={entry.id}
                className="bg-white border-2 border-[#241C47] rounded-2xl p-3.5 space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#D91C79]">
                      Session {entry.sessionId} · {entry.sessionTitle}
                    </div>
                    <h3 className="text-sm font-extrabold text-[#241C47]">{entry.title}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playTapSfx();
                      onRemoveEntry(entry.id);
                    }}
                    aria-label={`Delete entry ${entry.title}`}
                    className="min-w-[36px] min-h-[36px] rounded-lg border border-[#D4CDF0] hover:bg-[#FFE4EC] flex items-center justify-center text-[#58507A] hover:text-[#D4235F] shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {(entry.originalDna || entry.mutatedDna || entry.mrna) && (
                  <div className="font-mono text-xs bg-[#FAF9FF] border border-[#EDE9FE] rounded-xl p-2 space-y-0.5 text-[#241C47] break-all">
                    {entry.originalDna && <div>Orig: {entry.originalDna}</div>}
                    {entry.mutatedDna && <div>Mut: {entry.mutatedDna}</div>}
                    {entry.mrna && <div>mRNA: {entry.mrna}</div>}
                  </div>
                )}

                {entry.aminoAcids && entry.aminoAcids.length > 0 && (
                  <div className="text-xs font-mono font-bold text-[#0F8F55]">
                    Protein: {entry.aminoAcids.join(' – ')}
                  </div>
                )}

                {entry.traitOrEffect && (
                  <p className="text-xs sm:text-sm font-semibold text-[#241C47]">
                    {entry.traitOrEffect}
                  </p>
                )}

                {entry.notes && (
                  <p className="text-xs text-[#58507A]">{entry.notes}</p>
                )}
              </div>
            ))}

            {/* Clear all confirmation */}
            <div className="pt-2 flex justify-end">
              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="text-xs font-bold text-[#D4235F] underline"
                >
                  Clear all entries
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#D4235F]">Erase all lab notes?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      setConfirmClear(false);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#D4235F] text-white text-xs font-extrabold"
                  >
                    Yes, clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-3 py-1.5 rounded-lg border border-[#241C47] text-xs font-bold"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </BottomSheet>
  );
};
