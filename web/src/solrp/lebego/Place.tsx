// One place of the "Lebegő" inventory (rp-szerver design/DESIGN.md 11.5), drawn inside InventorySlot.tsx:
//   cell   a card of the grid: the color of the item's kind, the picture, its name in one line or two
//   wide   a row of the other inventory while it holds five things at the most
//   bar    a place of the hotbar along the bottom: number, picture, name
import React, { useLayoutEffect, useRef, useState } from 'react';
import { getItemUrl, isSlotWithItem } from '../../helpers';
import type { Slot, SlotWithItem } from '../../typings';
import { Icon } from '../design/menu/Menu';
import { formatCount, formatMoney, formatWeight, isMoneyItem } from '../format';
import { smallUrl } from '../pictures';
import { whyNot } from './why';
import { itemLabel } from './ShelfItem';

export type Look = 'cell' | 'wide' | 'bar';

export function Picture({ item, large, landed }: { item: string | SlotWithItem; large?: boolean; landed?: number }) {
  const url = large ? getItemUrl(item) : smallUrl(item);
  const [missing, setMissing] = useState('');
  // No picture for this item: a plain box, not a broken image.
  if (!url || missing === url) return <span className="jm-picture inv-nothing"><Icon name="box" /></span>;
  return <img key={landed} className={`jm-picture${landed ? ' jm-pop' : ''}`} src={url} alt="" draggable={false} onError={() => setMissing(url)} />;
}

export type Priced = SlotWithItem & { price?: number; currency?: string };
export function Price({ item }: { item: Priced }) {
  if (!item.price) return null;
  if (!item.currency || item.currency === 'money') return <>{formatMoney(item.price)}</>;
  // Not for cash: the picture of what it costs stands before the number.
  return <><img className="inv-currency" src={smallUrl(item.currency)} alt="" />{item.currency === 'black_money' ? formatMoney(item.price) : formatCount(item.price)}</>;
}

/** One line; a longer name takes two (`onTwo`), and the picture above it gets a little smaller. Never cut. */
function Name({ text, onTwo }: { text: string; onTwo: (two: boolean) => void }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const measure = () => {
      const el = ref.current;
      if (!el) return;
      el.classList.remove('two');
      const two = el.scrollWidth > el.clientWidth;
      el.classList.toggle('two', two);
      onTwo(two);
    };
    measure();
    // The font comes from the style sheet: until it is in, every width is a guess.
    document.fonts.ready.then(measure);
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [text, onTwo]);
  return <span className="inv-name" ref={ref}>{text}</span>;
}

const Wear = ({ percent }: { percent: number }) => <span className={`inv-wear${percent < 25 ? ' low' : ''}`}><i style={{ transform: `scaleX(${percent / 100})` }} /></span>;

export function Place({ item, look, from, hotkey, landed, onTake }: { item: Slot; look: Look; from: string; hotkey: boolean; landed: number; onTake: () => void }) {
  const [two, setTwo] = useState(false);
  const number = hotkey && <b className="inv-number">{item.slot}</b>;
  if (!isSlotWithItem(item)) return <>{number}</>;
  const takeOnly = from === 'shop' || from === 'crafting';
  const why = whyNot(item, from);
  const wear = !takeOnly && item.durability !== undefined && item.durability < 100 ? item.durability : null;
  const money = isMoneyItem(item.name);
  const count = takeOnly ? null : money ? formatMoney(item.count) : item.count > 1 ? `×${formatCount(item.count)}` : null;

  if (look === 'wide') {
    return (
      <>
        <Picture item={item} landed={landed} />
        <span className="inv-small">
          {why ? <><Icon name="lock" />{why}</> : from === 'shop' ? <Price item={item} /> : from === 'crafting' ? 'Elkészíthető' : money ? formatMoney(item.count) : `${formatCount(item.count)} darab${item.weight ? `, ${formatWeight(item.weight)}` : ''}`}
        </span>
        <span className="jm-title inv-title">{itemLabel(item)}</span>
        {!why && <button type="button" className="inv-take" aria-label="Zsebbe" onMouseDown={(event) => event.stopPropagation()} onClick={(event) => { event.stopPropagation(); onTake(); }}><Icon name="left" /></button>}
        {wear !== null && <Wear percent={wear} />}
      </>
    );
  }
  if (look === 'bar') {
    const long = itemLabel(item).length > 24 ? ' long' : '';
    return (
      <>
        {number}
        <span className={`inv-picture${long}`}><Picture item={item} landed={landed} />{count && <span className="jm-chip">{count}</span>}</span>
        <span className={`inv-bar-name${long}`}>{itemLabel(item)}</span>
        {wear !== null && <Wear percent={wear} />}
      </>
    );
  }
  return (
    <>
      {why ? <span className="jm-chip why"><Icon name="lock" />{why}</span> : from === 'shop' ? <span className="jm-chip"><Price item={item} /></span> : count && <span className="jm-chip">{count}</span>}
      <span className={`inv-picture${two ? ' small' : ''}${count && money ? ' money' : ''}`}><Picture item={item} landed={landed} /></span>
      <Name text={itemLabel(item)} onTwo={setTwo} />
      {wear !== null && <Wear percent={wear} />}
    </>
  );
}
