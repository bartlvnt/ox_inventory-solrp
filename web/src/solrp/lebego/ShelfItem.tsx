// One place of the hotbar over the game (TAB) in the SolRP "Lebegő" style: the picture, under it the hotkey, the
// count, the wear line and the name. The inventory itself: GlassItem.tsx.
import React, { useLayoutEffect, useRef } from 'react';
import WeightBar from '../../components/utils/WeightBar';
import { getItemUrl, isSlotWithItem } from '../../helpers';
import { Items } from '../../store/items';
import type { Slot } from '../../typings';
import { stand } from '../design/shelf/ground';
import { formatCount, formatMoney, isMoneyItem } from '../format';

export const itemLabel = (item: { name: string; metadata?: Slot['metadata'] }): string =>
  item.metadata?.label || Items[item.name]?.label || item.name;

function Picture({ url }: { url?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => stand(ref.current, url), [url]);
  return (
    <div className="shelf-item" ref={ref}>
      <img src={url} alt="" draggable={false} />
    </div>
  );
}

export function ShelfItem({ item }: { item: Slot }) {
  const filled = isSlotWithItem(item);
  return (
    <>
      {filled && <Picture url={getItemUrl(item)} />}
      {filled && item.durability !== undefined && item.durability < 100 && <WeightBar percent={item.durability} durability />}
      <div className="shelf-under">
        <span className="shelf-cap">{item.slot}</span>
        {filled && (item.count > 1 || isMoneyItem(item.name)) && (
          <span className="shelf-count num">{isMoneyItem(item.name) ? formatMoney(item.count) : `×${formatCount(item.count)}`}</span>
        )}
      </div>
      {filled && <div className="shelf-hover">{itemLabel(item)}</div>}
    </>
  );
}
