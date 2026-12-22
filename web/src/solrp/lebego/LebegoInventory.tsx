// SolRP "Lebegő" inventory as a "Polc" (rp-szerver design/DESIGN.md 10.6): no slots, no frames. The items
// stand in rows over the evenly darkened game. In your pockets the first shelf is the
// hotbar (1-5). Under the shelves the chosen item: its name big, one line of facts, what the keys do.
// The slots keep their numbers and all their behaviour (components/inventory/InventorySlot.tsx); a place
// with nothing in it is not drawn, only marked while something is being dragged.
import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useDragLayer, useDrop } from 'react-dnd';
import { useAppDispatch, useAppSelector } from '../../store';
import { selectItemAmount, selectLeftInventory, selectRightInventory, setItemAmount } from '../../store/inventory';
import { DragSource, Inventory, InventoryType, Slot, SlotWithItem } from '../../typings';
import { canCraftItem, canPurchaseItem, findAvailableSlot, getTotalWeight, isSlotWithItem } from '../../helpers';
import { Items } from '../../store/items';
import { store } from '../../store';
import { onBuy } from '../../dnd/onBuy';
import { onCraft } from '../../dnd/onCraft';
import { onDrop } from '../../dnd/onDrop';
import { onUse } from '../../dnd/onUse';
import { onGive } from '../../dnd/onGive';
import { fetchNui } from '../../utils/fetchNui';
import InventorySlot from '../../components/inventory/InventorySlot';
import { ui } from '../design/theme/theme';
import { panelText } from '../panels';
import { formatKg, formatWeight } from '../format';
import { selection, useSelection } from '../selection';
import { useOverflowFade } from '../useOverflowFade';
import { itemLabel } from './ShelfItem';

type Side = 'left' | 'right';

const PER_SHELF = 5; // the hotbar is exactly the first shelf

// Things are bought or crafted out of these, never put into them.
const TAKE_ONLY = new Set<string>([InventoryType.SHOP, InventoryType.CRAFTING]);

/** Out of a shop or off a workbench into the pockets: to the first place that takes it. */
function takeOut(source: DragSource) {
  const { rightInventory, leftInventory } = store.getState().inventory;
  const slot = rightInventory.items[source.item.slot - 1];
  const data = slot && isSlotWithItem(slot) ? Items[slot.name] : undefined;
  const free = data && findAvailableSlot(slot, data, leftInventory.items);
  if (!free) return;
  const target = { inventory: leftInventory.type, item: { slot: free.slot } };
  if (source.inventory === InventoryType.SHOP) onBuy(source, target);
  else onCraft(source, target);
}

/** A tab is a drop target too: the item goes to that side. Held over it for a moment, that side opens,
 * so the item can be put on an exact place there. */
function Tab({ inventory, name, active, onPick }: { inventory: Inventory; name: string; active: boolean; onPick: () => void }) {
  const [{ isOver }, drop] = useDrop<DragSource, void, { isOver: boolean }>(
    () => ({
      accept: 'SLOT',
      collect: (monitor) => ({ isOver: monitor.isOver() && monitor.canDrop() }),
      canDrop: (source) => !active && source.inventory !== inventory.type && !TAKE_ONLY.has(inventory.type),
      drop: (source) => (TAKE_ONLY.has(source.inventory) ? takeOut(source) : onDrop(source)),
    }),
    [active, inventory.type]
  );
  const pick = useRef(onPick);
  pick.current = onPick;
  useEffect(() => {
    if (!isOver) return;
    const timer = window.setTimeout(() => pick.current(), 500);
    return () => window.clearTimeout(timer);
  }, [isOver]);

  return (
    <button ref={(el) => void drop(el)} className={`shelf-tab ${active ? 'on' : ''} ${isOver ? 'over' : ''}`} aria-pressed={active} onClick={onPick}>
      {name}
    </button>
  );
}

function Key({ k, onClick, children }: { k: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button className="shelf-key" onClick={onClick}>
      <span className="shelf-cap">{k}</span>
      {children}
    </button>
  );
}

function Shelves({ inventory }: { inventory: Inventory }) {
  const isBusy = useAppSelector((state) => state.inventory.isBusy);
  const dragging = useDragLayer((monitor) => monitor.isDragging());
  const picked = useSelection();
  const scale = useSyncExternalStore(ui.subscribe, ui.get).scale;
  const box = useRef<HTMLDivElement>(null);

  const filled = inventory.items.filter((slot) => isSlotWithItem(slot));
  const last = filled.length ? Math.max(...filled.map((slot) => slot.slot)) : 0;
  // Only the shelves in use, and one more to put things on; while dragging, every place is there.
  const total = Math.ceil(inventory.items.length / PER_SHELF);
  const used = Math.max(1, Math.ceil(last / PER_SHELF));
  const count = dragging ? total : used;
  const shelves: Slot[][] = [];
  for (let i = 0; i < count; i++) shelves.push(inventory.items.slice(i * PER_SHELF, (i + 1) * PER_SHELF));

  const fade = useOverflowFade(box, [count, inventory.id, scale]);
  const chosen = picked?.inventory === inventory.type && filled.some((slot) => slot.slot === picked.slot);

  return (
    <div className={`shelf-window ${fade.replace('fade', 'more')}`}>
      <div
        ref={box}
        className={`shelf-rows ${chosen ? 'chosen' : ''}`}
        // At a bigger interface size fewer shelves fit; the rest scrolls.
        style={{ ['--shelves' as string]: scale <= 1.05 ? 3 : 2, pointerEvents: isBusy ? 'none' : 'auto' }}
      >
        {shelves.map((slots, i) => (
          <div className="shelf-row" key={i}>
            {slots.map((slot) => (
              <InventorySlot
                key={`${inventory.type}-${inventory.id}-${slot.slot}`}
                shelf
                item={slot}
                inventoryType={inventory.type}
                inventoryGroups={inventory.groups}
                inventoryId={inventory.id}
              />
            ))}
          </div>
        ))}
      </div>
      {!filled.length && !dragging && <div className="shelf-line shelf-empty">Üres</div>}
      <svg className="shelf-more" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7" /></svg>
    </div>
  );
}

const LebegoInventory: React.FC = () => {
  const left = useAppSelector(selectLeftInventory);
  const right = useAppSelector(selectRightInventory);
  const itemAmount = useAppSelector(selectItemAmount);
  const dispatch = useAppDispatch();
  const picked = useSelection();
  const additional = useAppSelector((state) => state.inventory.additionalMetadata) as { metadata: string; value: string }[];
  // ox_inventory always sends a right inventory; an empty "new drop" is only the ground.
  const hasRight = !!right && right.type !== '' && right.id !== '';
  const [side, setSide] = useState<Side>('left');
  const inventory = side === 'right' && hasRight ? right : left;
  const rightText = panelText(right, 'right');

  // A newly opened trunk or stash starts on its own tab; a plain inventory on the pockets.
  useEffect(() => {
    setSide(hasRight && right.type !== 'newdrop' ? 'right' : 'left');
  }, [right.id, right.type, hasRight]);

  const weight = useMemo(
    () => (inventory.maxWeight ? Math.floor(getTotalWeight(inventory.items) * 1000) / 1000 : 0),
    [inventory.maxWeight, inventory.items]
  );
  const almostFull = !!inventory.maxWeight && weight / inventory.maxWeight >= 0.9;

  const pickedInventory = !picked ? null : picked.inventory === left.type ? left : picked.inventory === right.type ? right : null;
  const pickedSlot = pickedInventory?.items[picked!.slot - 1];
  const item = pickedSlot && isSlotWithItem(pickedSlot) ? (pickedSlot as SlotWithItem) : null;
  const fromPlayer = !!item && pickedInventory === left;
  const ground = right.type === 'newdrop' || right.type === 'drop';

  const canTake =
    !!item && !fromPlayer && TAKE_ONLY.has(right.type) && canPurchaseItem(item, { type: right.type, groups: right.groups }) && canCraftItem(item, right.type);
  const canMove = !!item && hasRight && !TAKE_ONLY.has(right.type);

  const source = (): DragSource => ({ inventory: pickedInventory!.type, item: { name: item!.name, slot: item!.slot } }) as DragSource;
  const use = () => item && fromPlayer && onUse(item);
  const give = () => item && fromPlayer && onGive(item);
  const move = () => item && canMove && onDrop({ item, inventory: pickedInventory!.type });
  const take = () => item && canTake && takeOut(source());

  // E uses (in a shop buys, on a bench crafts), G gives, F moves to the other side; X puts it on the ground.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement)?.tagName === 'INPUT' || event.repeat) return;
      const key = event.key.toLowerCase();
      if (key === 'e') canTake ? take() : use();
      else if (key === 'g') give();
      else if (key === 'f' || (key === 'x' && ground && fromPlayer)) move();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const facts: string[] = [];
  if (item) {
    const text = String(item.metadata?.description || Items[item.name]?.description || '').replace(/[*_`#]/g, '').split('\n')[0].trim();
    if (text) facts.push(text.replace(/\.$/, ''));
    if (item.durability !== undefined) facts.push(`${Math.round(item.durability)}% állapot`);
    if (item.weight) facts.push(formatWeight(item.weight));
    // What the details bubble says in the other style (there is no bubble here: it covered the neighbours).
    if (item.metadata?.serial) facts.push(`Sorozatszám: ${item.metadata.serial}`);
    if (item.metadata?.ammo !== undefined) facts.push(`${item.metadata.ammo} lőszer benne`);
    for (const extra of additional) if (item.metadata?.[extra.metadata]) facts.push(`${extra.value}: ${item.metadata[extra.metadata]}`);
  }
  const place = side === 'left'
    ? [left.label, left.id !== '' && `ID ${left.id}`]
    : [rightText.subtitle, rightText.plate];

  return (
    <div className="shelf-screen">
      <div className="shelf-column">
        <div className="shelf-tabs">
          <Tab inventory={left} name="Zsebek" active={inventory === left} onPick={() => setSide('left')} />
          {hasRight && <Tab inventory={right} name={rightText.title} active={inventory !== left} onPick={() => setSide('right')} />}
        </div>
        <div className="shelf-line shelf-weight num">
          {place.filter(Boolean).join(' · ')}
          {!!inventory.maxWeight && (
            <span className={almostFull ? 'full' : ''}>
              {formatKg(weight)} / {formatKg(inventory.maxWeight)} kg
              {almostFull && ' · majdnem tele'}
            </span>
          )}
        </div>

        <Shelves inventory={inventory} />

        <h1 className="shelf-name">{item ? itemLabel(item) : '\u00a0'}</h1>
        <div className="shelf-line num">{item ? facts.join(' · ') || '\u00a0' : inventory.items.some((slot) => isSlotWithItem(slot)) ? 'Mutass egy tárgyra, vagy húzd át a másik fülre' : '\u00a0'}</div>
        <div className="shelf-actions">
          {fromPlayer && <Key k="E" onClick={use}>Használat</Key>}
          {canTake && <Key k="E" onClick={take}>{right.type === InventoryType.SHOP ? 'Vásárlás' : 'Elkészítés'}</Key>}
          {fromPlayer && <Key k="G" onClick={give}>Átadás</Key>}
          {canMove && <Key k={fromPlayer && ground ? 'X' : 'F'} onClick={move}>{fromPlayer ? (ground ? 'Eldobás' : 'Áttevés') : 'Zsebbe'}</Key>}
          <label className="shelf-amount">
            <span>Mennyiség</span>
            <input
              className="num"
              inputMode="numeric"
              value={itemAmount > 0 ? itemAmount.toLocaleString('hu-HU') : ''}
              placeholder={TAKE_ONLY.has(right.type) && !fromPlayer ? '1' : 'mind'}
              onChange={(event) => dispatch(setItemAmount(parseInt(event.target.value.replace(/\D/g, ''), 10) || 0))}
            />
          </label>
        </div>
      </div>
      <button className="shelf-key shelf-close" onClick={() => fetchNui('exit')}>
        <span className="shelf-cap">Esc</span>
        Bezárás
      </button>
    </div>
  );
};

// Forget the selection when the inventory closes, so the next opening starts clean.
export function clearLebegoSelection() {
  selection.set(null);
}

export default LebegoInventory;
