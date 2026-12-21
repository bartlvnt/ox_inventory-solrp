import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Inventory } from '../../typings';
import WeightBar from '../utils/WeightBar';
import InventorySlot from './InventorySlot';
import { getTotalWeight } from '../../helpers';
import { useAppSelector } from '../../store';
import { useIntersection } from '../../hooks/useIntersection';
import { panelText } from '../../solrp/panels';
import { formatKg } from '../../solrp/format';
import { useOverflowFade } from '../../solrp/useOverflowFade';

const PAGE_SIZE = 30;

// SolRP: `side` tells the player's own card (left) from the other one (right); the titles are
// in solrp/panels.ts.
const InventoryGrid: React.FC<{ inventory: Inventory; side: 'left' | 'right' }> = ({ inventory, side }) => {
  const weight = useMemo(
    () => (inventory.maxWeight !== undefined ? Math.floor(getTotalWeight(inventory.items) * 1000) / 1000 : 0),
    [inventory.maxWeight, inventory.items]
  );
  const [page, setPage] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const { ref, entry } = useIntersection({ threshold: 0.5 });
  const isBusy = useAppSelector((state) => state.inventory.isBusy);
  const fade = useOverflowFade(containerRef, [inventory.items.length, inventory.id, page]);

  useEffect(() => {
    if (entry && entry.isIntersecting) {
      setPage((prev) => ++prev);
    }
  }, [entry]);

  const text = panelText(inventory, side);

  return (
    <section className="inventory-grid-wrapper" style={{ pointerEvents: isBusy ? 'none' : 'auto' }}>
      <div className="inventory-grid-header-wrapper">
        <span className="inventory-grid-title">
          {text.title}
          {text.accent && <span className="accent-text">{text.accent}</span>}
        </span>
        {!!inventory.maxWeight && (
          <span className="inventory-grid-weight">
            {formatKg(weight)} / {formatKg(inventory.maxWeight)} kg
          </span>
        )}
      </div>
      {/* Always one line, so the two cards keep the same height. */}
      <div className="inventory-grid-subtitle">
        {text.subtitle}
        {text.subtitle && text.plate && ' · '}
        {text.plate && <span className="plate">{text.plate}</span>}
        {!text.subtitle && !text.plate && '\u00a0'}
      </div>
      {inventory.maxWeight ? (
        <WeightBar percent={(weight / inventory.maxWeight) * 100} />
      ) : (
        <div className="weight-bar-spacer" />
      )}
      <div className={`inventory-grid-container ${fade}`} ref={containerRef}>
        {inventory.items.slice(0, (page + 1) * PAGE_SIZE).map((item, index) => (
          <InventorySlot
            key={`${inventory.type}-${inventory.id}-${item.slot}`}
            item={item}
            ref={index === (page + 1) * PAGE_SIZE - 1 ? ref : null}
            inventoryType={inventory.type}
            inventoryGroups={inventory.groups}
            inventoryId={inventory.id}
          />
        ))}
      </div>
    </section>
  );
};

export default InventoryGrid;
