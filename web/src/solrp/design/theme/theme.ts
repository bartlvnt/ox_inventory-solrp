/**
 * The player's interface settings (DESIGN.md 8.): the style "lebego" (default) or "solrp", and the
 * comfort options (size, dark sheet behind text, less motion, HUD options).
 * One shared module for every SolRP page; no framework, so React pages and plain pages can use it.
 *
 * - In the game: asks its resource once (NUI callback "szn:ui:get", answered by
 *   @szn_sound/client/style_bridge.lua) and follows every change (message action "szn:ui").
 * - In the browser: ?theme=lebego | solrp (and ?scale=1.2, ?backdrop=1, ?minimap=vehicle ...),
 *   remembered in localStorage (stands in for the KVP).
 *
 * Attributes: the style goes on <html> (bindRoot) or on the element a page chooses (attrs):
 *   data-brand="solrp" data-theme="lebego"   (the tokens only apply with both, brands/solrp-lebego.css)
 * The comfort options always go on <html>: --ui-scale, data-backdrop, data-reduce-motion.
 * Branded surfaces (the Lumio phone, Ironleaf...) never take the style.
 */
import { realFetch } from '../net/fetch';

export type UiTheme = 'solrp' | 'lebego';
export type MinimapMode = 'always' | 'vehicle' | 'off';
export type AutoActions = 'all' | 'weapon' | 'off';

export interface UiPrefs {
  style: UiTheme;
  backdrop: boolean;
  scale: number;
  reduceMotion: boolean;
  hideSpeedo: boolean;
  hideFullBars: boolean;
  minimap: MinimapMode;
  /** Names over the heads, number plates over the vehicles (szn_tags), the automatic lines in the chat (szn_chat). */
  nametags: boolean;
  plates: boolean;
  /** A word when something happens for the first time, and the look round a page (szn_start). */
  tips: boolean;
  autoActions: AutoActions;
}

export const DEFAULT_PREFS: UiPrefs = {
  style: 'lebego', backdrop: false, scale: 1, reduceMotion: false, hideSpeedo: false, hideFullBars: false, minimap: 'always',
  nametags: true, plates: true, tips: true, autoActions: 'all',
};

const DEV_KEY = 'szn:ui';
const inGame = typeof (window as { GetParentResourceName?: unknown }).GetParentResourceName === 'function';

export function cleanTheme(value: unknown): UiTheme {
  return value === 'solrp' ? 'solrp' : 'lebego';
}

/** The same checks as szn_sound/shared/style.lua: every field on its own, defaults for the rest. */
export function cleanPrefs(value: unknown): UiPrefs {
  const v = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  const bool = (key: keyof UiPrefs) => (typeof v[key] === 'boolean' ? (v[key] as boolean) : (DEFAULT_PREFS[key] as boolean));
  const n = typeof v.scale === 'number' ? v.scale : Number.NaN;
  const scale = Number.isFinite(n) ? Math.round(Math.min(1.3, Math.max(0.8, n)) * 20) / 20 : 1;
  const minimap = v.minimap === 'vehicle' || v.minimap === 'off' ? v.minimap : 'always';
  return {
    style: cleanTheme(v.style), backdrop: bool('backdrop'), scale, reduceMotion: bool('reduceMotion'),
    hideSpeedo: bool('hideSpeedo'), hideFullBars: bool('hideFullBars'), minimap,
    nametags: bool('nametags'), plates: bool('plates'), tips: bool('tips'), autoActions: v.autoActions === 'weapon' || v.autoActions === 'off' ? v.autoActions : 'all',
  };
}

function initial(): UiPrefs {
  if (inGame) return DEFAULT_PREFS;
  let stored: Partial<UiPrefs> = {};
  try { stored = JSON.parse(localStorage.getItem(DEV_KEY) ?? '{}') as Partial<UiPrefs>; } catch { /* private mode */ }
  const url = new URLSearchParams(window.location.search);
  const flag = (name: string) => (url.has(name) ? url.get(name) === '1' : undefined);
  const pick = <T,>(name: string, value: T | undefined) => (value === undefined ? {} : { [name]: value });
  const next = cleanPrefs({
    ...stored,
    ...pick('style', url.get('theme') ?? undefined),
    ...pick('scale', url.has('scale') ? Number(url.get('scale')) : undefined),
    ...pick('minimap', url.get('minimap') ?? undefined),
    ...pick('backdrop', flag('backdrop')),
    ...pick('reduceMotion', flag('calm')),
    ...pick('hideSpeedo', flag('nospeedo')),
    ...pick('hideFullBars', flag('hidefull')),
  });
  try { localStorage.setItem(DEV_KEY, JSON.stringify(next)); } catch { /* private mode */ }
  return next;
}

let current: UiPrefs = initial();
const listeners = new Set<(prefs: UiPrefs) => void>();

function set(next: UiPrefs) {
  if (JSON.stringify(next) === JSON.stringify(current)) return;
  current = next;
  listeners.forEach((fn) => fn(next));
}

export const ui = {
  get: (): UiPrefs => current,
  /** Calls fn on every change; returns the unsubscribe function (fits React's useSyncExternalStore). */
  subscribe(fn: (prefs: UiPrefs) => void): () => void {
    listeners.add(fn);
    return () => { listeners.delete(fn); };
  },
  /** Browser only (dev tools, the settings page's mock): switch and remember. */
  set(next: UiPrefs) {
    if (inGame) return;
    const clean = cleanPrefs(next);
    try { localStorage.setItem(DEV_KEY, JSON.stringify(clean)); } catch { /* private mode */ }
    set(clean);
  },
  /** In the game, the settings page's answer (szn_sound saved it): show it right away. */
  accept(value: unknown) { set(cleanPrefs(value)); },
};

/** The attributes for an element that follows the style; an empty object for the SolRP style. */
export function attrs(theme: UiTheme = current.style): Record<string, string> {
  return theme === 'lebego' ? { 'data-brand': 'solrp', 'data-theme': 'lebego' } : {};
}

/**
 * Keeps <html> in step with the settings. withStyle: also the style attributes (pages that are
 * SolRP everywhere: HUD, forks). Pages with branded screens (szn_menus) pass false and use attrs().
 */
export function bindRoot(withStyle = true, root: HTMLElement = document.documentElement) {
  const apply = (p: UiPrefs) => {
    if (withStyle && p.style === 'lebego') { root.dataset.brand = 'solrp'; root.dataset.theme = 'lebego'; }
    else if (withStyle) { delete root.dataset.theme; delete root.dataset.brand; }
    root.style.setProperty('--ui-scale', String(p.scale));
    root.toggleAttribute('data-backdrop', p.backdrop);
    root.toggleAttribute('data-reduce-motion', p.reduceMotion);
  };
  apply(current);
  ui.subscribe(apply);
}

window.addEventListener('message', (event: MessageEvent) => {
  const message = event.data as { action?: string; data?: unknown } | null;
  if (message && message.action === 'szn:ui') set(cleanPrefs(message.data));
});

if (inGame) {
  const resource = (window as unknown as { GetParentResourceName: () => string }).GetParentResourceName();
  void realFetch(`https://${resource}/szn:ui:get`, { method: 'POST', body: '{}' })
    .then((response) => response.json())
    .then((data: unknown) => set(cleanPrefs(data)))
    .catch(() => { /* the bridge is missing: stay on the defaults */ });
}
