// One place of the glass inventory (rp-szerver design/DESIGN.md 10.7): the picture, the name under it (one line or two), the
// count, money or price on a small dark plate in the corner, the hotkey in the other one, and the wear line
// at the bottom when it is not 100%. An empty place is only its faint tile (and its hotkey).
import React, { useLayoutEffect, useRef, useState } from 'react';
import WeightBar from '../../components/utils/WeightBar';
import { getItemUrl, isSlotWithItem } from '../../helpers';
import type { Slot } from '../../typings';
import { stand } from '../design/shelf/ground';
import { formatCount, formatMoney, isMoneyItem } from '../format';
import { itemLabel } from './ShelfItem';

export function GlassPicture({ url, small, money }: { url?: string; small?: boolean; money?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [missing, setMissing] = useState(false);
  useLayoutEffect(() => {
    setMissing(false);
    stand(ref.current, url);
  }, [url, small]);
  return (
    <div className={`shelf-item ${small ? 'small' : ''} ${money ? 'money' : ''}`} ref={ref}>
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

/** One line; a longer name takes two (`onTwo`), and the picture above it gets a little smaller. */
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
  return (
    <span className="glass-name" ref={ref}>
      {text}
    </span>
  );
}

export function GlassItem({ item, shop, hotkey }: { item: Slot; shop: boolean; hotkey: boolean }) {
  const filled = isSlotWithItem(item);
  const [two, setTwo] = useState(false);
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
          <GlassPicture url={getItemUrl(item)} small={two} money={!shop && isMoneyItem(item.name)} />
          <Name text={itemLabel(item)} onTwo={setTwo} />
          {wear !== null && <WeightBar percent={wear} durability />}
        </>
      )}
    </>
  );
}
