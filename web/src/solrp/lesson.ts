// SolRP: what the first day of a new character says on the open bag (rp-szerver szn_start; client.lua sends it when the bag opens and when it changes). Only
// text and marks: using the thing is the same button and the same key as always.
import { useSyncExternalStore } from 'react';

export interface Lesson {
  at: number;
  /** The key that opens the bag, and the one that skips the tutorial, by the names of szn_staff; missing: there is none on it. */
  main?: string;
  skip?: string;
  /** Asked to skip it once: the second press does it. */
  sure?: boolean;
}

let current: Lesson | null = null;
const listeners = new Set<() => void>();
window.addEventListener('message', (event: MessageEvent) => {
  const { action, data } = (event.data ?? {}) as { action?: string; data?: Partial<Lesson> | false };
  if (action !== 'szn:lesson') return;
  const word = (value: unknown) => (typeof value === 'string' && value ? value : undefined);
  current = data && Number.isFinite(data.at) ? { at: data.at!, main: word(data.main), skip: word(data.skip), sure: data.sure === true } : null;
  listeners.forEach((fn) => fn());
});
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
export const useLesson = () => useSyncExternalStore(subscribe, () => current);

const CAPS: Record<string, string> = { DELETE: 'Del', 'CAPS LOCK': 'Caps', 'BAL ALT': 'Alt', 'JOBB ALT': 'Alt Gr', 'BAL SHIFT': 'Shift', 'BAL CTRL': 'Ctrl', 'JOBB SHIFT': 'Jobb Shift', 'JOBB CTRL': 'Jobb Ctrl', BACKSPACE: '←' };
/** What is written on the cap: "TAB" is Tab, a letter and F2 stay. */
export const capOf = (key: string) => CAPS[key] ?? (/^F\d+$/.test(key) || key.length < 3 ? key : key.charAt(0) + key.slice(1).toLocaleLowerCase('hu'));
