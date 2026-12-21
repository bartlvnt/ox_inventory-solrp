// SolRP "Lebegő" inventory: the item the player points at or clicked (the glow, and the row at
// the bottom with its actions). A tiny store outside Redux: only the look depends on it.
import { useSyncExternalStore } from 'react';

export interface Selection {
  inventory: string; // the inventory type ('player', 'trunk' ...)
  slot: number;
}

let current: Selection | null = null;
const listeners = new Set<() => void>();

export const selection = {
  get: () => current,
  set(next: Selection | null) {
    if (next?.inventory === current?.inventory && next?.slot === current?.slot) return;
    current = next;
    listeners.forEach((fn) => fn());
  },
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
};

export const useSelection = () => useSyncExternalStore(selection.subscribe, selection.get);

/** True when this slot is the selected one (a slot only re-renders when the answer changes). */
export const useIsSelected = (inventory: string, slot: number) =>
  useSyncExternalStore(selection.subscribe, () => current?.inventory === inventory && current?.slot === slot);
