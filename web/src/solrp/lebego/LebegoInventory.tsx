// SolRP "Lebegő" inventory, in the look of the Játékmenü (rp-szerver design/DESIGN.md 11.5, kit: design/menu). One solid window:
// the character on the left (if there is one), your pockets in the middle, the other inventory on the right or the ground
// to drop things on, the hotbar along the bottom. On top the chosen thing on a large card, with what it is and what can be
// done with it: that card is no place, the thing stays in its own at the same time.
// A workbench is no window but the bench itself: Bench.tsx.
// The places and their drag and drop are the ones of the plain layout (components/inventory/InventorySlot.tsx).
import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useDragLayer, useDrop } from 'react-dnd';
import { store, useAppDispatch, useAppSelector } from '../../store';
import { selectItemAmount, selectLeftInventory, selectRightInventory, setItemAmount } from '../../store/inventory';
import { DragSource, Inventory, InventoryType, Slot, SlotWithItem } from '../../typings';
import { findAvailableSlot, getTotalWeight, isSlotWithItem } from '../../helpers';
import { Items } from '../../store/items';
import { onBuy } from '../../dnd/onBuy';
import { onCraft } from '../../dnd/onCraft';
import { onDrop } from '../../dnd/onDrop';
import { onUse } from '../../dnd/onUse';
import { onGive } from '../../dnd/onGive';
import { fetchNui } from '../../utils/fetchNui';
import InventorySlot from '../../components/inventory/InventorySlot';
import { ui } from '../design/theme/theme';
import { Button, Card, Icon, Key, Progress, Screen, Stat, Turn, useFrame, useOrder, useRolling, useShake, Window } from '../design/menu/Menu';
import { kindOf } from '../design/menu/items';
import { useCharacter } from '../character';
import { ingredientStatus } from '../craft';
import { panelText } from '../panels';
import { formatCount, formatKg, formatMoney, formatWeight, isMoneyItem } from '../format';
import { pointing, selection, usePointing, useSelection } from '../selection';
import { useOverflowFade } from '../useOverflowFade';
import { play } from '../sounds';
import { Picture, Price, type Look, type Priced } from './Place';
import { itemLabel } from './ShelfItem';
import { whyNot } from './why';
import { Bench } from './Bench';

const HOTBAR = 5; // the first places of the pockets
const WIDE = 5;   // so many things at the most stand in wide rows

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

/** full: with the character. plain: without. flat: the large card lies over both columns (4:3). tabs: one inventory at a
 * time (4:3 with a large interface). Measured in px of the 1920x1080 sample at the player's interface size. */
function useLayout(character: boolean): 'full' | 'plain' | 'flat' | 'tabs' {
  const scale = useSyncExternalStore(ui.subscribe, ui.get).scale;
  const [ratio, setRatio] = useState(window.innerWidth / window.innerHeight);
  useEffect(() => {
    const onResize = () => setRatio(window.innerWidth / window.innerHeight);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  const width = (ratio * 1080) / scale;
  if (width < 1100) return 'tabs';
  if (ratio < 1.5) return 'flat';
  return character ? 'full' : 'plain';
}
const SIZES = { full: [1860, 1060], plain: [1560, 1060], flat: [1460, 1240], tabs: [1010, 1230] } as const;

const weightOf = (inventory: Inventory) => (inventory.maxWeight ? Math.floor(getTotalWeight(inventory.items) * 1000) / 1000 : 0);
const slotKey = (inventory: Inventory, slot: Slot) => `${inventory.type}-${inventory.id}-${slot.slot}`;

function Places({ inventory, slots, look, onTake }: { inventory: Inventory; slots: Slot[]; look: Look; onTake?: (item: SlotWithItem) => void }) {
  return slots.map((slot, i) => (
    <InventorySlot key={slotKey(inventory, slot)} look={look} rise={i < 24} item={slot} inventoryType={inventory.type} inventoryGroups={inventory.groups} inventoryId={inventory.id} onTake={onTake} />
  ));
}

/** A box of cards that scrolls by whole rows; the white frame slides in it from one chosen card to the next. */
function Shelf({ of, className, children }: { of: Inventory; className: string; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const chosen = useSelection();
  const more = useOverflowFade(box, [of.id, of.items.length, className]);
  const frame = useFrame(box, `${chosen?.inventory}${chosen?.slot}${className}${of.items.filter((slot) => isSlotWithItem(slot)).length}`);
  const below = more === 'fade-bottom' || more === 'fade-both';
  return (
    <div className="inv-shelf">
      <div className={`inv-scroll ${className}`} ref={box}>
        {children}
        <div className="jm-frame" ref={frame} />
      </div>
      <span className={`inv-more${below ? ' on' : ''}`}><Icon name="down" /></span>
    </div>
  );
}

/** The other inventory: wide rows for five things at the most, the grid of the pockets for more. */
function Other({ inventory, onTake, tabs }: { inventory: Inventory; onTake: (item: SlotWithItem) => void; tabs: boolean }) {
  const text = panelText(inventory, 'right');
  const weight = weightOf(inventory);
  const filled = inventory.items.filter((slot) => isSlotWithItem(slot));
  const wide = filled.length > 0 && filled.length <= WIDE && !tabs;
  const [{ isOver }, drop] = useDrop<DragSource, void, { isOver: boolean }>(
    () => ({
      accept: 'SLOT',
      collect: (monitor) => ({ isOver: monitor.isOver({ shallow: true }) && monitor.canDrop() }),
      canDrop: (source) => source.inventory === 'player' && !TAKE_ONLY.has(inventory.type),
      // Between two places or on the title: to the first place that takes it.
      drop: (source, monitor) => void (monitor.didDrop() || onDrop(source)),
    }),
    [inventory.type]
  );
  const part = inventory.maxWeight ? weight / inventory.maxWeight : 0;
  return (
    <section ref={(el) => void drop(el)} className={`inv-other${isOver ? ' over' : ''}`}>
      <header>
        <div className="inv-other-head">
          <h2 className="jm-title">{text.title}</h2>
          {!!inventory.maxWeight && <span className="jm-soft">{part >= 0.9 && 'Majdnem tele, '}{formatKg(weight)} / {formatKg(inventory.maxWeight)} kg</span>}
        </div>
        {text.plate || (!inventory.maxWeight && text.subtitle) ? <div className="jm-soft">{text.plate || text.subtitle}</div> : null}
        {!!inventory.maxWeight && <Progress value={part} tone={part >= 0.9 ? 'bad' : undefined} />}
      </header>
      <Shelf of={inventory} className={wide ? 'rows' : 'cards'}>
        {wide && <div className="inv-rows"><Places inventory={inventory} slots={filled} look="wide" onTake={onTake} /></div>}
        <div className="inv-cards"><Places inventory={inventory} slots={wide ? inventory.items.filter((slot) => !isSlotWithItem(slot)) : inventory.items} look="cell" /></div>
      </Shelf>
    </section>
  );
}

/** No other inventory: a place on the ground. It is always there, and stands out while something is dragged. */
function Ground() {
  const dragging = useDragLayer((monitor) => monitor.isDragging());
  const [{ isOver }, drop] = useDrop<DragSource, void, { isOver: boolean }>(() => ({
    accept: 'SLOT',
    collect: (monitor) => ({ isOver: monitor.isOver() }),
    drop: (source) => onDrop(source),
  }));
  return (
    <section ref={(el) => void drop(el)} className={`inv-ground${dragging ? ' up' : ''}${isOver ? ' over' : ''}`}>
      <Icon name="down" />
      <h2 className="jm-title">Földre</h2>
      <span className="jm-soft">Ide húzva leteszed</span>
    </section>
  );
}

/** Tabs instead of the second column on a narrow screen. A tab is a drop target too; held over it for a moment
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
    <button ref={(el) => void drop(el)} className={`${active ? 'on' : ''} ${isOver ? 'over' : ''}`} aria-pressed={active} onClick={onPick}>
      {name}
    </button>
  );
}

/** Money in the pockets, as its own card next to the chosen thing. A click chooses it in its place. */
function Money({ name, inventory }: { name: 'money' | 'black_money'; inventory: Inventory }) {
  const slot = inventory.items.find((one) => one.name === name && isSlotWithItem(one));
  const sum = useRolling(inventory.items.reduce((all, one) => (one.name === name ? all + (one.count ?? 0) : all), 0));
  return (
    <div className="inv-money" onClick={() => slot && selection.set({ inventory: inventory.type, slot: slot.slot })}>
      <Card kind="money" look="large">
        <Picture item={name} large />
        <span className="jm-tag">{name === 'money' ? 'Készpénz' : 'Piszkos pénz'}</span>
        <b className="jm-title">{formatMoney(Math.round(sum))}</b>
      </Card>
    </div>
  );
}

function Body({ layout }: { layout: 'full' | 'plain' | 'flat' | 'tabs' }) {
  const left = useAppSelector(selectLeftInventory);
  const right = useAppSelector(selectRightInventory);
  const isBusy = useAppSelector((state) => state.inventory.isBusy);
  const itemAmount = useAppSelector(selectItemAmount);
  const additional = useAppSelector((state) => state.inventory.additionalMetadata) as { metadata: string; value: string }[];
  const dispatch = useAppDispatch();
  const character = useCharacter();
  const chosen = useSelection();
  const pointed = usePointing();
  const [tab, setTab] = useState<'left' | 'right'>('left');
  const root = useRef<HTMLDivElement>(null);
  const [big, shake] = useShake<HTMLDivElement>();
  useOrder(root);

  // ox_inventory always sends a right inventory; an empty "new drop" is only the ground.
  const hasRight = !!right && right.type !== '' && right.id !== '';
  const alone = !hasRight || (right.type === 'newdrop' && !right.items.some((slot) => isSlotWithItem(slot)));
  const ground = right.type === 'newdrop' || right.type === 'drop';

  useEffect(() => {
    setTab(hasRight && right.type !== 'newdrop' ? 'right' : 'left');
  }, [right.id, right.type, hasRight]);

  // The large card and the keys: the item under the mouse, otherwise the chosen one.
  const find = (at: typeof chosen) => {
    const inventory = !at ? null : at.inventory === left.type ? left : at.inventory === right.type ? right : null;
    const slot = inventory?.items[at!.slot - 1];
    return inventory && slot && isSlotWithItem(slot) ? { inventory, item: slot as Priced } : null;
  };
  const picked = find(pointed) ?? find(chosen);
  const item = picked?.item ?? null;
  const fromPlayer = !!picked && picked.inventory === left;
  const takeOnly = TAKE_ONLY.has(right.type);
  const why = item && !fromPlayer ? whyNot(item, right.type) : '';
  const canMove = !!item && hasRight && !takeOnly;
  const free = item && fromPlayer ? left.items.find((slot) => slot.slot > HOTBAR && slot.name === undefined) ?? left.items.find((slot) => slot.name === undefined) : undefined;
  const canHalve = !!item && item.count > 1 && !!free;

  const use = () => item && fromPlayer && onUse(item);
  const give = () => item && fromPlayer && onGive(item);
  const move = () => item && canMove && onDrop({ item, inventory: picked!.inventory.type });
  const take = (one: SlotWithItem) => {
    if (!takeOnly) return onDrop({ item: one, inventory: right.type });
    if (whyNot(one, right.type)) { play('ui_error'); shake(); return; }
    takeOut({ inventory: right.type, item: { name: one.name, slot: one.slot } } as DragSource);
  };
  // Half of it to a free place of the pockets: the same move as a drag with Shift.
  const halve = () => {
    if (!item || !canHalve) return;
    const amount = store.getState().inventory.itemAmount;
    dispatch(setItemAmount(Math.floor(item.count / 2)));
    onDrop({ item, inventory: left.type }, { inventory: left.type, item: { slot: free!.slot } });
    dispatch(setItemAmount(amount));
  };

  // E uses (in a shop buys, on a bench crafts), G gives, F moves to the other side, X puts it on the ground, H halves it.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement)?.tagName === 'INPUT' || event.repeat || !item) return;
      const key = event.key.toLowerCase();
      if (key === 'e') fromPlayer ? use() : takeOnly && take(item);
      else if (key === 'g') give();
      else if (key === 'h') halve();
      else if (key === 'f' || (key === 'x' && ground && fromPlayer)) move();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // What it is, on the large card.
  const facts: string[] = [];
  let text = '', value: React.ReactNode = '';
  if (item) {
    const store_ = !fromPlayer && takeOnly;
    text = String(item.metadata?.description || Items[item.name]?.description || '').replace(/[*_`#]/g, '').split('\n')[0].trim();
    if (right.type === InventoryType.CRAFTING && !fromPlayer && item.ingredients) {
      const parts = Object.entries(item.ingredients).map(([name, need]) => ingredientStatus(name, need));
      text = `Kell hozzá: ${parts.map((part) => (part.need >= 1 ? `${part.label} ${formatCount(part.have)}/${formatCount(part.need)}` : part.label)).join(', ')}.${parts.some((part) => !part.ok) ? ` Hiányzik: ${parts.filter((part) => !part.ok).map((part) => part.label).join(', ')}.` : ''}`;
    }
    const wear = item.durability !== undefined && !store_ ? `${Math.round(item.durability)}%` : '';
    if (store_) value = right.type === InventoryType.SHOP ? <Price item={item} /> : why ? 'Hiányos' : 'Elkészíthető';
    else value = isMoneyItem(item.name) ? formatMoney(item.count) : wear || <>{formatCount(item.count)} <small>db</small></>;
    if (wear) facts.push(`${formatCount(item.count)} darab`);
    if (item.weight) facts.push(formatWeight(item.weight));
    if (wear) facts.push('állapot');
    if (wear) facts.unshift(facts.pop()!); // "állapot, 2 darab, 2,4 kg": what the large number is comes first
    if (item.metadata?.ammo !== undefined) facts.push(`${item.metadata.ammo} lőszer benne`);
    if (item.metadata?.serial) facts.push(`sorozatszám: ${item.metadata.serial}`);
    for (const extra of additional) if (item.metadata?.[extra.metadata]) facts.push(`${extra.value}: ${item.metadata[extra.metadata]}`);
    if (store_ && item.currency === 'black_money') facts.unshift('piszkos pénzért');
    if (why === 'Elfogyott') facts.unshift('Elfogyott');
    if (why === 'Rang kell') facts.unshift('Ehhez magasabb rang kell');
  }

  const weight = useRolling(weightOf(left));
  const part = left.maxWeight ? weightOf(left) / left.maxWeight : 0;
  const taken = useMemo(() => left.items.filter((slot) => isSlotWithItem(slot)).length, [left.items]);
  const cash = useMemo(() => left.items.reduce((sum, slot) => (slot.name === 'money' ? sum + (slot.count ?? 0) : sum), 0), [left.items]);
  const dirty = left.items.some((slot) => slot.name === 'black_money');
  const tabs = layout === 'tabs' && !alone;
  const showLeft = !tabs || tab === 'left';
  const pick = (next: 'left' | 'right') => {
    if (next !== tab) play(next === 'right' ? 'ui_tab_next' : 'ui_tab_prev');
    setTab(next);
  };

  const large = (
    <div className="inv-band">
      <div className={`inv-big${item ? '' : ' none'}${fromPlayer && canMove && canHalve ? ' long' : ''}`} ref={big}>
        <Card kind={item ? kindOf(item.name) : 'plain'} look="large">
          {item ? (
            <>
              <Picture item={item} large />
              <span className="jm-tag">{why && <Icon name="lock" />}{itemLabel(item)}</span>
              <div className="inv-what">
                <b className="jm-title">{value}</b>
                {text && <p>{text}</p>}
              </div>
              <div className="jm-soft">{facts.join(', ')}</div>
              <div className="inv-actions">
                {fromPlayer && <Button main k="E" onClick={use}>Használom</Button>}
                {!fromPlayer && takeOnly && <Button main k="E" disabled={!!why} onClick={() => take(item)}>{right.type === InventoryType.SHOP ? 'Megveszem' : 'Elkészítem'}</Button>}
                {!fromPlayer && canMove && <Button main k="F" onClick={move}>Elveszem</Button>}
                {fromPlayer && <Button k="G" onClick={give}>Átadom</Button>}
                {fromPlayer && canMove && <Button k={ground ? 'X' : 'F'} onClick={move}>{ground ? 'Eldobom' : 'Átteszem'}</Button>}
                {canHalve && <Button k="H" title="A felét egy üres rekeszbe teszem" onClick={halve}>Felezem</Button>}
                <input
                  className="inv-amount"
                  inputMode="numeric"
                  aria-label="Mennyiség"
                  title="Mennyiség"
                  value={itemAmount > 0 ? itemAmount.toLocaleString('hu-HU') : ''}
                  placeholder={takeOnly && !fromPlayer ? '1 db' : 'mind'}
                  onChange={(event) => dispatch(setItemAmount(parseInt(event.target.value.replace(/\D/g, ''), 10) || 0))}
                />
              </div>
            </>
          ) : (
            <p className="inv-help">Kattints egy tárgyra, vagy húzd át egy másik helyre.</p>
          )}
        </Card>
      </div>
      <div className="inv-purse">
        <Money name="money" inventory={left} />
        {dirty && <Money name="black_money" inventory={left} />}
      </div>
    </div>
  );

  return (
    <Window className={`inv ${layout}${isBusy ? ' busy' : ''}`}>
      <div ref={root} className="inv-in">
        <header className="inv-head">
          <div className="inv-who">
            <h1 className="jm-title">{left.label || 'Zsebek'}</h1>
            {left.id !== '' && <span className="jm-soft">ID {left.id}</span>}
          </div>
          <div className="inv-stats">
            <Stat sign={part >= 0.9 ? 'alert' : 'bag'} tone={part >= 0.9 ? 'bad' : 'warm'} value={<>{formatKg(Math.round(weight / 100) * 100)} / {formatKg(left.maxWeight ?? 0)} <small>kg</small></>} label={part >= 0.9 ? 'Majdnem tele' : 'Nálad lévő súly'} />
            <Stat sign="grid" value={`${taken} / ${left.slots}`} label="Betelt hely" />
          </div>
          <div className="inv-right">
            <Stat sign="cash" tone="ok" value={formatMoney(cash)} />
            <button type="button" aria-label="Bezárás" onClick={() => fetchNui('exit')}><Key>Esc</Key></button>
          </div>
        </header>

        {character.kind !== 'none' && layout === 'full' && (
          <div className="inv-figure">{character.kind === 'picture' && <img className="jm-figure" src={character.url} alt="" />}</div>
        )}
        {layout !== 'full' && layout !== 'plain' && large}
        {tabs && (
          <nav className="jm-tabs">
            <Tab inventory={left} name="Zsebek" active={tab === 'left'} onPick={() => pick('left')} />
            <Tab inventory={right} name={panelText(right, 'right').title} active={tab === 'right'} onPick={() => pick('right')} />
          </nav>
        )}
        <Turn at={tabs && tab === 'right' ? 1 : 0} className="inv-columns">
          {showLeft && (
            <section className="inv-own">
              {(layout === 'full' || layout === 'plain') && large}
              <Shelf of={left} className="cards"><div className="inv-cards"><Places inventory={left} slots={left.items.slice(HOTBAR)} look="cell" /></div></Shelf>
            </section>
          )}
          {!alone && (!tabs || tab === 'right') && <Other inventory={right} onTake={take} tabs={tabs} />}
          {alone && hasRight && layout !== 'tabs' && <Ground />}
        </Turn>
        <div className="jm-bar inv-hotbar"><Places inventory={left} slots={left.items.slice(0, HOTBAR)} look="bar" /></div>
      </div>
    </Window>
  );
}

const LebegoInventory: React.FC<{ open: boolean }> = ({ open }) => {
  const layout = useLayout(useCharacter().kind !== 'none');
  // While it closes, what was open stays: ox_inventory empties it a moment earlier.
  const kind = useAppSelector(selectRightInventory).type;
  const last = useRef(kind);
  if (open) last.current = kind;
  if (last.current === InventoryType.CRAFTING)
    return (
      <Screen open={open} onGone={clearLebegoSelection} size={[1920, 1080]} className="bench-screen">
        <Bench />
      </Screen>
    );
  return (
    <Screen open={open} onGone={clearLebegoSelection} size={[...SIZES[layout]]}>
      <Body layout={layout} />
    </Screen>
  );
};

// Forget the selection when the inventory closes, so the next opening starts clean.
export function clearLebegoSelection() {
  selection.set(null);
  pointing.set(null);
}

export default LebegoInventory;
