import { registerSW } from 'virtual:pwa-register';
import { useSyncExternalStore } from 'react';

type Status = 'saving' | 'ready' | 'failed' | 'unsupported';
const listeners = new Set<() => void>();
let status: Status = import.meta.env.PROD && 'serviceWorker' in navigator && 'caches' in window
  ? 'saving' : 'unsupported';

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function useOfflineStatus() {
  return useSyncExternalStore(subscribe, () => status);
}

function publish(next: Status) {
  status = next;
  listeners.forEach(notify => notify());
}

let timer: number;
let attempt = 0;
function saving() {
  attempt++;
  publish('saving');
  window.clearTimeout(timer);
  timer = window.setTimeout(() => publish('failed'), 90000);
}

async function verify() {
  const current = attempt;
  try {
    const registration = await navigator.serviceWorker.ready;
    if (current !== attempt || registration.installing) return;
    const inventory = await caches.match('/offline-files.json', { ignoreSearch: true });
    if (!inventory) throw new Error('Missing offline inventory');
    const files: string[] = await inventory.json();
    const cached = await Promise.all(files.map(path => caches.match(path, { ignoreSearch: true })));
    const index = cached[files.findIndex(path => path.endsWith('index.html'))];
    const entry = document.querySelector<HTMLScriptElement>('script[type=module][src]');
    if (!index || !entry || !cached.every(response => response?.ok) ||
        !(await index.text()).includes(new URL(entry.src).pathname)) {
      throw new Error('Incomplete or outdated offline files');
    }
    if (current === attempt) publish('ready');
  } catch {
    if (current === attempt) publish('failed');
  } finally {
    if (current === attempt && status !== 'saving') window.clearTimeout(timer);
  }
}

function watch(worker: ServiceWorker) {
  saving();
  worker.addEventListener('statechange', () => {
    if (worker.state === 'activated') void verify();
    if (worker.state === 'redundant' && status === 'saving') publish('failed');
  });
}

if (status !== 'unsupported') {
  saving();
  registerSW({
    immediate: true,
    onRegisteredSW(_, registration) {
      if (!registration) return publish('failed');
      registration.addEventListener('updatefound', () => {
        if (registration.installing) watch(registration.installing);
      });
      if (registration.installing) watch(registration.installing);
      else if (registration.active) void verify();
      else if (registration.waiting) watch(registration.waiting);
    },
    onRegisterError() { publish('failed'); },
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => void verify());
  window.addEventListener('online', () => {
    if (status === 'ready') void verify();
  });
}

export async function retryOffline() {
  if (!navigator.onLine) return;
  saving();
  try {
    const registration = await navigator.serviceWorker.getRegistration();
    // Reinstall Workbox to refill missing entries without touching learner storage.
    if (registration && !registration.installing) await registration.unregister();
    location.reload();
  } catch {
    publish('failed');
  }
}
