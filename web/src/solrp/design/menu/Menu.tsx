// Játékmenü: the shared pieces of the large screens (DESIGN.md 11., menu.css). Only drawing and motion: what a screen does
// stays in the screen. Used through '@design' in the szn_ pages, and as a copy in the ox_inventory fork (sync-design.mjs).
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import './menu.css';

export type Kind = 'health' | 'food' | 'tool' | 'paper' | 'money' | 'other' | 'plain';
export type Org = 'police' | 'ems' | 'bank' | 'mechanic' | 'jobs' | 'dealer' | 'shop';

const calm = () => document.documentElement.hasAttribute('data-reduce-motion');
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

/** A sum that rolls to its new value, 350 ms at the most, and is exact at the end. */
export function useRolling(value: number, ms = 350) {
  const [shown, setShown] = useState(value);
  const at = useRef(value);
  useEffect(() => {
    const from = at.current;
    if (from === value) return;
    if (calm()) { at.current = value; setShown(value); return; }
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
  return shown;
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

// --- Pieces ----------------------------------------------------------------------------------------------------------

const SIGNS = {
  bag: 'M5 8.5h14l-1 11H6zM9 8.5V7a3 3 0 016 0v1.5', grid: 'M4 5.5A1.5 1.5 0 015.5 4h3.5A1.5 1.5 0 0110.5 5.5v3.5A1.5 1.5 0 019 10.5H5.5A1.5 1.5 0 014 9zM13.5 5.5A1.5 1.5 0 0115 4h3.5A1.5 1.5 0 0120 5.5v3.5a1.5 1.5 0 01-1.5 1.5H15A1.5 1.5 0 0113.5 9zM4 15a1.5 1.5 0 011.5-1.5H9a1.5 1.5 0 011.5 1.5v3.5A1.5 1.5 0 019 20H5.5A1.5 1.5 0 014 18.5zM13.5 15a1.5 1.5 0 011.5-1.5h3.5A1.5 1.5 0 0120 15v3.5a1.5 1.5 0 01-1.5 1.5H15a1.5 1.5 0 01-1.5-1.5z',
  cash: 'M3.5 7h17v10h-17zM12 9.7a2.3 2.3 0 100 4.6 2.3 2.3 0 000-4.6M6 9.5v5M18 9.5v5', bank: 'M4 9.5L12 4l8 5.5zM6 10v7M10 10v7M14 10v7M18 10v7M4 19.5h16',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3', alert: 'M12 4l9 16H3zM12 10v4.5M12 17.3v.200', down: 'M12 4v12M6 11l6 6 6-6M5 20.5h14', check: 'M5 12.5l4.5 4.5L19 7.5', minus: 'M6 12h12', plus: 'M6 12h12M12 6v12', left: 'M15 6l-6 6 6 6', box: 'M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8',
} as const;
export type Sign = keyof typeof SIGNS;
export const Icon = ({ name }: { name: Sign }) => <svg className="jm-ic" viewBox="0 0 24 24" aria-hidden="true"><path d={SIGNS[name]} /></svg>;
export const Key = ({ children }: { children: ReactNode }) => <span className="jm-key">{children}</span>;

/** What the player does, in the first person: HASZNÁLOM. One `main` on a screen. */
export function Button({ main, k, disabled, title, onClick, children }: { main?: boolean; k?: string; disabled?: boolean; title?: string; onClick: () => void; children: ReactNode }) {
  return <button type="button" className={`jm-btn${main ? ' main' : ''}`} disabled={disabled} title={title} onClick={onClick}>{children}{k && <Key>{k}</Key>}</button>;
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

export function Stepper({ value, min, max, step = 1, onChange }: { value: number; min: number; max: number; step?: number; onChange: (value: number) => void }) {
  return (
    <span className="jm-stepper">
      <button type="button" aria-label="Kevesebb" disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))}><Icon name="minus" /></button>
      <b>{value.toLocaleString('hu-HU')}</b>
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
