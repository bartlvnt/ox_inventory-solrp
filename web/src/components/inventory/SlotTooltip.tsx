import { Inventory, SlotWithItem } from '../../typings';
import React, { Fragment, useMemo } from 'react';
import { Items } from '../../store/items';
import { useAppSelector } from '../../store';
import { canPurchaseItem, getItemUrl } from '../../helpers';
import Markdown from '../utils/Markdown';
import { formatCount, formatMoney, formatWeight, isMoneyItem } from '../../solrp/format';
import { ingredientStatus } from '../../solrp/craft';

// SolRP item details (no mockup exists; built from the menu card of DESIGN.md): a dark glass
// card with the name, a weight line, the description, then label/value rows. Crafting shows
// every ingredient with what the player holds, missing ones in red; a locked shop item says why.
// Same data as the stock tooltip; only the layout and the Hungarian texts are ours.

const Row: React.FC<{ label: string; children: React.ReactNode; tone?: 'danger' | 'cash' | 'dirty' }> = ({
  label,
  children,
  tone,
}) => (
  <div className="tooltip-row">
    <span className="tooltip-row-label">{label}</span>
    <span className={`tooltip-row-value ${tone ?? ''}`}>{children}</span>
  </div>
);

// A tool rather than a consumed ingredient: 0.5 -> it must be at least 50% intact; 0 -> just needed.
const toolText = (need: number) => (need > 0 ? `min. ${Math.round(need * 100)}%` : 'eszköz');

const SlotTooltip: React.ForwardRefRenderFunction<
  HTMLDivElement,
  { item: SlotWithItem; inventoryType: Inventory['type']; style: React.CSSProperties }
> = ({ item, inventoryType, style }, ref) => {
  const additionalMetadata = useAppSelector((state) => state.inventory.additionalMetadata);
  const rightInventory = useAppSelector((state) => state.inventory.rightInventory);
  // Re-read on every inventory change so held counts stay current while the tooltip is open.
  const leftItems = useAppSelector((state) => state.inventory.leftInventory.items);
  const itemData = useMemo(() => Items[item.name], [item]);
  const ingredients = useMemo(() => {
    if (!item.ingredients) return null;
    return Object.entries(item.ingredients)
      .sort((a, b) => a[1] - b[1])
      .map(([name, need]) => ingredientStatus(name, need));
  }, [item, leftItems]);

  const label = item.metadata?.label || itemData?.label || item.name;
  const description = item.metadata?.description || itemData?.description;
  const ammoName = itemData?.ammoName && Items[itemData.ammoName]?.label;
  const durability = item.durability ?? item.metadata?.durability;
  const crafting = inventoryType === 'crafting';
  const shop = inventoryType === 'shop';
  const missing = ingredients?.filter((i) => !i.ok).length ?? 0;
  const shopLocked =
    shop && item.count !== 0 && !canPurchaseItem(item, { type: inventoryType, groups: rightInventory.groups });

  // Lua sends the weight of the whole stack; in shops and on benches it is one piece.
  const weightLine =
    !isMoneyItem(item.name) && item.weight > 0
      ? `${formatWeight(item.weight)}${!shop && !crafting && item.count > 1 ? ` · ${formatCount(item.count)} db` : ''}`
      : null;

  const extraRows =
    item.metadata?.ammo !== undefined ||
    !!ammoName ||
    !!item.metadata?.serial ||
    !!item.metadata?.components?.[0] ||
    !!item.metadata?.weapontint ||
    additionalMetadata.some((d: { metadata: string }) => item.metadata?.[d.metadata]);

  return (
    <div className="tooltip-wrapper shade-spot-leb" ref={ref} style={style}>
      <div className="tooltip-header-wrapper">
        <span className="tooltip-title">{label}</span>
        {crafting ? (
          <span className="tooltip-tag">{((item.duration ?? 3000) / 1000).toLocaleString('hu-HU')} mp</span>
        ) : (
          item.metadata?.type && <span className="tooltip-tag">{item.metadata.type}</span>
        )}
      </div>
      {weightLine && <div className="tooltip-sub num">{weightLine}</div>}

      {description && <Markdown content={description} className="tooltip-description" />}

      {crafting && ingredients && (
        <div className="tooltip-section">
          <div className="tooltip-row">
            <span className="tooltip-row-label">Alapanyagok</span>
            <span className={`tooltip-row-value ${missing ? 'danger' : 'cash'}`}>
              {missing ? `${missing} hiányzik` : 'Megvan minden'}
            </span>
          </div>
          {ingredients.map((ing) => (
            <div className={`tooltip-ingredient ${ing.ok ? '' : 'missing'}`} key={ing.name}>
              <img src={getItemUrl(ing.name)} alt="" />
              <span className="tooltip-ingredient-name">{ing.label}</span>
              <span className="tooltip-ingredient-count num">
                {ing.need >= 1 ? `${formatCount(ing.have)} / ${formatCount(ing.need)}` : toolText(ing.need)}
              </span>
            </div>
          ))}
        </div>
      )}

      {shop && (
        <div className="tooltip-section">
          {item.count === 0 ? (
            <Row label="Készlet" tone="danger">
              Elfogyott
            </Row>
          ) : (
            item.count !== undefined && <Row label="Készlet">{formatCount(item.count)} db</Row>
          )}
          {item.price !== undefined && item.price > 0 && (
            <Row label="Ár" tone={item.currency === 'black_money' ? 'dirty' : 'cash'}>
              {!item.currency || item.currency === 'money' || item.currency === 'black_money'
                ? formatMoney(item.price)
                : `${formatCount(item.price)} ${Items[item.currency]?.label || item.currency}`}
              {item.currency === 'black_money' && ' piszkos pénz'}
            </Row>
          )}
          {shopLocked && <div className="tooltip-warning">Ehhez magasabb rang kell</div>}
        </div>
      )}

      {!crafting && !shop && durability !== undefined && (
        <div className="tooltip-section">
          <Row label="Állapot" tone={durability < 25 ? 'danger' : undefined}>
            {Math.trunc(durability)}%
          </Row>
          <div className={`tooltip-meter ${durability < 25 ? 'warn' : ''}`}>
            <i style={{ transform: `scaleX(${Math.max(0, Math.min(100, durability)) / 100})` }} />
          </div>
        </div>
      )}

      {!crafting && !shop && extraRows && (
        <div className="tooltip-section">
          {item.metadata?.ammo !== undefined && <Row label="Lőszer">{item.metadata.ammo}</Row>}
          {ammoName && <Row label="Lőszer típusa">{ammoName}</Row>}
          {item.metadata?.serial && <Row label="Sorozatszám">{item.metadata.serial}</Row>}
          {item.metadata?.components?.[0] && (
            <Row label="Kiegészítők">
              {(item.metadata.components as string[]).map((c) => Items[c]?.label || c).join(', ')}
            </Row>
          )}
          {item.metadata?.weapontint && <Row label="Szín">{item.metadata.weapontint}</Row>}
          {additionalMetadata.map((data: { metadata: string; value: string }, index: number) => (
            <Fragment key={`metadata-${index}`}>
              {item.metadata?.[data.metadata] && <Row label={data.value}>{item.metadata[data.metadata]}</Row>}
            </Fragment>
          ))}
        </div>
      )}
    </div>
  );
};

export default React.forwardRef(SlotTooltip);
