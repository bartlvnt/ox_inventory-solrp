// SolRP: who stands in the left column of the "Lebegő" inventory. In the game nobody yet: the column is not there and the cards
// have its place. What the game's own character would need: rp-szerver docs/leltar-karakter.md. In the browser a drawn
// man stands in for him.
import { useSyncExternalStore } from 'react';

export type Character = { kind: 'none' } | { kind: 'picture'; url: string };
let current: Character = { kind: 'none' };
const listeners = new Set<() => void>();
export function setCharacter(next: Character) {
  current = next;
  listeners.forEach((fn) => fn());
}
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
export const useCharacter = () => useSyncExternalStore(subscribe, () => current);
