import { GrowingTextarea } from './GrowingTextarea';
import React, { useState } from 'react';
import { Download, Printer, Trash2 } from 'lucide-react';
import { buildLabReportHtml, type LabNotebookEntry, type WobbleStoreState } from '../lib/storage';
import { playSuccessSfx, playTapSfx } from '../lib/audio';
import { SESSIONS } from '../lib/curriculum';
import { BottomSheet } from './SharedUI';

interface LabNotebookSheetProps {
  open: boolean;
  activeSessionId: number | null;
  store: WobbleStoreState;
  onAddNote: (entry: Omit<LabNotebookEntry, 'id' | 'timestamp'>) => void;
  onRemoveEntry: (id: string) => void;
  onClearAll: () => void;
  onClose: () => void;
}

export const LabNotebookSheet: React.FC<LabNotebookSheetProps> = ({
  open,
  activeSessionId,
  store,
  onAddNote,
  onRemoveEntry,
  onClearAll,
  onClose,
}) => {
  const entries = store.labNotebook;
  const sessionId = activeSessionId ?? Math.min(8, store.highestCompleted + 1);
  const [drafts, setDrafts] = useState<Record<number, { title: string; body: string }>>({});
  const draft = drafts[sessionId] ?? { title: '', body: '' };
  const [composing, setComposing] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const showForm = !entries.length || composing;

  function close() {
    setPending(null);
    setComposing(false);
    setMessage('');
    onClose();
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.title.trim() && !draft.body.trim()) return;
    playSuccessSfx();
    onAddNote({
      sessionId,
      sessionTitle: SESSIONS[sessionId - 1].title,
      title: draft.title.trim() || 'Lab observation',
      notes: draft.body.trim(),
    });
    setDrafts({ ...drafts, [sessionId]: { title: '', body: '' } });
    setComposing(false);
    setPending(null);
    setMessage('Entry added to Session ' + sessionId);
  }

  function confirmation(id: string) {
    const all = id === 'all';
    return (
      <div className="log-confirm" role="group" aria-label="Confirm deletion">
        <strong>{all ? 'Clear all entries?' : 'Delete this entry?'}</strong>
        <button type="button" onClick={() => setPending(null)}>
          Cancel
        </button>
        <button
          type="button"
          className="log-danger"
          onClick={() => {
            if (all) onClearAll();
            else onRemoveEntry(id);
            setMessage(all ? 'Lab Log cleared' : 'Entry deleted');
            setPending(null);
          }}
        >
          {all ? 'Clear all' : 'Delete'}
        </button>
      </div>
    );
  }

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
      title="Lab Log"
      subtitle={
        store.nickname +
        ' · ' +
        entries.length +
        (entries.length === 1 ? ' entry' : ' entries') +
        ' on this device'
      }
      onClose={close}
    >
      <div className="lab-log">
        {entries.length > 0 && (
          <div className="log-actions">
            <button
              type="button"
              aria-expanded={composing}
              onClick={() => {
                setComposing(!composing);
                setPending(null);
                setMessage('');
              }}
            >
              {composing ? 'Hide form' : draft.title || draft.body ? 'Resume note' : 'New note'}
            </button>
            <button onClick={handleDownloadHtml} aria-label="Download HTML report">
              <Download size={15} />
              Download
            </button>
            <button onClick={handlePrint}>
              <Printer size={15} />
              Print / PDF
            </button>
          </div>
        )}
        {showForm && (
          <form onSubmit={save}>
            <div className="log-heading">
              <h3>New observation</h3>
              <span>Session {sessionId}</span>
            </div>
            <input
              aria-label="Topic"
              placeholder="Topic (optional)"
              value={draft.title}
              onChange={(e) =>
                setDrafts({ ...drafts, [sessionId]: { ...draft, title: e.target.value } })
              }
            />
            <GrowingTextarea
              aria-label="Observation"
              placeholder="What did you notice?"
              rows={2}
              value={draft.body}
              onChange={(e) =>
                setDrafts({ ...drafts, [sessionId]: { ...draft, body: e.target.value } })
              }
            />
            <button type="submit" disabled={!draft.title.trim() && !draft.body.trim()}>
              Save entry
            </button>
          </form>
        )}
        <p role="status" className="log-message">
          {message}
        </p>
        {!entries.length && (
          <p className="empty-log">Notes and results you save during lessons will appear here.</p>
        )}
        {entries.map((entry) => (
          <article key={entry.id} className="log-entry">
            <div className="log-heading">
              <div>
                <div className="log-meta">
                  <span title={entry.sessionTitle}>Session {entry.sessionId}</span>
                  <time>
                    {new Date(entry.timestamp).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </time>
                </div>
                <h3>{entry.title}</h3>
              </div>
              {pending !== entry.id && (
                <button
                  type="button"
                  className="log-remove"
                  aria-label={'Delete entry ' + entry.title}
                  onClick={() => {
                    playTapSfx();
                    setMessage('');
                    setPending(entry.id);
                  }}
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
            {pending === entry.id && confirmation(entry.id)}
            {(entry.originalDna ||
              entry.mutatedDna ||
              entry.mrna ||
              !!entry.aminoAcids?.length) && (
              <dl className="log-sequence">
                {entry.originalDna && (
                  <>
                    <dt>Original DNA</dt>
                    <dd>{entry.originalDna}</dd>
                  </>
                )}
                {entry.mutatedDna && (
                  <>
                    <dt>Edited DNA</dt>
                    <dd>{entry.mutatedDna}</dd>
                  </>
                )}
                {entry.mrna && (
                  <>
                    <dt>mRNA</dt>
                    <dd>{entry.mrna}</dd>
                  </>
                )}
                {!!entry.aminoAcids?.length && (
                  <>
                    <dt>Protein</dt>
                    <dd>{entry.aminoAcids.join(' – ')}</dd>
                  </>
                )}
              </dl>
            )}
            {entry.traitOrEffect && <p className="log-effect">{entry.traitOrEffect}</p>}
            {entry.notes && <p className="log-notes">{entry.notes}</p>}
          </article>
        ))}
        {entries.length > 0 && (
          <div className="log-clear">
            {pending === 'all' ? (
              confirmation('all')
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMessage('');
                  setPending('all');
                }}
              >
                Clear all entries
              </button>
            )}
          </div>
        )}
      </div>
    </BottomSheet>
  );
};
