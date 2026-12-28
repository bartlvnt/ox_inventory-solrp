// A workbench in the "Lebegő" style (rp-szerver docs/uj-feluletek-8.md 65., design/targyak/kepernyok/65.jpg): the bench itself with the thing that would be
// made on it and what it is made of, at the right what it needs, how long it takes and how many, at the bottom everything that can be made here.
// The server makes it, one after the other, exactly as before (dnd/onCraft.ts); here one only sees what is there and what is missing.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { store, useAppDispatch, useAppSelector } from '../../store';
import { selectLeftInventory, selectRightInventory, setItemAmount } from '../../store/inventory';
import { InventoryType, type SlotWithItem } from '../../typings';
import { findAvailableSlot, isSlotWithItem } from '../../helpers';
import { Items } from '../../store/items';
import { onCraft } from '../../dnd/onCraft';
import { fetchNui } from '../../utils/fetchNui';
import { kindOf } from '../design/menu/items';
import { Button, Icon, Key, useSteps } from '../design/menu/Menu';
import { ingredientStatus, type IngredientStatus } from '../craft';
import { formatCount, formatWeight } from '../format';
import { play } from '../sounds';
import { Picture } from './Place';
import { itemLabel } from './ShelfItem';
import bench from '../bench/munkaasztal.webp';
import logo from '../bench/solrp-s.svg';

const GUARD_MS = 250;  // the E that opened the bench makes nothing
const AGAIN_MS = 1500; // nor does a double press make two
const MOST = 5;        // so many of its parts lie on the bench
const DEFAULT_MS = 3000; // ox_inventory client.lua startCrafting

// The names of the city's own products (rp-szerver docs/varos.md) keep their capital inside a sentence.
const OURS = /^(Northmelt|Sundown|Pierhead|Hoot|Ropp|Thundra)\b/;
const lower = (text: string) => (OURS.test(text) ? text : text.toLocaleLowerCase('hu'));
/** "3 kötszer", never broken after the number. */
const some = (count: string, label: string) => `${count}\u00a0${lower(label).replace(/ /g, '\u00a0')}`;
/** What one recipe gives: a number, or from–to (data/crafting.lua `count`). */
function gives(count: unknown, many: number) {
  const [from, to] = Array.isArray(count) ? [Number(count[0]), Number(count[1])] : [Number(count ?? 1), Number(count ?? 1)];
  if (!(from > 0) || !(to >= from)) return '';
  return from === to ? formatCount(from * many) : `${formatCount(from * many)}–${formatCount(to * many)}`;
}
const partsOf = (item: SlotWithItem): IngredientStatus[] => Object.entries(item.ingredients ?? {}).map(([name, need]) => ingredientStatus(name, need));
/** "2 fém hiányzik", "Zárfeszítő hiányzik"; '' when everything is there. */
function missing(parts: IngredientStatus[]) {
  const bad = parts.filter((one) => !one.ok);
  if (!bad.length) return '';
  if (bad.length > 1) return `${bad.length} dolog hiányzik`;
  return bad[0].need >= 1 ? `${some(formatCount(bad[0].need - bad[0].have), bad[0].label)} hiányzik` : `${bad[0].label} hiányzik`;
}
/** How many can be made of what one has. A tool is not used up, it only wears. */
const enoughFor = (parts: IngredientStatus[]) => {
  if (parts.some((one) => !one.ok)) return 0;
  const used = parts.filter((one) => one.need >= 1);
  return used.length ? Math.max(1, Math.min(...used.map((one) => Math.floor(one.have / one.need)))) : 1;
};
const span = (ms: number) => { const s = Math.max(1, Math.round(ms / 1000)); return s < 60 ? `${s} mp` : `${Math.floor(s / 60)} perc${s % 60 ? ` ${s % 60} mp` : ''}`; };

export function Bench() {
  const left = useAppSelector(selectLeftInventory);
  const right = useAppSelector(selectRightInventory);
  const isBusy = useAppSelector((state) => state.inventory.isBusy);
  const dispatch = useAppDispatch();
  const recipes = right.items.filter((slot) => isSlotWithItem(slot)) as SlotWithItem[];
  const [slot, setSlot] = useState(() => (recipes.find((one) => enoughFor(partsOf(one)) > 0) ?? recipes[0])?.slot);
  const [wish, setWish] = useState(1);
  const [wait, setWait] = useState(false);
  const since = useRef(performance.now() + GUARD_MS);
  const root = useRef<HTMLDivElement>(null), strip = useRef<HTMLDivElement>(null), title = useRef<HTMLHeadingElement>(null);
  useSteps(root, { onStep: () => play('ui_select') });

  const at = Math.max(0, recipes.findIndex((one) => one.slot === slot));
  const item = recipes[at];
  const parts = item ? partsOf(item) : [];
  const most = Math.min(99, enoughFor(parts)), many = Math.max(1, Math.min(wish, most)), why = missing(parts);
  const used = parts.filter((one) => one.need >= 1), tools = parts.filter((one) => one.need < 1);
  const made = item ? gives((item as { count?: unknown }).count, many) : '';
  const description = item ? String(item.metadata?.description || Items[item.name]?.description || '').replace(/[*_`#]/g, '').split('\n')[0].trim() : '';

  const pick = (next?: SlotWithItem) => { if (!next || next.slot === item?.slot) return; play('ui_select'); setSlot(next.slot); setWish(1); };
  const more = (by: number) => { const next = Math.max(1, Math.min(most, many + by)); if (next !== many) { play('ui_select'); setWish(next); } };
  const make = () => {
    if (!item || isBusy || wait || performance.now() < since.current) return;
    if (why) return play('ui_error');
    const free = findAvailableSlot(item, Items[item.name]!, left.items);
    if (!free) return play('ui_error');
    since.current = performance.now() + AGAIN_MS;
    setWait(true);
    window.setTimeout(() => setWait(false), AGAIN_MS);
    play('ui_click');
    const amount = store.getState().inventory.itemAmount;
    dispatch(setItemAmount(many));
    onCraft({ inventory: InventoryType.CRAFTING, item: { name: item.name, slot: item.slot } }, { inventory: InventoryType.PLAYER, item: { slot: free.slot } });
    dispatch(setItemAmount(amount));
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (key === 'a' || key === 'd') return pick(recipes[at + (key === 'd' ? 1 : -1)]);
      if (key === 'w' || key === '+') return more(1);
      if (key === 's' || key === '-') return more(-1);
      if (event.repeat) return void (event.key === 'Enter' && event.preventDefault());
      if (key === 'e') make();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  useEffect(() => { strip.current?.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, [slot]);

  // As large as it can be: no word is cut, three lines at the most.
  const name = item ? itemLabel(item) : '';
  useLayoutEffect(() => {
    const fit = () => {
      const el = title.current;
      if (!el) return;
      for (const size of [108, 92, 78, 64, 52, 42]) {
        el.style.setProperty('--fit', String(size));
        if (el.scrollWidth <= el.clientWidth + 1 && Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)) <= (size > 70 ? 2 : 3)) return;
      }
    };
    fit();
    void document.fonts.ready.then(fit);
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [name]);

  const lay = parts.slice(0, MOST), before = lay.slice(0, lay.length > 2 ? Math.ceil(lay.length / 2) : 2), after = lay.slice(before.length);
  const thing = (one: IngredientStatus) => <span key={one.name} className={one.ok ? '' : 'none'}><Picture item={one.name} large /></span>;
  return (
    <div ref={root} className={`bench${isBusy || wait ? ' busy' : ''}`}>
      <header>
        <span><img src={logo} alt="" /><b className="jm-title">{(right.label || 'Munkapad').trim()}</b></span>
        <button type="button" onClick={() => fetchNui('exit')}>Bezárom<Key>Esc</Key></button>
      </header>
      <div className="bench-table">
        <img src={bench} alt="" draggable={false} />
        {item && (
          <div className="bench-things">
            <div className={`bench-parts${before.length > 2 ? ' three' : ''}`}>{before.map(thing)}</div>
            <div className={`bench-made${why ? ' none' : ''}`} key={item.slot}><Picture item={item} large /></div>
            <div className="bench-parts after">{after.map(thing)}</div>
          </div>
        )}
        <div className="bench-tags">
          {parts.map((one) => (
            <b key={one.name} className={one.ok ? '' : 'none'}>
              {!one.ok && <Icon name="alert" />}{one.label}{one.need >= 1 ? ` ${formatCount(one.have)} / ${formatCount(one.need * (one.ok ? many : 1))}` : ''}{!one.ok && ', hiányzik'}
            </b>
          ))}
        </div>
      </div>
      {item ? (
        <aside>
          <h1 ref={title} className="jm-poster">{name}</h1>
          <p>{[description, item.weight ? `${formatWeight(item.weight)}.` : ''].filter(Boolean).join(' ')}</p>
          <dl>
            {used.length > 0 && <div><dt>Kell hozzá</dt><dd>{used.map((one) => some(formatCount(one.need * many), one.label)).join(', ')}</dd></div>}
            {tools.length > 0 && <div><dt>Szerszám</dt><dd>{tools.map((one) => lower(one.label).replace(/ /g, '\u00a0')).join(', ')}</dd></div>}
            {made && <div><dt>Kapsz</dt><dd>{made} db</dd></div>}
            <div><dt>Elkészül</dt><dd>{span((item.duration ?? DEFAULT_MS) * many)}</dd></div>
          </dl>
          <span className="bench-ask">Mennyit</span>
          <div className="bench-many">
            <button type="button" aria-label="Kevesebb" disabled={many <= 1} onClick={() => more(-1)}><Icon name="minus" /></button>
            <b>{many}</b>
            <button type="button" aria-label="Több" disabled={many >= most} onClick={() => more(1)}><Icon name="plus" /></button>
          </div>
          <footer>
            {why && <p className="bench-why"><Icon name="alert" />{why}</p>}
            <Button main k="E" disabled={!!why || isBusy || wait} onClick={make}>{wait ? 'Készítem…' : 'Elkészítem'}</Button>
          </footer>
        </aside>
      ) : <p className="bench-empty">Ezen a padon most semmit nem készíthetsz.</p>}
      <div ref={strip} className="bench-strip" role="group" aria-label="Mit készíthetsz" onWheel={(event) => { if (!event.deltaX) event.currentTarget.scrollLeft += event.deltaY; }}>
        {recipes.map((one) => {
          const lack = missing(partsOf(one));
          return (
            <button type="button" key={one.slot} data-first={one === item ? '' : undefined} className={`jm-kind-${kindOf(one.name)}${one === item ? ' on' : ''}${lack ? ' lack' : ''}`} aria-pressed={one === item} onClick={() => pick(one)}>
              <Picture item={one} large />
              <span><b className="jm-title">{itemLabel(one)}</b><span>{lack || 'kész hozzá'}</span></span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
