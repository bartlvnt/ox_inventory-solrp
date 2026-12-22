// SolRP "Lebegő" inventory: sheets of glass over the game, which the game itself blurs while the inventory is
// open (client.lua Utils.blurIn; rp-szerver design/DESIGN.md 10.7). Your pockets on the left, the other
// inventory on the right; alone, the pockets stand in the middle, and a place to drop things on the ground comes up
// while something is being dragged. The bar under them: the chosen item, what it is, what the keys do.
// The slots and their drag and drop are the ones of the plain layout (components/inventory/InventorySlot.tsx).
import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useDragLayer, useDrop } from 'react-dnd';
import { store, useAppDispatch, useAppSelector } from '../../store';
import { selectItemAmount, selectLeftInventory, selectRightInventory, setItemAmount } from '../../store/inventory';
import { DragSource, Inventory, InventoryType, SlotWithItem } from '../../typings';
import { canCraftItem, canPurchaseItem, findAvailableSlot, getItemUrl, getTotalWeight, isSlotWithItem } from '../../helpers';
import { Items } from '../../store/items';
import { onBuy } from '../../dnd/onBuy';
import { onCraft } from '../../dnd/onCraft';
import { onDrop } from '../../dnd/onDrop';
import { onUse } from '../../dnd/onUse';
import { onGive } from '../../dnd/onGive';
import { fetchNui } from '../../utils/fetchNui';
import InventorySlot from '../../components/inventory/InventorySlot';
import { ui } from '../design/theme/theme';
import { ingredientStatus } from '../craft';
import { panelText } from '../panels';
import { formatCount, formatKg, formatMoney, formatWeight, isMoneyItem } from '../format';
import { pointing, selection, usePointing, useSelection } from '../selection';
import { useOverflowFade } from '../useOverflowFade';
import { GlassPicture } from './GlassItem';
import { itemLabel } from './ShelfItem';

const HOTBAR = 5; // the first row of the pockets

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

/** Two sheets need about 930 reference pixels of width; below that (4:3 with a big interface) there are tabs. */
function useNarrow() {
  const scale = useSyncExternalStore(ui.subscribe, ui.get).scale;
  const [ratio, setRatio] = useState(window.innerWidth / window.innerHeight);
  useEffect(() => {
    const onResize = () => setRatio(window.innerWidth / window.innerHeight);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return (ratio * 900) / scale < 930;
}

function Weight({ inventory }: { inventory: Inventory }) {
  const weight = useMemo(
    () => (inventory.maxWeight ? Math.floor(getTotalWeight(inventory.items) * 1000) / 1000 : 0),
    [inventory.maxWeight, inventory.items]
  );
  if (!inventory.maxWeight) return null;
  const part = weight / inventory.maxWeight;
  return (
    <div className="glass-weight num">
      <span className={part >= 0.9 ? 'full' : ''}>
        {part >= 0.9 && 'Majdnem tele · '}
        <b>{formatKg(weight)}</b> / {formatKg(inventory.maxWeight)} kg
      </span>
      <span className="glass-meter">
        <i className={part >= 0.9 ? 'full' : ''} style={{ transform: `scaleX(${Math.min(1, part)})` }} />
      </span>
    </div>
  );
}

function Sheet({ inventory, own, title, sub, tabs }: { inventory: Inventory; own: boolean; title: string; sub: string; tabs?: React.ReactNode }) {
  const isBusy = useAppSelector((state) => state.inventory.isBusy);
  const box = useRef<HTMLDivElement>(null);
  const fade = useOverflowFade(box, [inventory.id, inventory.items.length]);
  const place = (slot: Inventory['items'][number]) => (
    <InventorySlot
      key={`${inventory.type}-${inventory.id}-${slot.slot}`}
      glass
      item={slot}
      inventoryType={inventory.type}
      inventoryGroups={inventory.groups}
      inventoryId={inventory.id}
    />
  );
  return (
    <section className={`glass glass-sheet ${fade.replace('fade', 'more')}`} style={{ pointerEvents: isBusy ? 'none' : 'auto' }}>
      <header className="glass-head">
        <div className="glass-heading">
          {tabs ?? <h1>{title}</h1>}
          <div className="glass-sub">{sub}</div>
        </div>
        <Weight inventory={inventory} />
      </header>
      {own && <div className="glass-grid hotbar">{inventory.items.slice(0, HOTBAR).map(place)}</div>}
      <div className={`glass-scroll ${own ? 'under' : ''}`} ref={box}>
        <div className="glass-grid">{(own ? inventory.items.slice(HOTBAR) : inventory.items).map(place)}</div>
      </div>
      <svg className="glass-more" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 9l7 7 7-7" />
      </svg>
    </section>
  );
}

/** Only while something is dragged out of the pockets and no other inventory is open. */
function Ground() {
  const dragged = useDragLayer((monitor) => (monitor.isDragging() ? (monitor.getItem() as DragSource | null) : null));
  const [{ isOver }, drop] = useDrop<DragSource, void, { isOver: boolean }>(() => ({
    accept: 'SLOT',
    collect: (monitor) => ({ isOver: monitor.isOver() }),
    drop: (source) => onDrop(source),
  }));
  const image = dragged?.image?.replace(/^url\(["']?|["']?\)$/g, '');
  return (
    <div ref={(el) => void drop(el)} className={`glass-ground ${dragged ? 'up' : ''} ${isOver ? 'over' : ''}`} aria-hidden={!dragged}>
      {image && <GlassPicture url={image} />}
      <h2>Földre</h2>
      <span>Ide ejtve eldobod</span>
    </div>
  );
}

/** Tabs instead of the second sheet on a narrow screen. A tab is a drop target too; held over it for a moment
 * it opens, so the item can be put on an exact place there. */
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
    <button ref={(el) => void drop(el)} className={`glass-tab ${active ? 'on' : ''} ${isOver ? 'over' : ''}`} aria-pressed={active} onClick={onPick}>
      {name}
    </button>
  );
}

function Key({ k, main, onClick, children }: { k: string; main?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button className={`glass-btn ${main ? 'main' : ''}`} onClick={onClick}>
      {children}
      <span className="glass-cap">{k}</span>
    </button>
  );
}

const LebegoInventory: React.FC = () => {
  const left = useAppSelector(selectLeftInventory);
  const right = useAppSelector(selectRightInventory);
  const itemAmount = useAppSelector(selectItemAmount);
  const additional = useAppSelector((state) => state.inventory.additionalMetadata) as { metadata: string; value: string }[];
  const dispatch = useAppDispatch();
  const chosen = useSelection();
  const pointed = usePointing();
  const narrow = useNarrow();
  const [tab, setTab] = useState<'left' | 'right'>('left');

  // ox_inventory always sends a right inventory; an empty "new drop" is only the ground.
  const hasRight = !!right && right.type !== '' && right.id !== '';
  const alone = !hasRight || (right.type === 'newdrop' && !right.items.some((slot) => isSlotWithItem(slot)));
  const rightText = panelText(right, 'right');
  const ground = right.type === 'newdrop' || right.type === 'drop';

  useEffect(() => {
    setTab(hasRight && right.type !== 'newdrop' ? 'right' : 'left');
  }, [right.id, right.type, hasRight]);

  // The bar and the keys: the item under the mouse, otherwise the chosen one.
  const find = (at: typeof chosen) => {
    const inventory = !at ? null : at.inventory === left.type ? left : at.inventory === right.type ? right : null;
    const slot = inventory?.items[at!.slot - 1];
    return inventory && slot && isSlotWithItem(slot) ? { inventory, item: slot as SlotWithItem } : null;
  };
  const picked = find(pointed) ?? find(chosen);
  const item = picked?.item ?? null;
  const fromPlayer = !!picked && picked.inventory === left;
  const takeOnly = TAKE_ONLY.has(right.type);
  const allowed = !!item && canPurchaseItem(item, { type: right.type, groups: right.groups }) && canCraftItem(item, right.type);
  const canTake = !!item && !fromPlayer && takeOnly && allowed;
  const canMove = !!item && hasRight && !takeOnly;

  const use = () => item && fromPlayer && onUse(item);
  const give = () => item && fromPlayer && onGive(item);
  const move = () => item && canMove && onDrop({ item, inventory: picked!.inventory.type });
  const take = () => item && canTake && takeOut({ inventory: picked!.inventory.type, item: { name: item.name, slot: item.slot } } as DragSource);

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

  // Everything the details bubble of the other style says is in the bar.
  const facts: string[] = [];
  let why = '';
  if (item) {
    const text = String(item.metadata?.description || Items[item.name]?.description || '').replace(/[*_`#]/g, '').split('\n')[0].trim();
    if (text) facts.push(text.replace(/\.$/, ''));
    if (right.type === InventoryType.CRAFTING && !fromPlayer && item.ingredients) {
      const parts = Object.entries(item.ingredients).map(([name, need]) => ingredientStatus(name, need));
      facts.push(`Kell hozzá: ${parts.map((part) => (part.need >= 1 ? `${part.label} ${formatCount(part.have)}/${formatCount(part.need)}` : part.label)).join(', ')}`);
      if (parts.some((part) => !part.ok)) why = `Hiányzik: ${parts.filter((part) => !part.ok).map((part) => part.label).join(', ')}`;
    }
    if (item.count > 1 && !isMoneyItem(item.name) && (fromPlayer || !takeOnly)) facts.push(`${formatCount(item.count)} db`);
    if (isMoneyItem(item.name) && item.count) facts.push(formatMoney(item.count));
    if (item.weight) facts.push(formatWeight(item.weight));
    if (item.durability !== undefined && (fromPlayer || !takeOnly)) facts.push(`${Math.round(item.durability)}% állapot`);
    if (item.metadata?.ammo !== undefined) facts.push(`${item.metadata.ammo} lőszer benne`);
    if (item.metadata?.serial) facts.push(`Sorozatszám: ${item.metadata.serial}`);
    for (const extra of additional) if (item.metadata?.[extra.metadata]) facts.push(`${extra.value}: ${item.metadata[extra.metadata]}`);
    if (!fromPlayer && right.type === InventoryType.SHOP && !allowed) why = item.count === 0 ? 'Elfogyott' : 'Ehhez magasabb rang kell';
  }

  const ownSub = [left.label, left.id !== '' && `ID ${left.id}`].filter(Boolean).join(' · ');
  const otherSub = rightText.plate || rightText.subtitle || '';
  const tabs = narrow && !alone && (
    <div className="glass-tabs">
      <Tab inventory={left} name="Zsebek" active={tab === 'left'} onPick={() => setTab('left')} />
      <Tab inventory={right} name={rightText.title} active={tab === 'right'} onPick={() => setTab('right')} />
    </div>
  );
  const showLeft = alone || !narrow || tab === 'left';
  const showRight = !alone && (!narrow || tab === 'right');

  return (
    <div className={`glass-screen ${alone ? 'alone' : ''} ${narrow ? 'narrow' : ''}`}>
      <button className="glass-close" onClick={() => fetchNui('exit')}>
        <span className="glass-cap">Esc</span>
        Bezárás
      </button>

      <div className="glass-sheets">
        {showLeft && <Sheet inventory={left} own title="Zsebek" sub={ownSub} tabs={tabs || undefined} />}
        {showRight && <Sheet inventory={right} own={false} title={rightText.title} sub={otherSub} tabs={tabs || undefined} />}
        {alone && hasRight && <Ground />}
      </div>

      <div className="glass glass-bar">
        {item ? (
          <>
            <GlassPicture url={getItemUrl(item)} />
            <div className="glass-about">
              <h2>{itemLabel(item)}</h2>
              <p className="num">
                {why && <strong>{why}. </strong>}
                {facts.join(' · ')}
              </p>
            </div>
          </>
        ) : (
          <p className="glass-help">Kattints egy tárgyra, vagy húzd át egy másik helyre.</p>
        )}
        <div className="glass-actions">
          {fromPlayer && <Key k="E" main onClick={use}>Használat</Key>}
          {canTake && <Key k="E" main onClick={take}>{right.type === InventoryType.SHOP ? 'Vásárlás' : 'Elkészítés'}</Key>}
          {fromPlayer && <Key k="G" onClick={give}>Átadás</Key>}
          {canMove && <Key k={fromPlayer && ground ? 'X' : 'F'} main={!fromPlayer} onClick={move}>{fromPlayer ? (ground ? 'Eldobás' : 'Áttevés') : 'Zsebbe'}</Key>}
          <label className="glass-amount">
            <span>Mennyiség</span>
            <input
              className="num"
              inputMode="numeric"
              value={itemAmount > 0 ? itemAmount.toLocaleString('hu-HU') : ''}
              placeholder={takeOnly && !fromPlayer ? '1' : 'mind'}
              onChange={(event) => dispatch(setItemAmount(parseInt(event.target.value.replace(/\D/g, ''), 10) || 0))}
            />
          </label>
        </div>
      </div>
    </div>
  );
};

// Forget the selection when the inventory closes, so the next opening starts clean.
export function clearLebegoSelection() {
  selection.set(null);
  pointing.set(null);
}

export default LebegoInventory;
