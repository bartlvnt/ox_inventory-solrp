// SolRP "Lebegő" inventory: the chosen item (clicked or picked up: white frame, its actions in the bottom
// bar) and the one under the mouse (the bar and the keys follow it while the mouse is there; leaving it
// brings the chosen one back, so the way to the buttons does not change anything). Two tiny stores
// outside Redux: only the look and the keys depend on them.
import { useSyncExternalStore } from 'react';

export interface Selection {
  inventory: string; // the inventory type ('player', 'trunk' ...)
  slot: number;
}

function createStore() {
  let current: Selection | null = null;
  const listeners = new Set<() => void>();
  return {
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
}

export const selection = createStore();
export const pointing = createStore();

export const useSelection = () => useSyncExternalStore(selection.subscribe, selection.get);
export const usePointing = () => useSyncExternalStore(pointing.subscribe, pointing.get);

/** True when this slot is the chosen one (a slot only re-renders when the answer changes). */
export const useIsSelected = (inventory: string, slot: number) =>
  useSyncExternalStore(selection.subscribe, () => selection.get()?.inventory === inventory && selection.get()?.slot === slot);
