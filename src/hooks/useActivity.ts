import { createContext, useContext, useLayoutEffect, useRef, useState } from 'react';

export const ActivityContext = createContext<{
  work?: Record<string, unknown>;
  saveField: (key: string, value: unknown) => void;
}>({ saveField: () => {} });

type Guard<T> = (v: unknown) => v is T;
export const integer =
  (max: number, min = 0) =>
  (v: unknown): v is number =>
    typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
export const optional =
  <T>(valid: Guard<T>) =>
  (v: unknown): v is T | null =>
    v === null || valid(v);
export const list =
  <T>(valid: Guard<T>, size?: number) =>
  (v: unknown): v is T[] =>
    Array.isArray(v) && (size === undefined || v.length === size) && v.every(valid);
export const stringValue = (v: unknown): v is string => typeof v === 'string';
export const flag = (v: unknown): v is boolean => typeof v === 'boolean';
export const matches = (v: unknown): v is Record<number, boolean> =>
  !!v &&
  typeof v === 'object' &&
  !Array.isArray(v) &&
  Object.entries(v).every(([k, b]) => /^[1-5]$/.test(k) && b === true);
export const textMap = (v: unknown): v is Record<string, string> =>
  !!v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).every(stringValue);

// Restore once per mount. Writing only changes avoids recreating a cleared checkpoint.
export function useActivity<T>(key: string, initial: T, valid: Guard<T>, keepInitial = false) {
  const { work, saveField } = useContext(ActivityContext);
  const [value, setValue] = useState<T>(() => {
    const saved = work?.[key];
    return valid(saved) ? saved : initial;
  });
  const previous = useRef(keepInitial ? work?.[key] : value);
  useLayoutEffect(() => {
    if (Object.is(previous.current, value)) return;
    previous.current = value;
    saveField(key, value);
  }, [key, saveField, value]);
  return [value, setValue] as const;
}
