// SolRP "Polc" (rp-szerver design/DESIGN.md 10.6): what stands in one place of the shelf. No tile and no
// frame: the picture on the shelf, its reflection, and under the shelf the hotkey, "×3" or the price.
// An empty place shows only its hotkey; while an item is dragged, a faint mark (lebego.scss .shelf-free).
import React, { useLayoutEffect, useRef } from 'react';
import WeightBar from '../../components/utils/WeightBar';
import { getItemUrl, isSlotWithItem } from '../../helpers';
import { Items } from '../../store/items';
import type { Slot } from '../../typings';
import { stand } from '../design/shelf/ground';
import { formatCount, formatMoney, isMoneyItem } from '../format';

export const itemLabel = (item: { name: string; metadata?: Slot['metadata'] }): string =>
  item.metadata?.label || Items[item.name]?.label || item.name;

export function ShelfPicture({ url }: { url?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => stand(ref.current, url), [url]);
  return (
    <div className="shelf-item" ref={ref}>
      <img src={url} alt="" draggable={false} />
      <div className="shelf-mirror">
        <img src={url} alt="" draggable={false} />
      </div>
    </div>
  );
}

function Price({ item }: { item: Slot & { price?: number; currency?: string } }) {
  if (item.count === 0) return <span className="shelf-count">Elfogyott</span>;
  if (!item.price) return null;
  if (item.currency && item.currency !== 'money' && item.currency !== 'black_money') {
    return (
      <span className="shelf-count num">
        <img src={getItemUrl(item.currency)} alt="" />
        {formatCount(item.price)}
      </span>
    );
  }
  return <span className={`shelf-count num ${item.currency === 'black_money' ? 'dirty' : ''}`}>{formatMoney(item.price)}</span>;
}

export function ShelfItem({ item, shop, hotkey }: { item: Slot; shop: boolean; hotkey: boolean }) {
  const filled = isSlotWithItem(item);
  const wear = !shop && filled && item.durability !== undefined && item.durability < 100 ? item.durability : null;
  return (
    <>
      <span className="shelf-free" />
      {filled && <ShelfPicture url={getItemUrl(item)} />}
      {wear !== null && <WeightBar percent={wear} durability />}
      <div className="shelf-under">
        {hotkey && <span className="shelf-cap">{item.slot}</span>}
        {filled && shop && <Price item={item} />}
        {filled && !shop && (item.count > 1 || isMoneyItem(item.name)) && (
          <span className="shelf-count num">{isMoneyItem(item.name) ? formatMoney(item.count) : `×${formatCount(item.count)}`}</span>
        )}
      </div>
      {filled && <div className="shelf-hover">{itemLabel(item)}</div>}
    </>
  );
}
