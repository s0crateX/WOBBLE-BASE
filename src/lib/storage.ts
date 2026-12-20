import { SESSIONS } from './curriculum';

export interface Checkpoint {
  work?: Record<string, unknown>;
  step: 0 | 1 | 2;
  unlocked: number;
  question: number;
  missed: number[];
  open: boolean;
}

export const firstActivity: Checkpoint = {
  step: 0, unlocked: 0, question: 0, missed: [], open: true,
};

export type GraphicsPreference = 'auto' | '3d' | 'lite2d';

export type GeneCaseId = 'HBB' | 'CFTR' | 'TP53' | 'MC1R';

export interface LabNotebookEntry {
  id: string;
  sessionId: number;
  sessionTitle: string;
  title: string;
  timestamp: number;
  originalDna?: string;
  mutatedDna?: string;
  mrna?: string;
  aminoAcids?: string[];
  traitOrEffect?: string;
  notes?: string;
}

export interface WobbleStoreState {
  nickname: string;
  checkpoint?: Checkpoint;
  highestCompleted: number; // Contiguous progress from session 1
  extraCompleted?: number[]; // Sessions finished ahead in the unlocked demo
  geneBadges: Record<GeneCaseId, boolean>;
  labNotebook: LabNotebookEntry[];
  graphicsPref: GraphicsPreference;
  narrationOn: boolean;
  sfxOn: boolean;
  teacherUnlockedAll: boolean;
}

const NICK_KEY = 'wobbleBase:nick';
const PREF_KEY = 'wobbleBase:prefs';
const DEMO_KEY = 'wobbleBase:teacherDemo';

function dataKey(nick: string): string {
  return `wobbleBase:profile:${nick.trim().toLowerCase()}`;
}

export function getDefaultGeneBadges(): Record<GeneCaseId, boolean> {
  return { HBB: false, CFTR: false, TP53: false, MC1R: false };
}

export function loadInitialState(teacherDemo = false, fallbackName = ''): WobbleStoreState {
  let nickname = '';
  let prefs = {
    graphicsPref: 'auto' as GraphicsPreference,
    narrationOn: true,
    sfxOn: true,
    teacherUnlockedAll: false,
  };

  try {
    if (!teacherDemo) nickname = localStorage.getItem(NICK_KEY) || '';
    const rawPrefs = localStorage.getItem(teacherDemo ? DEMO_KEY + ':prefs' : PREF_KEY);
    if (rawPrefs) {
      const parsed = JSON.parse(rawPrefs);
      // Older versions saved the classroom unlock in device preferences.
      if (['auto', '3d', 'lite2d'].includes(parsed.graphicsPref)) prefs.graphicsPref = parsed.graphicsPref;
      if (typeof parsed.narrationOn === 'boolean') prefs.narrationOn = parsed.narrationOn;
      if (typeof parsed.sfxOn === 'boolean') prefs.sfxOn = parsed.sfxOn;
    }
  } catch {
    // Ignore storage read errors in restricted WebViews
  }

  if (teacherDemo) {
    return loadProfileData('Teacher demo', { ...prefs, teacherUnlockedAll: true }, DEMO_KEY);
  }
  return loadProfileData(nickname || fallbackName, prefs);
}

export function loadProfileData(
  nickname: string,
  prefs: Pick<WobbleStoreState, 'graphicsPref' | 'narrationOn' | 'sfxOn' | 'teacherUnlockedAll'>,
  profileKey = dataKey(nickname),
): WobbleStoreState {
  const initial = {
    nickname, highestCompleted: 0, geneBadges: getDefaultGeneBadges(), labNotebook: [], ...prefs,
  };
  if (!nickname) return initial;
  try {
    const raw = localStorage.getItem(profileKey);
    const result = raw === null ? initial : { ...initial, ...parseProgress(JSON.parse(raw)) };
    snapshots.set(profileKey, raw);
    return result;
  } catch {
    // Do not write an empty profile over unreadable data.
    snapshots.delete(profileKey);
    return initial;
  }
}

// A stale tab must never write its older progress over a newer save.
const snapshots = new Map<string, string | null>();

function validEntry(entry: LabNotebookEntry) {
  return entry && typeof entry.id === 'string' && typeof entry.title === 'string' &&
    typeof entry.sessionTitle === 'string' && Number.isFinite(entry.timestamp) &&
    Number.isInteger(entry.sessionId) && entry.sessionId >= 1 && entry.sessionId <= 8 &&
    [entry.notes, entry.traitOrEffect, entry.originalDna, entry.mutatedDna, entry.mrna]
      .every(value => value == null || typeof value === 'string') &&
    (entry.aminoAcids == null || (Array.isArray(entry.aminoAcids) &&
      entry.aminoAcids.every(value => typeof value === 'string')));
}

export function completeSession(state: WobbleStoreState, id: number): WobbleStoreState {
  if (id <= state.highestCompleted || state.extraCompleted?.includes(id)) return state;
  const pending = new Set(state.extraCompleted);
  pending.add(id);
  let highestCompleted = state.highestCompleted;
  while (pending.delete(highestCompleted + 1)) highestCompleted++;
  return {
    ...state,
    highestCompleted,
    extraCompleted: pending.size ? [...pending] : undefined,
    checkpoint: highestCompleted > state.highestCompleted ? undefined : state.checkpoint,
  };
}

export function completedCount(state: WobbleStoreState) {
  return state.highestCompleted + (state.extraCompleted?.length ?? 0);
}

function parseProgress(data: Partial<WobbleStoreState>) {
  const { highestCompleted = 0, labNotebook = [], checkpoint } = data;
  const geneBadges = getDefaultGeneBadges();
  for (const key of Object.keys(geneBadges) as GeneCaseId[]) {
    geneBadges[key] = data.geneBadges?.[key] === true;
  }
  if (!Number.isInteger(highestCompleted) || highestCompleted < 0 || highestCompleted > 8 ||
      !Array.isArray(labNotebook) || !labNotebook.every(validEntry)) {
    throw new Error('Invalid learner data');
  }
  let normalizedCheckpoint: Checkpoint | undefined;
  if (checkpoint !== undefined) {
    const { step, unlocked, question, missed, open } = checkpoint;
    const total = SESSIONS[highestCompleted]?.quiz.length ?? 0;
    if (!Number.isInteger(step) || step < 0 || step > 4 ||
        !Number.isInteger(unlocked) || unlocked < step || unlocked > 4 ||
        !Number.isInteger(question) || question < 0 || question >= total ||
        !Array.isArray(missed) || !missed.every(i => Number.isInteger(i) && i >= 0 && i < total) ||
        typeof open !== 'boolean') throw new Error('Invalid checkpoint');
    // Clamp legacy 5-step checkpoints (0..4) to the 3-step flow (0..2).
    normalizedCheckpoint = {
      step: Math.min(step, 2) as 0 | 1 | 2,
      unlocked: Math.min(unlocked, 2),
      question,
      missed,
      open,
      ...(checkpoint.work && typeof checkpoint.work === 'object' && !Array.isArray(checkpoint.work)
        ? { work: checkpoint.work } : {}),
    };
  }
  const extraCompleted = Array.isArray(data.extraCompleted)
    ? [...new Set(data.extraCompleted.filter(id => Number.isInteger(id) && id > highestCompleted + 1 && id <= SESSIONS.length))]
    : [];
  return { highestCompleted, labNotebook, geneBadges, checkpoint: normalizedCheckpoint,
    ...(extraCompleted.length ? {extraCompleted} : {}) };

}

export function persistState(state: WobbleStoreState, teacherDemo = false): boolean {
  try {
    if (state.nickname) {
      const key = teacherDemo ? DEMO_KEY : dataKey(state.nickname);
      if (snapshots.get(key) !== localStorage.getItem(key)) return false;
      const raw = JSON.stringify({
        highestCompleted: state.highestCompleted, geneBadges: state.geneBadges,
        extraCompleted: teacherDemo ? state.extraCompleted : undefined,
        labNotebook: state.labNotebook, checkpoint: state.checkpoint,
      });
      localStorage.setItem(key, raw);
      snapshots.set(key, raw);
      if (!teacherDemo) localStorage.setItem(NICK_KEY, state.nickname);
    } else if (!teacherDemo) {
      localStorage.removeItem(NICK_KEY);
    }
    localStorage.setItem(teacherDemo ? DEMO_KEY + ':prefs' : PREF_KEY, JSON.stringify({
      graphicsPref: state.graphicsPref, narrationOn: state.narrationOn, sfxOn: state.sfxOn,
    }));
    return true;
  } catch {
    return false;
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildLabReportHtml(state: WobbleStoreState): string {
  const dateStr = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const badgeCount = Object.values(state.geneBadges).filter(Boolean).length;

  const rows = state.labNotebook
    .map(
      (entry) => `
      <tr>
        <td><strong>S${entry.sessionId}</strong><br/><small>${escapeHtml(entry.sessionTitle)}</small><br/><small>${escapeHtml(new Date(entry.timestamp).toLocaleString("en-US"))}</small></td>
        <td><strong>${escapeHtml(entry.title)}</strong>${entry.notes ? `<div class="note">${escapeHtml(entry.notes)}</div>` : ''}</td>
        <td class="mono">${entry.originalDna ? `Orig: ${escapeHtml(entry.originalDna)}` : ''}${entry.mutatedDna ? `<br/>Mut: ${escapeHtml(entry.mutatedDna)}` : ''}${entry.mrna ? `<br/>mRNA: ${escapeHtml(entry.mrna)}` : ''}</td>
        <td>${entry.aminoAcids?.length ? `<span class="mono">${escapeHtml(entry.aminoAcids.join(' - '))}</span><br/>` : ''}${entry.traitOrEffect ? escapeHtml(entry.traitOrEffect) : '—'}</td>
      </tr>`,
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>WOBBLE BASE Lab Summary — ${escapeHtml(state.nickname || 'Student')}</title>
<style>
  body{font-family:system-ui,-apple-system,sans-serif;color:#241c47;max-width:860px;margin:24px auto;padding:0 16px;line-height:1.5}
  h1{margin:0 0 4px}
  .meta{color:#58507a;margin-bottom:20px;font-size:14px}
  table{width:100%;border-collapse:collapse;margin-top:14px;font-size:13px}
  th,td{border:1.5px solid #241c47;padding:8px 10px;text-align:left;vertical-align:top}
  th{background:#eef6ff}
  .mono{font-family:ui-monospace,Menlo,monospace;font-size:12px}
  .note{margin-top:4px;color:#58507a;white-space:pre-wrap}
  td{overflow-wrap:anywhere}
  @media screen and (max-width:620px){
    body{margin:16px auto;padding:0 12px}
    h1{font-size:19px}
    table,tbody,tr,td{display:block}
    thead,td:empty{display:none}
    tr{border:1px solid #dad4ef;border-radius:12px;margin-bottom:12px;padding:10px}
    td{border:0;padding:3px}
    td:first-child{color:#5539b4}
  }
</style>
</head>
<body>
  <h1>WOBBLE BASE — Grade 9 DNA & Mutation Lab Summary</h1>
  <div class="meta">Learner / Group: <strong>${escapeHtml(state.nickname || 'Student')}</strong> · Date: ${dateStr} · Sessions Completed: ${completedCount(state)}/8 · Session 8 Gene Badges: ${badgeCount}/4</div>
  ${
    state.labNotebook.length === 0
      ? '<p>No lab observations recorded yet.</p>'
      : `<table><thead><tr><th>Session</th><th>Observation / Activity</th><th>DNA / mRNA</th><th>Protein / Trait / Result</th></tr></thead><tbody>${rows}</tbody></table>`
  }
</body>
</html>`;
}
