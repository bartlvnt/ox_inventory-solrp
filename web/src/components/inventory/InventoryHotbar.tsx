import React, { useState, useSyncExternalStore } from 'react';
import { getItemUrl, isSlotWithItem } from '../../helpers';
import useNuiEvent from '../../hooks/useNuiEvent';
import { Items } from '../../store/items';
import WeightBar from '../utils/WeightBar';
import { useAppSelector } from '../../store';
import { selectLeftInventory } from '../../store/inventory';
import { SlotWithItem } from '../../typings';
import SlideUp from '../utils/transitions/SlideUp';
import { formatCount, formatMoney, isMoneyItem } from '../../solrp/format';
import { ui } from '../../solrp/design/theme/theme';
import { ShelfItem } from '../../solrp/lebego/ShelfItem';

const InventoryHotbar: React.FC = () => {
  const [hotbarVisible, setHotbarVisible] = useState(false);
  const items = useAppSelector(selectLeftInventory).items.slice(0, 5);

  //stupid fix for timeout
  const [handle, setHandle] = useState<ReturnType<typeof setTimeout>>();
  useNuiEvent('toggleHotbar', () => {
    if (hotbarVisible) {
      setHotbarVisible(false);
    } else {
      if (handle) clearTimeout(handle);
      setHotbarVisible(true);
      setHandle(setTimeout(() => setHotbarVisible(false), 3000));
    }
  });

  // SolRP hotbar (design/mockups/leltar.html, bottom centre): five tiles with the key cap in the
  // corner, the item picture, the count and the name. It shows over the game for a few seconds,
  // so the tiles get the dark card glass instead of the light in-card tile.
  // "Lebegő": the first shelf of the pockets, with no tiles (solrp/lebego).
  const lebego = useSyncExternalStore(ui.subscribe, ui.get).style === 'lebego';
  if (lebego) {
    return (
      <SlideUp in={hotbarVisible}>
        <div className="hotbar-shelf shelf-row shade-spot hud">
          <div className="shelf-board"><i /></div>
          {items.map((item) => (
            <div className="shelf-slot" key={`hotbar-${item.slot}`}>
              <ShelfItem item={item} shop={false} hotkey />
            </div>
          ))}
        </div>
      </SlideUp>
    );
  }

  return (
    <SlideUp in={hotbarVisible}>
      <div className="hotbar-container">
        {items.map((item) => (
          <div
            className={`hotbar-item-slot ${isSlotWithItem(item) ? 'filled' : ''}`}
            style={{
              // SolRP: the picture over a soft light (--glow-item), so dark items stand out from the tile.
        backgroundImage: item?.name ? `url(${getItemUrl(item as SlotWithItem)}), var(--glow-item)` : 'none',
            }}
            key={`hotbar-${item.slot}`}
          >
            <span className="key inventory-slot-number">{item.slot}</span>
            {isSlotWithItem(item) && (
              <>
                {(item.count > 1 || isMoneyItem(item.name)) && (
                  <span className="item-slot-count num">
                    {isMoneyItem(item.name) ? formatMoney(item.count) : formatCount(item.count)}
                  </span>
                )}
                <div className="item-slot-bottom">
                  {item.durability !== undefined && <WeightBar percent={item.durability} durability />}
                  <div className="inventory-slot-label-text">
                    {item.metadata?.label ? item.metadata.label : Items[item.name]?.label || item.name}
                  </div>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </SlideUp>
  );
};

export default InventoryHotbar;
