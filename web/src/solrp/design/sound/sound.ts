/**
 * The shared NUI sound module of every szn_ page (roadmap H4).
 *
 * - Web Audio: every sound is fetched and decoded once, then played from memory (no lag on fast clicks).
 * - One gain per category (interface, notifications, phone, music) under a master. NUI audio does not
 *   follow GTA's volume slider, so the player sets these on the "Hang" settings page.
 * - The settings live in client KVP, owned by szn_sound. Each page gets them through the small bridge
 *   (`@szn_sound/client/nui_bridge.lua` in its fxmanifest): asked once on load, pushed on every change.
 * - Chromium may hold audio until the first click or key press: the context is resumed then.
 *
 * Use: a page brings only the files it plays, in one place (its src/sounds.ts), so nothing else is built into it:
 *   import ui_click from '@design/sound/sounds/ui_click.wav'; sound.use({ ui_click });
 * then `sound.play('ui_click')`, `const stop = sound.loop('phone_ring')`. Only the names below exist: no file names
 * from outside.
 */
import { realFetch } from '../net/fetch';

export type SoundCategory = 'ui' | 'notify' | 'phone' | 'music';

/** Every sound and its volume slider. The pack is made of real recordings and its loudness is already even
 * (audio_licenses.csv; when to play which: DESIGN.md 11.6). Only music_preview is made by generate.mjs. */
const SOUNDS = {
  ui_click: 'ui',
  ui_select: 'ui',
  ui_hover: 'ui',
  ui_card: 'ui',
  ui_tab_next: 'ui',
  ui_tab_prev: 'ui',
  ui_open: 'ui',
  ui_close: 'ui',
  ui_back: 'ui',
  ui_success: 'ui',
  ui_error: 'ui',
  item_pick: 'ui',
  item_drop: 'ui',
  item_drop_metal: 'ui',
  use_heal: 'ui',
  cart_add: 'ui',
  pay_ok: 'ui',
  points: 'ui',
  reward: 'ui',
  crate_shake: 'ui',
  crate_burst: 'ui',
  moment: 'ui',
  enter: 'ui',
  swell: 'ui',
  notify: 'notify',
  payout: 'notify',
  dispatch: 'notify',
  radio_click: 'notify',
  fuel_warn: 'notify',
  nav: 'notify',
  phone_ring: 'phone',
  phone_message: 'phone',
  music_preview: 'music',
} satisfies Record<string, SoundCategory>;

export type SoundName = keyof typeof SOUNDS;

/** Volumes 0..100 per category; `world` switches the 3D world sounds of szn_sound (not used here). */
export interface SoundSettings {
  ui: number;
  notify: number;
  phone: number;
  music: number;
  world: boolean;
}

/** Quiet by default: browser audio is louder than the game's own sounds. Keep in step with szn_sound config.lua. */
export const DEFAULT_SOUND: SoundSettings = { ui: 35, notify: 40, phone: 60, music: 30, world: true };
export const CATEGORIES: SoundCategory[] = ['ui', 'notify', 'phone', 'music'];

const DEV_KEY = 'szn:sound'; // browser only: stands in for the KVP
const MIN_GAP_MS = 35;       // the same sound twice inside this is played once
const MOST = 4;              // so many at once; one more takes the place of the oldest (a loop is not counted)
const VARIED = new Set<string>(['ui_click', 'item_pick', 'item_drop', 'ui_card']); // often heard: 4% up or down, so it is not a machine

declare const GetParentResourceName: (() => string) | undefined;
const inGame = typeof GetParentResourceName === 'function';

/** Anything from outside (KVP via Lua, localStorage) is checked before use. */
export function cleanSettings(value: unknown): SoundSettings {
  const v = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  const level = (key: SoundCategory) => {
    const n = Math.round(Number(v[key]));
    return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : DEFAULT_SOUND[key];
  };
  return { ui: level('ui'), notify: level('notify'), phone: level('phone'), music: level('music'), world: typeof v.world === 'boolean' ? v.world : DEFAULT_SOUND.world };
}

let settings: SoundSettings = DEFAULT_SOUND;
let context: AudioContext | null = null;
let master: GainNode | null = null;
const gains = new Map<SoundCategory, GainNode>();
const buffers = new Map<SoundName, Promise<AudioBuffer | null>>();
const lastPlayed = new Map<SoundName, number>();
const files = new Map<SoundName, string>();   // what this page brought (sound.use)
const playing: AudioBufferSourceNode[] = [];
const listeners = new Set<(s: SoundSettings) => void>();

/** Slider position to gain: squared, so the slider feels even to the ear. */
const toGain = (level: number) => (level / 100) ** 2;

function applyVolumes() {
  if (!context) return;
  for (const category of CATEGORIES) gains.get(category)?.gain.setTargetAtTime(toGain(settings[category]), context.currentTime, 0.02);
}

function ensureContext(): AudioContext | null {
  if (context) return context;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  context = new Ctor();
  master = context.createGain();
  master.connect(context.destination);
  for (const category of CATEGORIES) {
    const gain = context.createGain();
    gain.connect(master);
    gains.set(category, gain);
  }
  applyVolumes();
  // Preload what the page has.
  for (const name of files.keys()) buffer(name);
  return context;
}

function buffer(name: SoundName): Promise<AudioBuffer | null> {
  let pending = buffers.get(name);
  if (!pending) {
    const ctx = context!;
    // Whatever goes wrong with a sound, the page goes on without it.
    pending = Promise.resolve()
      .then(() => realFetch(files.get(name)!))
      .then((response) => response.arrayBuffer())
      .then((data) => ctx.decodeAudioData(data))
      .catch(() => null);
    buffers.set(name, pending);
  }
  return pending;
}

function unlock() {
  const ctx = ensureContext();
  if (ctx && ctx.state === 'suspended') void ctx.resume();
}

async function start(name: SoundName, loop: boolean): Promise<AudioBufferSourceNode | null> {
  const ctx = ensureContext();
  if (!ctx || !files.has(name)) return null;
  if (ctx.state === 'suspended') void ctx.resume();
  const data = await buffer(name);
  if (!data) return null;
  const node = ctx.createBufferSource();
  node.buffer = data;
  node.loop = loop;
  if (VARIED.has(name)) node.playbackRate.value = 0.96 + Math.random() * 0.08;
  node.connect(gains.get(SOUNDS[name])!);
  if (!loop) {
    while (playing.length >= MOST) playing.shift()!.stop();
    playing.push(node);
    node.onended = () => { const at = playing.indexOf(node); if (at >= 0) playing.splice(at, 1); };
  }
  node.start();
  return node;
}

export const sound = {
  /** The files this page plays: { name: url }. Called once, when the page starts. */
  use(urls: Partial<Record<SoundName, string>>) {
    for (const [name, url] of Object.entries(urls) as [SoundName, string][]) {
      files.set(name, url);
      if (context) buffer(name);
    }
  },

  /** Plays a sound once. Silently does nothing for unknown names or when audio is not available. */
  play(name: SoundName) {
    if (!files.has(name) && !inGame) console.warn(`sound: ${name} is not in this page's sounds.ts`);
    const now = performance.now();
    if (now - (lastPlayed.get(name) ?? -Infinity) < MIN_GAP_MS) return;
    lastPlayed.set(name, now);
    start(name, false).catch(() => undefined);
  },

  /** Plays a sound in a loop (the ring). Returns the function that stops it. */
  loop(name: SoundName): () => void {
    let stopped = false;
    let node: AudioBufferSourceNode | null = null;
    void start(name, true).then((started) => {
      node = started;
      if (stopped) node?.stop();
    });
    return () => {
      stopped = true;
      node?.stop();
    };
  },

  settings: () => settings,

  /** Applies settings at once (the settings page previews while sliding). Does not save them. */
  set(next: SoundSettings) {
    settings = cleanSettings(next);
    applyVolumes();
    if (!inGame) {
      try { localStorage.setItem(DEV_KEY, JSON.stringify(settings)); } catch { /* private mode */ }
    }
    for (const listener of listeners) listener(settings);
  },

  subscribe(listener: (s: SoundSettings) => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

// --- Wiring: runs once when a page imports the module ---------------------------------------

window.addEventListener('pointerdown', unlock, { capture: true });
window.addEventListener('keydown', unlock, { capture: true });

// Settings pushed by the bridge whenever the player changes them.
window.addEventListener('message', (event: MessageEvent) => {
  const message = event.data as { action?: string; data?: unknown } | null;
  if (message && message.action === 'szn:sound') sound.set(cleanSettings(message.data));
});

// The first settings: from the game through the bridge, or in the browser from localStorage.
if (inGame) {
  void realFetch(`https://${GetParentResourceName!()}/szn:sound:get`, { method: 'POST', body: '{}' })
    .then((response) => response.json())
    .then((value) => { if (value) sound.set(cleanSettings(value)); })
    .catch(() => undefined);
} else {
  try {
    const saved = localStorage.getItem(DEV_KEY);
    if (saved) settings = cleanSettings(JSON.parse(saved));
  } catch { /* nothing saved */ }
}
