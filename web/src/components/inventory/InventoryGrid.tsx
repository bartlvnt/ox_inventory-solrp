import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Inventory, InventoryType } from '../../typings';
import WeightBar from '../utils/WeightBar';
import InventorySlot from './InventorySlot';
import { getTotalWeight } from '../../helpers';
import { useAppSelector } from '../../store';
import { useIntersection } from '../../hooks/useIntersection';
import { AccentTitle } from '../../solrp/Title';
import { formatKg } from '../../solrp/format';
import { useOverflowFade } from '../../solrp/useOverflowFade';

const PAGE_SIZE = 30;

// SolRP: the card titles. The player's own inventory is "Zsebek" (its label is the character
// name, which the page header shows); every other inventory keeps the label Lua sends.
const cardTitle = (inventory: Inventory) =>
  inventory.type === InventoryType.PLAYER ? 'Zsebek' : inventory.label || '';

const cardSubtitle = (inventory: Inventory) =>
  inventory.type === InventoryType.PLAYER ? 'Húzd át a tárgyat a másik oldalra' : '';

const InventoryGrid: React.FC<{ inventory: Inventory }> = ({ inventory }) => {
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

  const subtitle = cardSubtitle(inventory);

  return (
    <section className="inventory-grid-wrapper" style={{ pointerEvents: isBusy ? 'none' : 'auto' }}>
      <div className="inventory-grid-header-wrapper">
        <AccentTitle text={cardTitle(inventory)} className="inventory-grid-title" />
        {!!inventory.maxWeight && (
          <span className="inventory-grid-weight">
            {formatKg(weight)} / {formatKg(inventory.maxWeight)} kg
          </span>
        )}
      </div>
      {subtitle && <div className="inventory-grid-subtitle">{subtitle}</div>}
      <WeightBar percent={inventory.maxWeight ? (weight / inventory.maxWeight) * 100 : 0} />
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
