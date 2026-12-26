// SolRP "Lebegő": what stands behind the open inventory. In the game its camera shows one's own character, the car whose boot is open or the person who
// is searched (rp-szerver szn_menus/client/pockets.lua through solrp/stage.lua), and the page leaves room for it; when there is none, the blurred
// game is behind it. In the browser a picture stands in for the camera (solrp/demo.ts).
import { useSyncExternalStore } from 'react';

export interface Scene {
  on: '' | 'me' | 'car' | 'them';
  /** What the car is called, with or without a camera on it. */
  car?: string;
  /** Browser only. */
  picture?: string;
}

let current: Scene = { on: '' };
const listeners = new Set<() => void>();
export function setScene(next: Scene) {
  current = next;
  listeners.forEach((fn) => fn());
}
window.addEventListener('message', (event: MessageEvent) => {
  const { action, data } = (event.data ?? {}) as { action?: string; data?: Partial<Scene> };
  if (action !== 'szn:stage' || !data) return;
  setScene({ on: data.on === 'me' || data.on === 'car' || data.on === 'them' ? data.on : '', car: typeof data.car === 'string' ? data.car : undefined, picture: data.picture });
});
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
export const useScene = () => useSyncExternalStore(subscribe, () => current);
