// What every frame of the "Lebegő" inventory shares (Pockets.tsx, Pair.tsx, Person.tsx, Rack.tsx): which thing is chosen, what can be done with it, the
// keys, and the pieces they are built of. The places and their drag and drop are the ones of the plain layout (components/inventory/InventorySlot.tsx), and
// every move goes through dnd/*.ts as before: the server decides, this only asks.
import React, { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { store, useAppDispatch, useAppSelector } from '../../store';
import { selectItemAmount, selectLeftInventory, selectRightInventory, setItemAmount } from '../../store/inventory';
import { Inventory, InventoryType, type DragSource, type Slot, type SlotWithItem } from '../../typings';
import { findAvailableSlot, getTotalWeight, isSlotWithItem } from '../../helpers';
import { Items } from '../../store/items';
import { onBuy } from '../../dnd/onBuy';
import { onDrop } from '../../dnd/onDrop';
import { onUse } from '../../dnd/onUse';
import { onGive } from '../../dnd/onGive';
import { fetchNui } from '../../utils/fetchNui';
import InventorySlot from '../../components/inventory/InventorySlot';
import { Icon, Key, useFrame } from '../design/menu/Menu';
import { formatCount, formatKg, formatWeight, isMoneyItem } from '../format';
import { pointing, selection, usePointing, useSelection, type Selection } from '../selection';
import { useOverflowFade } from '../useOverflowFade';
import { play } from '../sounds';
import type { Look, Priced } from './Place';
import { whyNot } from './why';
import logo from '../bench/solrp-s.svg';

export const HOTBAR = 5;   // the first places of the pockets
const GUARD_MS = 400;      // the key that opened the inventory does nothing in it yet
const AGAIN_MS = 350;      // a double press or a double click is one

/** Is the inventory open? It is still on the page for a moment while it closes, and then nothing may be asked for any more. */
export const shown = { open: false };

const filled = (inventory: Inventory) => inventory.items.filter((slot) => isSlotWithItem(slot)) as SlotWithItem[];
export const weightOf = (inventory: Inventory) => (inventory.maxWeight ? Math.floor(getTotalWeight(inventory.items) * 1000) / 1000 : 0);

/** `hover`: the thing under the mouse goes before the chosen one, as long as the mouse is there. */
export function useBoard(hover = true) {
  const left = useAppSelector(selectLeftInventory);
  const right = useAppSelector(selectRightInventory);
  const busy = useAppSelector((state) => state.inventory.isBusy);
  const amount = useAppSelector(selectItemAmount);
  const dispatch = useAppDispatch();
  const chosen = useSelection();
  const pointed = usePointing();
  const since = useRef(Infinity);
  useEffect(() => { since.current = performance.now() + GUARD_MS; }, []); // from when it is seen, not from when it began to be drawn

  // ox_inventory always sends a right inventory; an empty "new drop" is only the ground.
  const ground = right.type === 'newdrop' || right.type === 'drop' || right.type === '';
  const shop = right.type === InventoryType.SHOP;
  const looking = right.type === 'inspect'; // somebody of the staff only looks: nothing can be moved

  const sideOf = (at: Selection) => (at.inventory === left.type ? left : at.inventory === right.type ? right : null);
  const at = (one: Selection | null) => {
    const inventory = one && sideOf(one), slot = inventory?.items[one!.slot - 1];
    return inventory && slot && isSlotWithItem(slot) ? { inventory, item: slot as Priced } : null;
  };
  /** Nothing is chosen yet, or what was chosen has gone: the next one on the same side, then the first there is. */
  const next = () => {
    const side = chosen && sideOf(chosen);
    const same = side ? filled(side) : [];
    const near = same.find((slot) => slot.slot > chosen!.slot) ?? same[same.length - 1];
    if (near) return { inventory: side!, item: near as Priced };
    const own = filled(left), first = own.find((slot) => slot.slot > HOTBAR) ?? own[0], theirs = filled(right)[0];
    if (theirs && !ground) return { inventory: right, item: theirs as Priced };
    return first ? { inventory: left, item: first as Priced } : theirs ? { inventory: right, item: theirs as Priced } : null;
  };
  const kept = at(chosen) ?? next();
  const picked = (hover && at(pointed)) || kept;
  useEffect(() => { selection.set(kept && { inventory: kept.inventory.type, slot: kept.item.slot }); });

  const item = picked?.item ?? null;
  const mine = !!picked && picked.inventory === left;
  const why = item && !mine ? whyNot(item, right.type) : '';
  const canMove = !!item && right.type !== '' && !looking && !(shop && mine);
  const free = item && mine ? left.items.find((slot) => slot.slot > HOTBAR && slot.name === undefined) ?? left.items.find((slot) => slot.name === undefined) : undefined;
  const canHalve = !!item && item.count > 1 && !!free;

  /** One thing at a time: not before the last one is answered, not within a moment of it. */
  const once = (what: () => unknown) => {
    const now = performance.now();
    if (!shown.open || store.getState().inventory.isBusy || now < since.current) return;
    since.current = now + AGAIN_MS;
    what();
  };
  /** The same as a drag with this many. */
  const counted = <T,>(count: number, what: () => T): T => {
    const before = store.getState().inventory.itemAmount;
    dispatch(setItemAmount(count));
    const result = what();
    dispatch(setItemAmount(before));
    return result;
  };
  const buy = (one: Priced) => {
    const data = Items[one.name], to = data && findAvailableSlot(one, data, left.items);
    if (whyNot(one, right.type) || !to) return play('ui_error');
    onBuy({ inventory: right.type, item: { name: one.name, slot: one.slot } } as DragSource, { inventory: left.type, item: { slot: to.slot } });
  };

  const use = () => item && mine && once(() => onUse(item));
  const give = () => item && mine && once(() => onGive(item));
  /** To the other side: `count` of it, or as many as the amount says. */
  const move = (count?: number) => item && canMove && once(() => {
    if (shop) return buy(item);
    return count === undefined ? onDrop({ item, inventory: picked!.inventory.type }) : counted(count, () => onDrop({ item, inventory: picked!.inventory.type }));
  });
  // Half of it to a free place of the pockets: the same move as a drag with Shift.
  const halve = () => item && canHalve && once(() => counted(Math.floor(item.count / 2), () => onDrop({ item, inventory: left.type }, { inventory: left.type, item: { slot: free!.slot } })));
  /** Everything of theirs, one after the other; the first that is refused ends it, and so does closing the inventory. */
  const takeAll = () => !looking && once(async () => {
    for (const { slot } of filled(right)) {
      const now = store.getState().inventory, one = now.rightInventory.items[slot - 1];
      if (!shown.open || now.rightInventory.id !== right.id || !one || !isSlotWithItem(one) || !Items[one.name] || !findAvailableSlot(one, Items[one.name]!, now.leftInventory.items)) break;
      const answer = await counted(0, () => onDrop({ item: one, inventory: now.rightInventory.type }));
      if (!answer || 'error' in answer) break;
    }
  });
  const setAmount = (value: number) => dispatch(setItemAmount(Math.max(0, Math.min(value, 999999999))));

  return { left, right, busy, ground, shop, looking, item, mine, why, canMove, canHalve, amount, setAmount, use, give, move, halve, takeAll };
}
export type Board = ReturnType<typeof useBoard>;

/** The keys of a frame, by their letter; never while one writes into a field, never from a key held down. The arrows go to the next thing in that direction. */
export function useKeys(root: RefObject<HTMLElement | null>, keys: Record<string, () => void>) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement)?.tagName === 'INPUT') return;
      const step = /^Arrow(Up|Down|Left|Right)$/.exec(event.key)?.[1];
      if (step) { event.preventDefault(); return go(root.current, step); }
      if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
      keys[event.key.toLowerCase()]?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
}
function go(root: HTMLElement | null, step: string) {
  const all = [...(root?.querySelectorAll<HTMLElement>('.inv-slot.filled') ?? [])], now = all.find((el) => el.hasAttribute('data-chosen'));
  if (!now) return;
  const a = now.getBoundingClientRect();
  let best: HTMLElement | null = null, least = Infinity;
  for (const el of all) {
    const b = el.getBoundingClientRect(), x = b.left + b.width / 2 - a.left - a.width / 2, y = b.top + b.height / 2 - a.top - a.height / 2;
    const [along, across] = step === 'Left' ? [-x, y] : step === 'Right' ? [x, y] : step === 'Up' ? [-y, x] : [y, x];
    const far = along + Math.abs(across) * 2.5;
    if (along > 4 && far < least) { least = far; best = el; }
  }
  if (!best?.dataset.at) return;
  const [inventory, slot] = best.dataset.at.split(':');
  pointing.set(null);
  selection.set({ inventory, slot: Number(slot) });
  best.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  play('ui_select');
}

// --- Pieces -------------------------------------------------------------------------------------------------------------------

/** Where one is, and the way out. */
export const Head = ({ place, exit }: { place?: string; exit: string }) => (
  <header className="inv-top">
    {place ? <span><img src={logo} alt="" /><b className="jm-title">{place}</b></span> : <span />}
    <button type="button" onClick={() => fetchNui('exit')}>{exit}<Key>Esc</Key></button>
  </header>
);

export const Places = ({ inventory, slots, look }: { inventory: Inventory; slots: Slot[]; look: Look }) =>
  slots.map((slot, i) => (
    <InventorySlot key={`${inventory.type}-${inventory.id}-${slot.slot}`} look={look} rise={i < 24} item={slot} inventoryType={inventory.type} inventoryGroups={inventory.groups} inventoryId={inventory.id} />
  ));

/** A box of places that moves by whole rows; the white frame slides in it from one chosen place to the next. */
export function Shelf({ of, className, slots, look = 'cell', children }: { of: Inventory; className?: string; slots?: Slot[]; look?: Look; children?: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const chosen = useSelection();
  const more = useOverflowFade(box, [of.id, of.items.length, className]);
  const frame = useFrame(box, `${chosen?.inventory}${chosen?.slot}${className}${filled(of).length}`);
  const below = more === 'fade-bottom' || more === 'fade-both';
  return (
    <div className={`inv-shelf${className ? ` ${className}` : ''}`}>
      <div className="inv-scroll" ref={box}>
        {children ?? <div className="inv-cards"><Places inventory={of} slots={slots ?? of.items} look={look} /></div>}
        <div className="jm-frame" ref={frame} />
      </div>
      <span className={`inv-more${below ? ' on' : ''}`}><Icon name="right" /></span>
    </div>
  );
}

/** How heavy it is and how much it holds, with a line. */
export function Load({ of }: { of: Inventory }) {
  if (!of.maxWeight) return null;
  const weight = weightOf(of), part = weight / of.maxWeight, tight = part >= 0.9;
  return (
    <div className={`inv-load${tight ? ' tight' : ''}`}>
      <span>{tight && <em><Icon name="alert" />Majdnem tele</em>}<b>{formatKg(Math.round(weight / 100) * 100)}</b> / {formatKg(of.maxWeight)} kg</span>
      <i><i style={{ transform: `scaleX(${Math.min(1, part)})` }} /></i>
    </div>
  );
}
export const loadText = (of: Inventory) => (of.maxWeight ? `${formatKg(Math.round(weightOf(of) / 100) * 100)} / ${formatKg(of.maxWeight)} kg` : '');

/** How many the next move takes: 0 is all of it (in a shop: one). */
export function Amount({ board }: { board: Board }) {
  const { amount, setAmount, shop, item, mine } = board;
  const most = shop && !mine ? 999 : item?.count ?? 0;
  return (
    <span className="inv-amount">
      <button type="button" aria-label="Kevesebb" disabled={!amount} onClick={() => setAmount(amount - 1)}><Icon name="minus" /></button>
      <AmountField value={amount} empty={shop && !mine ? '1' : 'mind'} onChange={setAmount} />
      <button type="button" aria-label="Több" disabled={amount >= most} onClick={() => setAmount(amount + 1)}><Icon name="plus" /></button>
    </span>
  );
}
export const AmountField = ({ value, empty, onChange }: { value: number; empty: string; onChange: (value: number) => void }) => (
  <input
    inputMode="numeric" aria-label="Mennyiség" value={value > 0 ? value.toLocaleString('hu-HU') : ''} placeholder={empty}
    onChange={(event) => onChange(parseInt(event.target.value.replace(/\D/g, ''), 10) || 0)}
    onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }}
    // Esc only leaves the field: the inventory closes when the key comes up (hooks/useExitListener.ts).
    onKeyUp={(event) => { if (event.key === 'Escape') { event.stopPropagation(); event.currentTarget.blur(); } }}
  />
);

/** What it is, in one sentence. */
export const aboutOf = (item: SlotWithItem) => String(item.metadata?.description || Items[item.name]?.description || '').replace(/[*_`#]/g, '').split('\n')[0].trim();

/** What is known about it, as rows: a thing that is not known is not among them. */
export function useFacts(item: Priced | null, mine: boolean, shop: boolean): [string, React.ReactNode][] {
  const additional = useAppSelector((state) => state.inventory.additionalMetadata) as { metadata: string; value: string }[];
  if (!item) return [];
  const bought = shop && !mine;
  const rows: [string, React.ReactNode][] = [];
  if (item.weight) rows.push(['Súlya', formatWeight(item.weight)]);
  if (!bought && !isMoneyItem(item.name)) rows.push(['Darab', formatCount(item.count)]);
  if (!bought && item.durability !== undefined) rows.push(['Állapota', `${Math.round(item.durability)}%`]);
  if (item.metadata?.ammo !== undefined) rows.push(['Lőszer benne', formatCount(item.metadata.ammo)]);
  if (item.metadata?.serial) rows.push(['Sorozatszám', item.metadata.serial]);
  for (const extra of additional) if (item.metadata?.[extra.metadata]) rows.push([extra.value, String(item.metadata[extra.metadata])]);
  return rows;
}

/** As large as it can be: no word is cut, no more lines than `lines`. */
export function useFit(title: RefObject<HTMLElement | null>, text: string, sizes: number[], lines: number) {
  useLayoutEffect(() => {
    const fit = () => {
      const el = title.current;
      if (!el) return;
      for (const size of sizes) {
        el.style.setProperty('--fit', String(size));
        if (el.scrollWidth <= el.clientWidth + 1 && Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)) <= lines) return;
      }
    };
    fit();
    void document.fonts.ready.then(fit);
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps
}
export function Fit({ text, sizes, lines = 2 }: { text: string; sizes: number[]; lines?: number }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useFit(ref, text, sizes, lines);
  return <h1 ref={ref} className="jm-poster inv-fit">{text}</h1>;
}
