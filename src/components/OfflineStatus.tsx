import { CircleCheck, LoaderCircle, WifiOff } from 'lucide-react';
import { retryOffline, useOfflineStatus } from '../hooks/offlineStatus';

export function OfflineStatus() {
  const status = useOfflineStatus();
  const Icon = status === 'ready' ? CircleCheck : status === 'saving' ? LoaderCircle : WifiOff;
  return (
    <div className="offline-status" data-state={status} role="status" aria-atomic="true">
      <Icon size={14} aria-hidden="true" />
      {status === 'saving' && 'Saving 8 sessions offline…'}
      {status === 'ready' && 'Ready offline · All 8 sessions'}
      {status === 'unsupported' && 'Online access required'}
      {status === 'failed' && (navigator.onLine
        ? <>Offline setup incomplete <button onClick={retryOffline}>Retry</button></>
        : 'Reconnect to finish saving lessons')}
    </div>
  );
}
