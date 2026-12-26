// A store (rp-szerver design/targyak/kepernyok/204.jpg): its things stand on a shelf, each in the place it has in the inventory, with how many there are.
// At the right the chosen one, how many of it, and the way out of the store or into it; below it what is on you.
import React, { useEffect, useRef, useState } from 'react';
import { isSlotWithItem } from '../../helpers';
import { Button, Icon, useOrder } from '../design/menu/Menu';
import { formatCount, formatMoney, isMoneyItem } from '../format';
import { panelText } from '../panels';
import { aboutOf, AmountField, Fit, Head, Load, loadText, Places, Shelf, useBoard, useFacts, useKeys } from './board';
import { Side } from './Pair';
import { itemLabel } from './ShelfItem';

export function Rack() {
  const board = useBoard(false); // how many is asked about the chosen thing: the mouse on its way must not change it
  const { left, right, item, mine, looking, canMove, amount, setAmount, give, move, halve } = board;
  const root = useRef<HTMLDivElement>(null), strip = useRef<HTMLDivElement>(null);
  const facts = useFacts(item, mine, false).filter(([label]) => label !== 'Darab' && label !== 'Súlya');
  const [more, setMore] = useState(false); // there is more in the pockets, to the right
  useOrder(root);
  // One at a time unless they say how many; "Mindet" is the whole of it. What was said is about this thing only.
  const count = item ? Math.min(amount || 1, item.count) : 1;
  const which = item && `${mine}${item.slot}`;
  useEffect(() => { setAmount(0); return () => { setAmount(0); }; }, [which]); // eslint-disable-line react-hooks/exhaustive-deps
  const step = (by: number) => item && setAmount(Math.max(1, Math.min(item.count, count + by)));
  useKeys(root, { e: () => move(count), f: () => move(item?.count), g: give, h: halve, '+': () => step(1), '-': () => step(-1) });
  useEffect(() => {
    // The wheel moves the pockets sideways.
    const el = strip.current;
    const onWheel = (event: WheelEvent) => { if (!event.deltaX) { event.preventDefault(); el!.scrollLeft += event.deltaY; } };
    const look = () => setMore(el!.scrollLeft + el!.clientWidth < el!.scrollWidth - 2);
    look();
    el?.addEventListener('scroll', look);
    el?.addEventListener('wheel', onWheel, { passive: false });
    return () => { el?.removeEventListener('wheel', onWheel); el?.removeEventListener('scroll', look); };
  }, []);

  const about = item ? aboutOf(item) : '';
  return (
    <div ref={root} className="inv film rack">
      <i className="inv-shade" />
      <Head place={panelText(right, 'right').title} exit="Bezárom" />
      <Side of={right} name="A polcon">
        <Shelf of={right} look="rack" />
        {!right.items.some((slot) => isSlotWithItem(slot)) && <p className="inv-none">Üres a polc. Húzd ide, amit beraknál.</p>}
      </Side>
      <Side of={left} name="Nálad">
        <header>Nálad<span>{loadText(left)}</span></header>
        <div className="inv-strip" ref={strip}><Places inventory={left} slots={left.items} look="cell" /></div>
        <span className={`inv-more side${more ? ' on' : ''}`}><Icon name="right" /></span>
      </Side>
      <aside className="inv-it">
        {item ? (
          <>
            <Fit text={itemLabel(item)} sizes={[88, 74, 62, 52, 44]} lines={3} />
            {about && <p>{about}</p>}
            <dl>
              <div><dt>{mine ? 'Van nálad' : 'Van a polcon'}</dt><dd>{isMoneyItem(item.name) ? formatMoney(item.count) : `${formatCount(item.count)} db`}</dd></div>
              {facts.slice(0, 3).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
              {right.maxWeight ? <div><dt>Raktár</dt><dd>{loadText(right)}</dd></div> : null}
            </dl>
            {looking && <footer><p>Csak megnézheted, mi van benne.</p></footer>}
            {!looking && <>
            <span className="inv-soft">Mennyit?</span>
            <div className="inv-big-many">
              <button type="button" aria-label="Kevesebb" disabled={count <= 1} onClick={() => step(-1)}><Icon name="minus" /></button>
              <AmountField value={count} empty="1" onChange={(value) => setAmount(Math.min(value, item.count))} />
              <button type="button" aria-label="Több" disabled={count >= item.count} onClick={() => step(1)}><Icon name="plus" /></button>
            </div>
            <footer>
              <Button main k="E" disabled={!canMove} onClick={() => move(count)}>{mine ? 'Beteszem' : 'Kiveszem'}</Button>
              <Button k="F" disabled={!canMove} onClick={() => move(item.count)}>Mindet</Button>
            </footer>
            </>}
          </>
        ) : <Load of={right} />}
      </aside>
    </div>
  );
}
