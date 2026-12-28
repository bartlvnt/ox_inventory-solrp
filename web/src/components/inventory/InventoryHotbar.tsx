import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { getItemUrl, isSlotWithItem } from '../../helpers';
import useNuiEvent from '../../hooks/useNuiEvent';
import { Items } from '../../store/items';
import WeightBar from '../utils/WeightBar';
import { useAppSelector } from '../../store';
import { selectLeftInventory } from '../../store/inventory';
import { SlotWithItem } from '../../typings';
import SlideUp from '../utils/transitions/SlideUp';
import { formatCount, formatMoney, isMoneyItem } from '../../solrp/format';
import { kindOf } from '../../solrp/design/menu/items';
import { ui } from '../../solrp/design/theme/theme';
import { itemLabel } from '../../solrp/lebego/ShelfItem';
import { Picture } from '../../solrp/lebego/Place';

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
  // "Lebegő" (rp-szerver docs/uj-feluletek-8.md 61.): five dark tiles; the one just used (solrp/style_bridge.lua, client.lua), or the weapon in the hand, is white.
  const [used, setUsed] = useState<number | null>(null);
  const [hand, setHand] = useState<number | false>(false);
  useNuiEvent<number>('szn:used', setUsed);
  useNuiEvent<number | false>('szn:hand', (slot) => { setHand(slot); setUsed(null); });
  useEffect(() => { if (used === null) return; const timer = setTimeout(() => setUsed(null), 3000); return () => clearTimeout(timer); }, [used]);
  const lebego = useSyncExternalStore(ui.subscribe, ui.get).style === 'lebego';
  if (lebego) {
    return (
      <SlideUp in={hotbarVisible}>
        <div className="hotbar-tiles">
          {items.map((item) => (
            <div className={`hotbar-tile${isSlotWithItem(item) ? ` filled jm-kind-${kindOf(item.name)}` : ''}${item.slot === (used ?? hand) ? ' on' : ''}`} key={`hotbar-${item.slot}`} title={isSlotWithItem(item) ? itemLabel(item) : undefined}>
              <b>{item.slot}</b>
              {isSlotWithItem(item) && <Picture item={item} />}
              {isSlotWithItem(item) && (item.count > 1 || isMoneyItem(item.name)) && <b className="count">{isMoneyItem(item.name) ? formatMoney(item.count) : formatCount(item.count)}</b>}
              {isSlotWithItem(item) && item.durability !== undefined && item.durability < 100 && <span className={`wear${item.durability < 25 ? ' low' : ''}`}><i style={{ transform: `scaleX(${item.durability / 100})` }} /></span>}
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
              // SolRP: over the running game there is no light behind the picture (DESIGN.md 10.4).
              backgroundImage: item?.name ? `url(${getItemUrl(item as SlotWithItem)})` : 'none',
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
