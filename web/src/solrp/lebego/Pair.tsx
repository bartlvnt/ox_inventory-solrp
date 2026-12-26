// A boot, a glove box, a bag, a bin or anything else that holds things (rp-szerver docs/uj-feluletek-5.md 23.): its name in large, and two equal sides
// under it, what is on you and what is in it, each with its own weight. A shop that ox_inventory itself opens stands in the same frame, with prices.
import React, { useRef } from 'react';
import { useDrop } from 'react-dnd';
import { InventoryType, type DragSource, type Inventory } from '../../typings';
import { isSlotWithItem } from '../../helpers';
import { onDrop } from '../../dnd/onDrop';
import { Icon, Key, useOrder } from '../design/menu/Menu';
import { formatWeight } from '../format';
import { panelText } from '../panels';
import { useScene } from '../scene';
import { aboutOf, Amount, Fit, Head, Load, Shelf, useBoard, useFacts, useKeys, type Board } from './board';
import { Picture, Price } from './Place';
import { itemLabel } from './ShelfItem';

/** Between two places or on the title: to the first place that takes it. */
export function Side({ of, name, children }: { of: Inventory; name: string; children: React.ReactNode }) {
  const own = of.type === 'player', takes = of.type !== InventoryType.SHOP;
  const [{ isOver }, drop] = useDrop<DragSource, void, { isOver: boolean }>(
    () => ({
      accept: 'SLOT',
      collect: (monitor) => ({ isOver: monitor.isOver({ shallow: true }) && monitor.canDrop() }),
      canDrop: (source) => takes && (source.inventory === 'player') !== own && source.inventory !== InventoryType.SHOP,
      drop: (source, monitor) => void (monitor.didDrop() || onDrop(source)),
    }),
    [own, takes]
  );
  return <section ref={(el) => void drop(el)} className={`${own ? 'inv-own' : 'inv-other'}${isOver ? ' over' : ''}`} aria-label={name}>{children}</section>;
}

/** What is chosen, in large: where nothing of the game stands in the picture. */
export function Shown({ board }: { board: Board }) {
  const { item, mine, shop } = board;
  const facts = useFacts(item, mine, shop);
  if (!item) return null;
  return (
    <div className="inv-shown" key={`${mine}${item.slot}${item.name}`}>
      <Picture item={item} large />
      <div><h2 className="jm-poster">{itemLabel(item)}</h2><p>{aboutOf(item)}</p><dl>{facts.slice(0, 4).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></div>
    </div>
  );
}

const SIGN: Record<string, string> = { trunk: 'Csomagtartó', glovebox: 'Kesztyűtartó', container: 'Táska', dumpster: 'Kuka', shop: 'Bolt', policeevidence: 'Bizonyítéktár' };

export function Pair() {
  const board = useBoard();
  const { left, right, item, mine, why, shop, looking, canMove, canHalve, give, move, halve } = board;
  const scene = useScene();
  const root = useRef<HTMLDivElement>(null);
  useOrder(root);
  useKeys(root, { e: () => move(), f: () => move(), g: give, h: halve });

  const text = panelText(right, 'right');
  const car = right.type === 'trunk' || right.type === 'glovebox';
  const name = car ? scene.car || text.title : text.title;
  const other = SIGN[right.type] ?? (car ? text.title : 'Benne');
  const verb = shop ? 'Megveszem' : mine ? 'Beteszem' : 'Kiveszem';
  const empty = !right.items.some((slot) => isSlotWithItem(slot));
  return (
    <div ref={root} className={`inv film pair${scene.on === 'car' ? ' seen' : ''}`}>
      {scene.on === 'car' && scene.picture && <span className="inv-car"><img src={scene.picture} alt="" /></span>}
      <i className="inv-shade" />
      <Head place={SIGN[right.type] ?? 'Tároló'} exit={shop ? 'Bezárom' : 'Becsukom'} />
      <div className="inv-title">
        <Fit text={name} sizes={[112, 92, 76, 60, 48]} lines={2} />
        <p>{text.plate && <span className="inv-plate">{text.plate}</span>}{shop ? <>Amit megveszel, rögtön nálad van.</> : looking ? 'Csak megnézheted.' : <>Húzd át, vagy <Key>E</Key> és máris a másik oldalon van.</>}</p>
      </div>
      {scene.on !== 'car' && <Shown board={board} />}
      <Side of={left} name="Nálad">
        <header><h2 className="jm-title">Nálad</h2><Load of={left} /></header>
        <Shelf of={left} />
      </Side>
      <Side of={right} name={other}>
        <header><h2 className="jm-title">{shop ? 'Az áru' : other}</h2><Load of={right} /></header>
        <Shelf of={right} />
        {empty && <p className="inv-none">Üres. Húzd ide, amit beletennél.</p>}
      </Side>
      <footer className="inv-foot">
        <span className="inv-hints">{!shop && !looking && <><Key>Shift</Key>húzva csak a felét<Key>Ctrl</Key>kattintva egyből át</>}</span>
        {item && (canMove || mine) && (
          <span className="inv-do">
            <span><b>{itemLabel(item)}</b>{why ? <em><Icon name="lock" />{why}</em> : shop && !mine ? <>, <Price item={item} /></> : item.weight ? `, ${formatWeight(item.weight)}` : ''}</span>
            {(item.count > 1 || (shop && !mine)) && <Amount board={board} />}
            {canHalve && mine && <button type="button" onClick={halve}><Key>H</Key>Felezem</button>}
            {mine && <button type="button" onClick={give}><Key>G</Key>Átadom</button>}
            {canMove && <button type="button" className="main" disabled={!!why} onClick={() => move()}><Key>E</Key>{verb}</button>}
          </span>
        )}
      </footer>
    </div>
  );
}
