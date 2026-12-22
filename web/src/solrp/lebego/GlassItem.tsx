// One place of the glass inventory (rp-szerver design/DESIGN.md 10.7): the picture, the name under it, the
// count, money or price on a small dark plate in the corner, the hotkey in the other one, and the wear line
// at the bottom when it is not 100%. An empty place is only its faint tile (and its hotkey).
import React, { useLayoutEffect, useRef, useState } from 'react';
import WeightBar from '../../components/utils/WeightBar';
import { getItemUrl, isSlotWithItem } from '../../helpers';
import type { Slot } from '../../typings';
import { stand } from '../design/shelf/ground';
import { formatCount, formatMoney, isMoneyItem } from '../format';
import { itemLabel } from './ShelfItem';

export function GlassPicture({ url }: { url?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [missing, setMissing] = useState(false);
  useLayoutEffect(() => {
    setMissing(false);
    stand(ref.current, url);
  }, [url]);
  return (
    <div className="shelf-item" ref={ref}>
      {missing ? (
        // No picture for this item: a plain box, not a broken image.
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8" />
        </svg>
      ) : (
        <img src={url} alt="" draggable={false} onError={() => setMissing(true)} />
      )}
    </div>
  );
}

function Price({ item }: { item: Slot & { price?: number; currency?: string } }) {
  if (item.count === 0) return <span className="glass-chip">Elfogyott</span>;
  if (!item.price) return null;
  if (item.currency && item.currency !== 'money' && item.currency !== 'black_money') {
    return (
      <span className="glass-chip num">
        <img src={getItemUrl(item.currency)} alt="" />
        {formatCount(item.price)}
      </span>
    );
  }
  return <span className={`glass-chip num ${item.currency === 'black_money' ? 'dirty' : ''}`}>{formatMoney(item.price)}</span>;
}

export function GlassItem({ item, shop, hotkey }: { item: Slot; shop: boolean; hotkey: boolean }) {
  const filled = isSlotWithItem(item);
  const wear = !shop && filled && item.durability !== undefined && item.durability < 100 ? item.durability : null;
  return (
    <>
      {hotkey && <span className="glass-chip glass-hotkey num">{item.slot}</span>}
      {filled && (
        <>
          {shop ? (
            <Price item={item} />
          ) : (
            (item.count > 1 || isMoneyItem(item.name)) && (
              <span className="glass-chip num">{isMoneyItem(item.name) ? formatMoney(item.count) : `×${formatCount(item.count)}`}</span>
            )
          )}
          <GlassPicture url={getItemUrl(item)} />
          <span className="glass-name">{itemLabel(item)}</span>
          {wear !== null && <WeightBar percent={wear} durability />}
        </>
      )}
    </>
  );
}
