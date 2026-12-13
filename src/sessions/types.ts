import type { SessionMeta } from '../lib/curriculum';
import type { GeneCaseId, LabNotebookEntry } from '../lib/storage';

export interface SessionComponentProps {
  session: SessionMeta;
  nickname: string;
  teacherUnlocked: boolean;
  activeGraphicsMode: '3d' | 'lite2d';
  maxDpr: number;
  narrationOn: boolean;
  geneBadges: Record<GeneCaseId, boolean>;
  onToggleGraphicsMode: () => void;
  onForceLite2D: () => void;
  onOpenCodonChart: (initialCodon?: string) => void;
  onAddLabEntry: (entry: Omit<LabNotebookEntry, 'id' | 'timestamp'>) => void;
  onUnlockGeneBadge: (gene: GeneCaseId) => void;
  onCheer: (msg: string) => void;
  onSessionComplete: (sessionId: number) => void;
  onBackToHub: () => void;
}
