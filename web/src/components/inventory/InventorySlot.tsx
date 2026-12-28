import React, { useCallback, useRef, useState } from 'react';
import { DragSource, Inventory, InventoryType, Slot, SlotWithItem } from '../../typings';
import { useDrag, useDragDropManager, useDrop } from 'react-dnd';
import { useAppDispatch, useAppSelector } from '../../store';
import WeightBar from '../utils/WeightBar';
import { onDrop } from '../../dnd/onDrop';
import { onBuy } from '../../dnd/onBuy';
import { Items } from '../../store/items';
import { canCraftItem, canPurchaseItem, getItemUrl, isSlotWithItem } from '../../helpers';
import { onUse } from '../../dnd/onUse';
import { onCraft } from '../../dnd/onCraft';
import useNuiEvent from '../../hooks/useNuiEvent';
import { ItemsPayload } from '../../reducers/refreshSlots';
import { closeTooltip, openTooltip } from '../../store/tooltip';
import { openContextMenu } from '../../store/contextMenu';
import { useMergeRefs } from '@floating-ui/react';
import { formatCount, formatMoney, isMoneyItem } from '../../solrp/format';
import { pointing, selection, useIsSelected } from '../../solrp/selection';
import { Place, type Look } from '../../solrp/lebego/Place';
import { kindOf } from '../../solrp/design/menu/items';
import { itemLabel } from '../../solrp/lebego/ShelfItem';
import { play } from '../../solrp/sounds';

interface SlotProps {
  inventoryId: Inventory['id'];
  inventoryType: Inventory['type'];
  inventoryGroups: Inventory['groups'];
  item: Slot;
  /** SolRP "Lebegő": how the place is drawn (solrp/lebego/Place.tsx); `rise`: it is in view when the window opens. */
  look?: Look;
  rise?: boolean;
}

const InventorySlot: React.ForwardRefRenderFunction<HTMLDivElement, SlotProps> = (
  { item, inventoryId, inventoryType, inventoryGroups, look, rise },
  ref
) => {
  const manager = useDragDropManager();
  const dispatch = useAppDispatch();
  const timerRef = useRef<number | null>(null);
  // Counts what was dropped here: the picture jumps into its place.
  const [landed, setLanded] = useState(0);

  const canDrag = useCallback(() => {
    return canPurchaseItem(item, { type: inventoryType, groups: inventoryGroups }) && canCraftItem(item, inventoryType);
  }, [item, inventoryType, inventoryGroups]);

  const [{ isDragging }, drag] = useDrag<DragSource, void, { isDragging: boolean }>(
    () => ({
      type: 'SLOT',
      collect: (monitor) => ({
        isDragging: monitor.isDragging(),
      }),
      item: () => {
        if (isSlotWithItem(item)) play('item_pick');
        return isSlotWithItem(item, inventoryType !== InventoryType.SHOP)
          ? {
              inventory: inventoryType,
              item: {
                name: item.name,
                slot: item.slot,
              },
              image: item?.name && `url(${getItemUrl(item)})`,
            }
          : null;
      },
      canDrag,
    }),
    [inventoryType, item]
  );

  const [{ isOver }, drop] = useDrop<DragSource, void, { isOver: boolean }>(
    () => ({
      accept: 'SLOT',
      collect: (monitor) => ({
        isOver: monitor.isOver(),
      }),
      drop: (source) => {
        dispatch(closeTooltip());
        setLanded((n) => n + 1);
        switch (source.inventory) {
          case InventoryType.SHOP:
            onBuy(source, { inventory: inventoryType, item: { slot: item.slot } });
            break;
          case InventoryType.CRAFTING:
            onCraft(source, { inventory: inventoryType, item: { slot: item.slot } });
            break;
          default:
            onDrop(source, { inventory: inventoryType, item: { slot: item.slot } });
            break;
        }
      },
      canDrop: (source) =>
        (source.item.slot !== item.slot || source.inventory !== inventoryType) &&
        inventoryType !== InventoryType.SHOP &&
        inventoryType !== InventoryType.CRAFTING,
    }),
    [inventoryType, item]
  );

  useNuiEvent('refreshSlots', (data: { items?: ItemsPayload | ItemsPayload[] }) => {
    if (!isDragging && !data.items) return;
    if (!Array.isArray(data.items)) return;

    const itemSlot = data.items.find(
      (dataItem) => dataItem.item.slot === item.slot && dataItem.inventory === inventoryId
    );

    if (!itemSlot) return;

    manager.dispatch({ type: 'dnd-core/END_DRAG' });
  });

  const connectRef = (element: HTMLDivElement | null) => {
    if (!element) return;
    drag(drop(element));
  };

  const handleContext = (event: React.MouseEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (inventoryType !== 'player' || !isSlotWithItem(item)) return;

    dispatch(openContextMenu({ item, coords: { x: event.clientX, y: event.clientY } }));
  };

  const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    dispatch(closeTooltip());
    select();
    if (timerRef.current) clearTimeout(timerRef.current);
    if (event.ctrlKey && isSlotWithItem(item) && inventoryType !== 'shop' && inventoryType !== 'crafting') {
      onDrop({ item: item, inventory: inventoryType });
    } else if (event.altKey && isSlotWithItem(item) && inventoryType === 'player') {
      onUse(item);
    }
  };

  const refs = useMergeRefs([connectRef, ref]);
  // SolRP "Lebegő": the clicked item gets the white frame and the large card.
  const selected = useIsSelected(inventoryType, item.slot);
  const select = () => isSlotWithItem(item) && selection.set({ inventory: inventoryType, slot: item.slot });

  const locked =
    !canPurchaseItem(item, { type: inventoryType, groups: inventoryGroups }) || !canCraftItem(item, inventoryType);
  // Hotbar slots 1-5 belong to the player's own inventory only, not to a searched player.
  const ownId = useAppSelector((state) => state.inventory.leftInventory.id);
  const hotkey = inventoryType === 'player' && inventoryId === ownId && item.slot <= 5;

  if (look) {
    const filled = isSlotWithItem(item);
    const here = { inventory: inventoryType, slot: item.slot };
    return (
      <div
        ref={refs}
        onContextMenu={handleContext}
        onClick={handleClick}
        onMouseDown={() => {
          if (filled && !selected) play('ui_select');
          select();
        }}
        // While something is being dragged, the large card stays with it (DragPreview.tsx sets the class).
        onMouseEnter={() => filled && !document.body.classList.contains('inv-dragging') && pointing.set(here)}
        onMouseLeave={() => pointing.set(null)}
        data-chosen={selected && filled ? '' : undefined}
        data-at={filled ? `${inventoryType}:${item.slot}` : undefined}
        title={filled && (look === 'bar' || look === 'rack') ? itemLabel(item) : undefined}
        className={`inv-slot ${look}${filled ? ` filled jm-kind-${kindOf(item.name)}` : ''}${locked ? ' locked' : ''}${isOver ? ' over' : ''}${isDragging ? ' away' : ''}${selected && filled ? ' on' : ''}${filled && item.durability !== undefined && item.durability < 100 ? ' worn' : ''}${rise ? ' jm-rise' : ''}`}
      >
        <Place item={item} look={look} from={inventoryType} hotkey={hotkey} landed={landed} />
      </div>
    );
  }

  const showTooltip = () => {
    select();
    timerRef.current = window.setTimeout(() => {
      dispatch(openTooltip({ item: item as SlotWithItem, inventoryType }));
    }, 500) as unknown as number;
  };
  const hideTooltip = () => {
    dispatch(closeTooltip());
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  // SolRP slot (design/mockups/leltar.html ".it"): a tile with the item picture, the count in
  // the top-right corner, the name along the bottom; under the mouse or as a drop target the
  // tile gets the white outline. The item weight moved to the tooltip.
  return (
    <div
      ref={refs}
      onContextMenu={handleContext}
      onClick={handleClick}
      className={`inventory-slot ${isOver ? 'over' : ''} ${isSlotWithItem(item) ? 'filled' : ''} ${locked ? 'locked' : ''} ${selected ? 'selected' : ''} ${inventoryType !== 'shop' && isSlotWithItem(item) && isMoneyItem(item.name) ? 'money' : ''}`}
      style={{
        opacity: isDragging ? 0.4 : 1.0,
        // SolRP: the picture over a soft light (--glow-item), so dark items stand out from the tile.
        backgroundImage: item?.name ? `url(${getItemUrl(item as SlotWithItem)}), var(--glow-item)` : 'none',
      }}
    >
      {hotkey && <span className="key inventory-slot-number">{item.slot}</span>}
      {isSlotWithItem(item) && (
        <div
          className="item-slot-wrapper"
          onMouseEnter={showTooltip}
          onMouseLeave={hideTooltip}
        >
          {inventoryType !== 'shop' && item.count > 0 && (
            <span className="item-slot-count">
              {isMoneyItem(item.name) ? formatMoney(item.count) : formatCount(item.count)}
            </span>
          )}
          {inventoryType === 'shop' && item.count === 0 && <span className="item-slot-soldout">Elfogyott</span>}
          {inventoryType === 'shop' && item.count !== 0 && item?.price !== undefined && item.price > 0 && (
            <>
              {item?.currency !== 'money' && item.currency !== 'black_money' && item.currency ? (
                <div className="item-slot-currency-wrapper">
                  <img src={getItemUrl(item.currency)} alt="" />
                  <p>{formatCount(item.price)}</p>
                </div>
              ) : (
                <div className={`item-slot-price-wrapper ${item.currency === 'black_money' ? 'dirty' : ''}`}>
                  <p>{formatMoney(item.price)}</p>
                </div>
              )}
            </>
          )}
          <div className="item-slot-bottom">
            {inventoryType !== 'shop' && item?.durability !== undefined && (
              <WeightBar percent={item.durability} durability />
            )}
            <div className="inventory-slot-label-text">
              {item.metadata?.label ? item.metadata.label : Items[item.name]?.label || item.name}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default React.memo(React.forwardRef(InventorySlot));
