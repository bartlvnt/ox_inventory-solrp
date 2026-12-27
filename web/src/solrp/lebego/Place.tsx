// One place of the "Lebegő" inventory (rp-szerver design/DESIGN.md 11.5), drawn inside InventorySlot.tsx:
//   cell   a tile of a grid: the picture, its name in one line or two, how many
//   bar    a quick button: its number, the picture, how many
//   wide   a row, for the few things somebody has on them: the picture, the name, what it is
//   rack   it stands on the shelf of a store, with how many there are
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { getItemUrl, isSlotWithItem } from '../../helpers';
import type { Slot, SlotWithItem } from '../../typings';
import { Icon, Key } from '../design/menu/Menu';
import { formatCount, formatMoney, formatWeight, isMoneyItem } from '../format';
import { smallUrl } from '../pictures';
import { stand } from '../design/shelf/ground';
import { whyNot } from './why';
import { itemLabel } from './ShelfItem';

export type Look = 'cell' | 'wide' | 'bar' | 'rack';

export function Picture({ item, large, landed, named }: { item: string | SlotWithItem; large?: boolean; landed?: number; /** Where no name stands beside it: the box says it. */ named?: boolean }) {
  const url = large ? getItemUrl(item) : smallUrl(item);
  const [missing, setMissing] = useState('');
  // No picture for this item: a plain box, not a broken image.
  if (!url || missing === url) return <span className={`jm-picture inv-nothing${named ? ' named' : ''}`}><Icon name="box" />{named && typeof item !== 'string' && <span>{itemLabel(item)}</span>}</span>;
  const number = typeof item !== 'string' && item.name === 'sorszam' ? Number(item.metadata?.number) : NaN;
  if (Number.isFinite(number)) return <Ticket url={url} number={number} onError={() => setMissing(url)} />;
  return <img key={landed} className={`jm-picture${landed ? ' jm-pop' : ''}`} src={url} alt="" draggable={false} onError={() => setMissing(url)} />;
}

/** The number of the queue (szn_start): the drawing is empty, whose it is stands on it. */
function Ticket({ url, number, onError }: { url: string; number: number; onError: () => void }) {
  return (
    <svg className="jm-picture inv-ticket" viewBox="76 25 359 462" aria-hidden="true">
      <image href={url} width="512" height="512" onError={onError} />
      <g transform="translate(76 25) rotate(-6.500 180 231)"><text className="on-band" x="172" y="122">Sorszám</text><text className="number" x="186" y="330">{number}</text><text className="window" x="180" y="398">2. ablak</text></g>
    </svg>
  );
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

/** On a shelf the drawing itself stands on the board, not the empty strip below it. */
function Standing({ item }: { item: SlotWithItem }) {
  const box = useRef<HTMLSpanElement>(null), url = smallUrl(item);
  useEffect(() => stand(box.current, url), [url]);
  return <span className="inv-stands" ref={box}><Picture item={item} named /></span>;
}

/** The card of a person says whose it is; anything else says how heavy it is. */
function noteOf(item: SlotWithItem) {
  if (isMoneyItem(item.name)) return item.name === 'black_money' ? 'piszkos pénz' : 'készpénz';
  const { firstname, lastname } = item.metadata ?? {};
  if (typeof firstname === 'string' && typeof lastname === 'string') return `${firstname} ${lastname}`;
  return [item.count > 1 && `${formatCount(item.count)} darab`, item.weight && formatWeight(item.weight)].filter(Boolean).join(', ');
}

export function Place({ item, look, from, hotkey, landed }: { item: Slot; look: Look; from: string; hotkey: boolean; landed: number }) {
  const [two, setTwo] = useState(false);
  const number = hotkey && <Key>{item.slot}</Key>;
  if (!isSlotWithItem(item)) return <>{number}</>;
  const shop = from === 'shop';
  const why = whyNot(item, from);
  const wear = !shop && item.durability !== undefined && item.durability < 100 ? <Wear percent={item.durability} /> : null;
  const money = isMoneyItem(item.name);
  const count = shop ? null : item.count > 1 && !money ? <b className="inv-count">{formatCount(item.count)}</b> : null;
  const sum = formatMoney(item.count ?? 0);

  if (look === 'wide') {
    return (
      <>
        <Picture item={item} landed={landed} />
        <span className="inv-what"><b className="jm-title">{money ? sum : itemLabel(item)}</b><span>{noteOf(item)}</span></span>
        <Key>E</Key>
        {wear}
      </>
    );
  }
  if (look === 'rack') return <><Standing item={item} />{<b className={`inv-count${money ? ' sum' : ''}`}>{money ? sum : formatCount(item.count)}</b>}{wear}</>;
  if (look === 'bar') return <>{number}<Picture item={item} landed={landed} named />{money ? <b className="inv-count">{sum}</b> : count}{wear}</>;
  return (
    <>
      {number}
      {why ? <span className="jm-chip why"><Icon name="lock" />{why}</span> : shop ? <span className="jm-chip"><Price item={item} /></span> : item.name === 'black_money' ? <span className="jm-chip">piszkos</span> : count}
      <span className={`inv-picture${two ? ' small' : ''}`}><Picture item={item} landed={landed} /></span>
      <Name text={money && !shop ? sum : itemLabel(item)} onTwo={setTwo} />
      {wear}
    </>
  );
}
