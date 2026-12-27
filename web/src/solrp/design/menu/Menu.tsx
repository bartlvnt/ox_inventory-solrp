// Játékmenü: the shared pieces of the large screens (DESIGN.md 11., menu.css). Only drawing and motion: what a screen does
// stays in the screen. Used through '@design' in the szn_ pages, and as a copy in the ox_inventory fork (sync-design.mjs).
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import './menu.css';

export type Kind = 'health' | 'food' | 'tool' | 'paper' | 'money' | 'other' | 'plain';
export type Org = 'police' | 'ems' | 'bank' | 'mechanic' | 'jobs' | 'dealer' | 'shop';

/** "Kevesebb mozgás". */
export const calm = () => document.documentElement.hasAttribute('data-reduce-motion');
/** A time token in ms, so the script and the style sheet cannot differ. */
const time = (name: string) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;

// --- The window ---------------------------------------------------------------------------------------------------

/**
 * Keeps a screen on the page until it has left. 'new' is its first moment, then 'open'; 'closing' while it goes.
 * Opened again on the way out it simply turns back from where it is: there is no state to get stuck in.
 */
export function usePresence(open: boolean, onGone?: () => void) {
  const [state, setState] = useState<'gone' | 'new' | 'open' | 'closing'>(open ? 'new' : 'gone');
  const root = useRef<HTMLDivElement>(null);
  const gone = useRef(onGone);
  gone.current = onGone;
  if (open && state === 'gone') setState('new');
  if (open && state === 'closing') setState('open');
  if (!open && (state === 'open' || state === 'new')) setState('closing');
  useLayoutEffect(() => {
    if (state === 'new') {
      root.current?.getBoundingClientRect(); // the first look is on the page, now it can move from there
      setState((now) => (now === 'new' ? 'open' : now));
    }
    if (state !== 'closing') return;
    const timer = window.setTimeout(() => {
      setState((now) => (now === 'closing' ? 'gone' : now));
      gone.current?.();
    }, time('--jm-out') + 20);
    return () => window.clearTimeout(timer);
  }, [state]);
  return { root, state, shown: state !== 'gone' };
}

/** A full screen: the veil over the blurred game and the window on it. `size`: the px of the sample it was drawn for. */
export function Screen({ open, onGone, org, size, className, children }: {
  open: boolean; onGone?: () => void; org?: Org; size?: [number, number]; className?: string; children: ReactNode;
}) {
  const { root, state, shown } = usePresence(open, onGone);
  if (!shown) return null;
  const style = size ? ({ '--jm-w': size[0], '--jm-h': size[1] } as CSSProperties) : undefined;
  return (
    <div ref={root} className={`jm${className ? ` ${className}` : ''}`} data-state={state} data-org={org} style={style}>
      <div className="jm-veil" />
      {children}
    </div>
  );
}

export const Window = ({ className, children }: { className?: string; children: ReactNode }) => <div className={`jm-window${className ? ` ${className}` : ''}`}>{children}</div>;

// --- Motion ----------------------------------------------------------------------------------------------------------

/** Numbers the `.jm-rise` cards of a box from the top left to the bottom right (--i), once, when it first shows. */
export function useOrder(box: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const cards = [...(box.current?.querySelectorAll<HTMLElement>('.jm-rise') ?? [])].map((el) => ({ el, at: el.offsetTop * 2 + el.offsetLeft }));
    cards.sort((a, b) => a.at - b.at).forEach(({ el }, i) => el.style.setProperty('--i', String(i)));
  }, [box]);
}

/** The white frame of the chosen card. Put `<div ref={frame} className="jm-frame" />` into the (positioned) box, and
 * data-chosen on the card. It slides when the next one is of the same size, otherwise it is simply there. */
export function useFrame(box: RefObject<HTMLElement | null>, key: unknown) {
  const frame = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const place = () => {
      const el = frame.current, card = box.current?.querySelector<HTMLElement>('[data-chosen]');
      if (!el) return;
      const was = el.classList.contains('on');
      el.classList.toggle('on', !!card);
      if (!card || !box.current) return;
      let left = 0, top = 0;
      for (let at: HTMLElement | null = card; at && at !== el.offsetParent; at = at.offsetParent as HTMLElement | null) { left += at.offsetLeft; top += at.offsetTop; }
      const [width, height] = [`${card.offsetWidth}px`, `${card.offsetHeight}px`];
      el.classList.toggle('slides', was && el.style.width === width && el.style.height === height && !calm());
      Object.assign(el.style, { width, height, transform: `translate(${left}px, ${top}px)` });
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [box, key]);
  return frame;
}

/** A sum that rolls to its new value, 350 ms at the most, and is exact at the end. `ms` 0: it moves by itself now, so it is simply shown, and the next roll begins there. */
export function useRolling(value: number, ms = 350) {
  const [shown, setShown] = useState(value);
  const at = useRef(value);
  useEffect(() => {
    const from = at.current;
    if (from === value) return;
    if (calm() || !ms) { at.current = value; setShown(value); return; }
    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const part = Math.min(1, Math.max(0, now - start) / ms);
      at.current = part === 1 ? value : from + (value - from) * (1 - (1 - part) ** 3);
      setShown(at.current);
      if (part < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, ms]);
  return ms ? shown : value;
}

/** An error: `const [box, shake] = useShake()`, the box gets the ref. The reason is written next to it as well. */
export function useShake<T extends HTMLElement>(): [RefObject<T | null>, () => void] {
  const box = useRef<T>(null);
  return [box, () => {
    const el = box.current;
    if (!el) return;
    el.classList.remove('jm-shake');
    void el.offsetWidth; // from the start again
    el.classList.add('jm-shake');
    el.addEventListener('animationend', () => el.classList.remove('jm-shake'), { once: true });
  }];
}

/** The part under the tabs: the new one comes from the side it lies on. */
export function Turn({ at, className, children }: { at: number; className?: string; children: ReactNode }) {
  const last = useRef(at), side = useRef('');
  if (last.current !== at) { side.current = at > last.current ? ' jm-turn-next' : ' jm-turn-prev'; last.current = at; }
  return <div key={at} className={`${className ?? ''}${side.current}`}>{children}</div>;
}

// --- Keyboard and controller ----------------------------------------------------------------------------------------------

let byKeys = false; // the browser's own :focus-visible also becomes true for a clicked button as soon as any key is pressed
window.addEventListener('pointerdown', () => { byKeys = false; }, true);
window.addEventListener('keydown', (event) => { if (/^(Arrow|Tab)/.test(event.key)) byKeys = true; }, true);
window.addEventListener('message', (event) => { if (event.data?.action === 'nav') byKeys = true; });
/** The player went to such a button with the keys: Enter is that button's then, not the main one's. */
export const standsOn = (css: string) => byKeys && !!document.activeElement?.matches(css);

const TYPED = 'textarea, input:not([type="range"])';
const STEPS = `button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [data-step]`; // data-step: something to read, with tabIndex 0, so that a long list moves without a mouse

/**
 * The arrows go from one button to the nearest in that direction, Enter presses it; a controller sends the same steps as
 * messages (szn_pause/client/pad.lua). In a field ESC only leaves the field. `onTurn`: the next or the previous page; `byKey`: with Q or E, not with a controller.
 */
export function useSteps(root: RefObject<HTMLElement | null>, { onStep, onTurn }: { onStep?: () => void; onTurn?: (by: 1 | -1, byKey: boolean) => void } = {}) {
  const calls = useRef({ onStep, onTurn });
  calls.current = { onStep, onTurn };
  useEffect(() => {
    const go = (step: string) => {
      // While a question is open, only its buttons are there.
      const box = document.querySelector<HTMLElement>('.jm-ask') ?? root.current;
      const all = [...(box?.querySelectorAll<HTMLElement>(STEPS) ?? [])].filter((el) => el.offsetParent && el.tabIndex >= 0);
      const now = all.includes(document.activeElement as HTMLElement) ? (document.activeElement as HTMLElement) : null;
      const at = now?.getBoundingClientRect();
      let best = now ? null : all.find((el) => el.hasAttribute('data-first')) ?? all[0], least = Infinity;
      if (at) for (const el of all) {
        if (el === now) continue;
        const b = el.getBoundingClientRect();
        const [x, y] = [b.left + b.width / 2 - at.left - at.width / 2, b.top + b.height / 2 - at.top - at.height / 2];
        const [along, across] = step === 'left' ? [-x, y] : step === 'right' ? [x, y] : step === 'up' ? [-y, x] : [y, x];
        // The part they overlap in does not count as "to the side".
        const lap = step === 'left' || step === 'right' ? Math.min(at.bottom, b.bottom) - Math.max(at.top, b.top) : Math.min(at.right, b.right) - Math.max(at.left, b.left);
        const far = along + (lap > 0 ? 0 : Math.abs(across) * 2.5);
        if (along > 4 && far < least) { least = far; best = el; }
      }
      if (!best) return;
      (best as HTMLElement & { focus(o: { focusVisible?: boolean }): void }).focus({ focusVisible: true });
      best.scrollIntoView({ block: 'nearest' });
      calls.current.onStep?.();
    };
    const slide = (el: HTMLInputElement, by: number) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, String(Number(el.value) + by * Number(el.step || 1)));
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
    };
    const onKey = (event: KeyboardEvent) => {
      const field = (event.target as Element | null)?.closest?.(TYPED) as HTMLElement | null;
      if (field) {
        // Esc leaves the field first; an empty field that was focused by itself (data-leave) has nothing to keep.
        if (event.key === 'Escape' && !(field.dataset.leave !== undefined && !(field as HTMLInputElement).value)) { event.stopImmediatePropagation(); field.blur(); }
        return;
      }
      const step = /^Arrow(Up|Down|Left|Right)$/.exec(event.key)?.[1].toLowerCase();
      if ((step === 'up' || step === 'down') && event.target instanceof HTMLSelectElement) return; // its own list
      if ((step === 'left' || step === 'right') && document.querySelector('.jm-ask [data-sideways]')) return; // a question that sets something with them
      if (step && !((step === 'left' || step === 'right') && (event.target as HTMLInputElement).type === 'range')) { event.preventDefault(); go(step); return; }
      const turn = event.key.toLowerCase();
      if (!event.repeat && (turn === 'e' || turn === 'q')) calls.current.onTurn?.(turn === 'e' ? 1 : -1, true);
    };
    const onPad = (event: MessageEvent) => {
      if (event.data?.action !== 'nav') return;
      const step = event.data.data as string, el = document.activeElement as HTMLElement | null;
      if (step === 'ok') el?.click();
      else if (step === 'back') window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      else if (step === 'next' || step === 'prev') calls.current.onTurn?.(step === 'next' ? 1 : -1, false);
      else if ((step === 'left' || step === 'right') && el instanceof HTMLInputElement && el.type === 'range') slide(el, step === 'left' ? -1 : 1);
      else go(step);
    };
    window.addEventListener('keydown', onKey, { capture: true });
    window.addEventListener('message', onPad);
    return () => { window.removeEventListener('keydown', onKey, { capture: true }); window.removeEventListener('message', onPad); };
  }, [root]);
}

/** While `on`, ESC does this instead of closing the screen: one step back at a time. */
export function useBack(on: boolean, back: () => void) {
  const call = useRef(back);
  call.current = back;
  useEffect(() => {
    if (!on) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || (event.target as Element | null)?.closest?.(TYPED)) return;
      event.stopImmediatePropagation();
      if (!event.repeat) call.current(); // held down it goes back one step, not all of them
    };
    window.addEventListener('keydown', onKey, { capture: true });
    return () => window.removeEventListener('keydown', onKey, { capture: true });
  }, [on]);
}

// --- Pieces ----------------------------------------------------------------------------------------------------------

const SIGNS = {
  bag: 'M5 8.5h14l-1 11H6zM9 8.5V7a3 3 0 016 0v1.5', grid: 'M4 5.5A1.5 1.5 0 015.5 4h3.5A1.5 1.5 0 0110.5 5.5v3.5A1.5 1.5 0 019 10.5H5.5A1.5 1.5 0 014 9zM13.5 5.5A1.5 1.5 0 0115 4h3.5A1.5 1.5 0 0120 5.5v3.5a1.5 1.5 0 01-1.5 1.5H15A1.5 1.5 0 0113.5 9zM4 15a1.5 1.5 0 011.5-1.5H9a1.5 1.5 0 011.5 1.5v3.5A1.5 1.5 0 019 20H5.5A1.5 1.5 0 014 18.5zM13.5 15a1.5 1.5 0 011.5-1.5h3.5A1.5 1.5 0 0120 15v3.5a1.5 1.5 0 01-1.5 1.5H15a1.5 1.5 0 01-1.5-1.5z',
  cash: 'M3.5 7h17v10h-17zM12 9.7a2.3 2.3 0 100 4.6 2.3 2.3 0 000-4.6M6 9.5v5M18 9.5v5', bank: 'M4 9.5L12 4l8 5.5zM6 10v7M10 10v7M14 10v7M18 10v7M4 19.5h16',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3', alert: 'M12 4l9 16H3zM12 10v4.5M12 17.3v.2', down: 'M12 4v12M6 11l6 6 6-6M5 20.5h14', check: 'M5 12.5l4.5 4.5L19 7.5', minus: 'M6 12h12', plus: 'M6 12h12M12 6v12', left: 'M15 6l-6 6 6 6', right: 'M9 6l6 6-6 6',
  map: 'M9 4L3.5 6.500v13.500L9 17.500l6 2.5 5.5-2.500V4L15 6.500zM9 4v13.500M15 6.500V20', gear: 'M12 8.500a3.5 3.5 0 100 7 3.5 3.5 0 000-7M12 2.500v3M12 18.500v3M2.5 12h3M18.5 12h3M5.3 5.300l2.1 2.100M16.6 16.600l2.1 2.100M18.7 5.300l-2.1 2.100M7.4 16.600l-2.1 2.1', flag: 'M6 21V4M6 5h12l-3 4 3 4H6',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0', users: 'M9 12a4 4 0 100-8 4 4 0 000 8zM2 21a7 7 0 0114 0M16 4a4 4 0 010 8M18 14a7 7 0 014 7', clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2', phone: 'M8 3h8a1.5 1.5 0 011.5 1.500v15A1.5 1.5 0 0116 21H8a1.5 1.5 0 01-1.5-1.500v-15A1.5 1.5 0 018 3zM11 18h2',
  home: 'M4 11l8-7 8 7v9H4z', cloud: 'M7 18a4 4 0 01-.5-8A6 6 0 0118 9.5 4.3 4.3 0 0117.5 18z', wrench: 'M15 4a5 5 0 00-4.6 7L4 17.4 6.6 20l6.4-6.400A5 5 0 0020 9l-3 3-3-1-1-3 3-3z', card: 'M3 5.500h18v13H3zM8.5 12a2 2 0 100-4 2 2 0 000 4M5.5 16c.5-1.8 1.6-2.5 3-2.500s2.5.7 3 2.500M14.5 10h4M14.5 14h4', news: 'M6 3h9l4 4v14H6zM9 9h4M9 13h7M9 17h7',
  screen: 'M4 5h16v11H4zM12 16v4M8.5 20h7M7 13h4', sound: 'M4 9.500h3.500L12 5.500v13l-4.5-4H4zM15.5 9a4 4 0 010 6M18 6.500a7.5 7.5 0 010 11', keyboard: 'M3 6.500h18v11H3zM7 10h.01M10.3 10h.01M13.7 10h.01M17 10h.01M8 14h8', car: 'M4 16v-4l2-5h12l2 5v4zM4 12h16M7 16v2.500M17 16v2.500M7.5 14h.01M16.5 14h.01', drop: 'M12 3.500s6 6.7 6 10.700a6 6 0 01-12 0c0-4 6-10.7 6-10.700z',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 15a3 3 0 100-6 3 3 0 000 6', size: 'M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5', page: 'M5 4h14v16H5zM8.5 9h7M8.5 13h7', slow: 'M4 12c2.7-4 5.3-4 8 0s5.3 4 8 0', style: 'M4 5h7v6H4zM13 5h7v6h-7zM4 13h16v6H4z', bell: 'M6 16v-5a6 6 0 0112 0v5l1.5 2h-15zM10 20.500a2 2 0 004 0', music: 'M9 18V5l11-2v13M9 18a3 3 0 11-6 0 3 3 0 016 0zM20 16a3 3 0 11-6 0 3 3 0 016 0z', globe: 'M12 21a9 9 0 100-18 9 9 0 000 18zM3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18z',
  search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM20.5 20.500L16 16', help: 'M12 21a9 9 0 100-18 9 9 0 000 18zM9.5 9.500a2.5 2.5 0 114 2c-1 .8-1.5 1.3-1.5 2.500M12 17h.01', door: 'M14 4H5v16h9M10 12h10.500M17 8.500l3.5 3.5-3.5 3.5', reset: 'M5 5v5h5M5.5 10A7.5 7.5 0 1112 19.500a7.5 7.5 0 01-6.5-4',
  box: 'M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8',
} as const;
export type Sign = keyof typeof SIGNS;
export const Icon = ({ name }: { name: Sign }) => <svg className="jm-ic" viewBox="0 0 24 24" aria-hidden="true"><path d={SIGNS[name]} /></svg>;
export const Key = ({ children }: { children: ReactNode }) => <span className="jm-key">{children}</span>;

/** What the player does, in the first person: HASZNÁLOM. One `main` on a screen. */
export function Button({ main, red, k, disabled, title, onClick, children }: { main?: boolean; red?: boolean; k?: string; disabled?: boolean; title?: string; onClick: () => void; children: ReactNode }) {
  return <button type="button" className={`jm-btn${main ? ' main' : red ? ' red' : ''}`} disabled={disabled} title={title} onClick={onClick}>{children}{k && <Key>{k}</Key>}</button>;
}

/** A number on a plate, with its sign and what it is. */
export function Stat({ sign, tone, value, label }: { sign: Sign; tone?: 'warm' | 'ok' | 'bad'; value: ReactNode; label?: ReactNode }) {
  return <div className={`jm-stat${label ? '' : ' slim'}`}><span className={`jm-stat-sign${tone ? ` ${tone}` : ''}`}><Icon name={sign} /></span><span><b className="jm-title">{value}</b>{label && <span className="jm-soft">{label}</span>}</span></div>;
}

/** Large: small text may lie on it. Wide: a row with a title. Otherwise the small one of a grid. */
export function Card({ kind = 'plain', look, className, children }: { kind?: Kind; look?: 'large' | 'wide'; className?: string; children?: ReactNode }) {
  return <div className={`jm-card jm-kind-${kind}${look ? ` ${look}` : ''}${className ? ` ${className}` : ''}`}>{children}</div>;
}

/** 0..1. `nodes`: places on the line (0..1), full once it got there. */
export function Progress({ value, tone, nodes }: { value: number; tone?: 'brand' | 'bad'; nodes?: number[] }) {
  const part = Math.min(1, Math.max(0, value));
  return (
    <div className={`jm-progress${tone ? ` ${tone}` : ''}${nodes ? ' nodes' : ''}`}>
      <span><i style={{ transform: `scaleX(${part})` }} /></span>
      {nodes?.map((at) => <u key={at} className={part >= at ? 'done' : ''} style={{ left: `${at * 100}%` }} />)}
    </div>
  );
}

export function Switch({ on, label, onChange }: { on: boolean; label: string; onChange: (on: boolean) => void }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} className={`jm-switch${on ? ' on' : ''}`} onClick={() => onChange(!on)}><i /></button>;
}

export function Stepper({ value, min, max, step = 1, show, onChange }: { value: number; min: number; max: number; step?: number; show?: (value: number) => string; onChange: (value: number) => void }) {
  return (
    <span className="jm-stepper">
      <button type="button" aria-label="Kevesebb" disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))}><Icon name="minus" /></button>
      <b>{show ? show(value) : value.toLocaleString('hu-HU')}</b>
      <button type="button" aria-label="Több" disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))}><Icon name="plus" /></button>
    </span>
  );
}

export interface MenuPoint { id: string; label: string; sign?: Sign }
/** The list at the side; `rail`: only its signs. */
export function SideList({ points, at, rail, onPick }: { points: MenuPoint[]; at: string; rail?: boolean; onPick: (id: string) => void }) {
  return (
    <nav className={`jm-side${rail ? ' rail' : ''}`}>
      {points.map((point) => <button type="button" key={point.id} className={point.id === at ? 'on' : ''} aria-pressed={point.id === at} aria-label={point.label} onClick={() => onPick(point.id)}>{point.sign && <Icon name={point.sign} />}{!rail && point.label}</button>)}
    </nav>
  );
}

/** A picture on top of a window; it fades out downwards and under the text. */
export const Hero = ({ picture, children }: { picture: string; children: ReactNode }) => <header className="jm-hero"><img src={picture} alt="" /><div>{children}</div></header>;

/** A round picture, or the first letters of the name. */
export function Avatar({ name, picture }: { name: string; picture?: string }) {
  return <span className="jm-avatar">{picture ? <img src={picture} alt="" /> : name.split(/\s+/).slice(0, 2).map((word) => word[0] ?? '').join('').toUpperCase()}</span>;
}

/** Over a window or a card, for a moment, before it closes. */
export const Done = ({ children }: { children?: ReactNode }) => <div className="jm-done"><svg viewBox="0 0 24 24" aria-hidden="true"><path pathLength={1} d="M5 12.5l4.5 4.5L19 7.5" /></svg>{children && <b className="jm-title">{children}</b>}</div>;
