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
  highestCompleted: number; // 0..8
  geneBadges: Record<GeneCaseId, boolean>;
  labNotebook: LabNotebookEntry[];
  graphicsPref: GraphicsPreference;
  narrationOn: boolean;
  sfxOn: boolean;
  teacherUnlockedAll: boolean;
}

const NICK_KEY = 'wobbleBase:nick';
const PREF_KEY = 'wobbleBase:prefs';

function dataKey(nick: string): string {
  return `wobbleBase:profile:${nick.trim().toLowerCase()}`;
}

export function getDefaultGeneBadges(): Record<GeneCaseId, boolean> {
  return { HBB: false, CFTR: false, TP53: false, MC1R: false };
}

export function loadInitialState(): WobbleStoreState {
  let nickname = '';
  let prefs = {
    graphicsPref: 'auto' as GraphicsPreference,
    narrationOn: true,
    sfxOn: true,
    teacherUnlockedAll: false,
  };

  try {
    nickname = localStorage.getItem(NICK_KEY) || '';
    const rawPrefs = localStorage.getItem(PREF_KEY);
    if (rawPrefs) {
      const parsed = JSON.parse(rawPrefs);
      prefs = { ...prefs, ...parsed };
    }
  } catch {
    // Ignore storage read errors in restricted WebViews
  }

  return loadProfileData(nickname, prefs);
}

export function loadProfileData(
  nickname: string,
  prefs: Pick<WobbleStoreState, 'graphicsPref' | 'narrationOn' | 'sfxOn' | 'teacherUnlockedAll'>,
): WobbleStoreState {
  let highestCompleted = 0;
  let geneBadges = getDefaultGeneBadges();
  let labNotebook: LabNotebookEntry[] = [];

  if (nickname) {
    try {
      const raw = localStorage.getItem(dataKey(nickname));
      if (raw) {
        const parsed = JSON.parse(raw);
        highestCompleted = Number(parsed.highestCompleted) || 0;
        geneBadges = { ...getDefaultGeneBadges(), ...(parsed.geneBadges || {}) };
        labNotebook = Array.isArray(parsed.labNotebook) ? parsed.labNotebook : [];
      }
    } catch {
      // Ignore corrupt local data
    }
  }

  return {
    nickname,
    highestCompleted,
    geneBadges,
    labNotebook,
    ...prefs,
  };
}

export function persistState(state: WobbleStoreState): void {
  try {
    if (state.nickname) {
      localStorage.setItem(NICK_KEY, state.nickname);
      localStorage.setItem(
        dataKey(state.nickname),
        JSON.stringify({
          highestCompleted: state.highestCompleted,
          geneBadges: state.geneBadges,
          labNotebook: state.labNotebook.slice(0, 60),
        }),
      );
    }
    localStorage.setItem(
      PREF_KEY,
      JSON.stringify({
        graphicsPref: state.graphicsPref,
        narrationOn: state.narrationOn,
        sfxOn: state.sfxOn,
        teacherUnlockedAll: state.teacherUnlockedAll,
      }),
    );
  } catch {
    // Ignore quota errors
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
        <td><strong>S${entry.sessionId}</strong><br/><small>${escapeHtml(entry.sessionTitle)}</small></td>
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
<title>WOBBLE BASE Lab Summary — ${escapeHtml(state.nickname || 'Student')}</title>
<style>
  body{font-family:system-ui,-apple-system,sans-serif;color:#241c47;max-width:860px;margin:24px auto;padding:0 16px;line-height:1.5}
  h1{margin:0 0 4px}
  .meta{color:#58507a;margin-bottom:20px;font-size:14px}
  table{width:100%;border-collapse:collapse;margin-top:14px;font-size:13px}
  th,td{border:1.5px solid #241c47;padding:8px 10px;text-align:left;vertical-align:top}
  th{background:#eef6ff}
  .mono{font-family:ui-monospace,Menlo,monospace;font-size:12px}
  .note{margin-top:4px;color:#58507a}
</style>
</head>
<body>
  <h1>WOBBLE BASE — Grade 9 DNA & Mutation Lab Summary</h1>
  <div class="meta">Learner / Group: <strong>${escapeHtml(state.nickname || 'Student')}</strong> · Date: ${dateStr} · Sessions Completed: ${state.highestCompleted}/8 · Session 8 Gene Badges: ${badgeCount}/4</div>
  ${
    state.labNotebook.length === 0
      ? '<p>No lab observations recorded yet.</p>'
      : `<table><thead><tr><th>Session</th><th>Observation / Activity</th><th>DNA / mRNA</th><th>Protein / Trait / Result</th></tr></thead><tbody>${rows}</tbody></table>`
  }
</body>
</html>`;
}
