import type { SessionMeta } from '../lib/curriculum';
import type { Checkpoint, GeneCaseId, LabNotebookEntry } from '../lib/storage';

export interface SessionComponentProps {
  session: SessionMeta;
  checkpoint?: Checkpoint;
  onCheckpoint: (point: Checkpoint) => void;
  nickname: string;
  teacherUnlocked: boolean;
  activeGraphicsMode: '3d' | 'lite2d';
  maxDpr: number;
  narrationOn: boolean;
  onToggleNarration: () => void;
  geneBadges: Record<GeneCaseId, boolean>;
  onToggleGraphicsMode: () => void;
  onForceLite2D: () => void;
  onOpenCodonChart: (initialCodon?: string) => void;
  onAddLabEntry: (entry: Omit<LabNotebookEntry, 'id' | 'timestamp'>) => void;
  onUnlockGeneBadge: (gene: GeneCaseId) => void;
  cheerMessage: string | null;
  onCheer: (msg: string) => void;
  onSessionComplete: (sessionId: number) => void;
  onOpenLabLog: () => void;
  onBackToHub: () => void;
}
