// SolRP "Lebegő" inventory (rp-szerver design/DESIGN.md 8., design/mockups/markak/lebego-kozepre.html):
// no cards. Centred over a soft dark fog: the icon row, the label, the big title (second word in
// the accent gradient), the text tabs (your pockets / the other inventory), the weight line, the
// items floating without tiles, and at the bottom the selected item with its key-cap actions.
// Drag and drop works as in the plain layout; an item dropped on the other tab moves there.
import React, { useEffect, useMemo, useState } from "react";
import { useDrop } from "react-dnd";
import { useAppDispatch, useAppSelector } from "../../store";
import {
  selectItemAmount,
  selectLeftInventory,
  selectRightInventory,
  setItemAmount,
} from "../../store/inventory";
import {
  DragSource,
  Inventory,
  InventoryType,
  SlotWithItem,
} from "../../typings";
import { getItemUrl, getTotalWeight, isSlotWithItem } from "../../helpers";
import { Items } from "../../store/items";
import { onDrop } from "../../dnd/onDrop";
import { onUse } from "../../dnd/onUse";
import { onGive } from "../../dnd/onGive";
import { fetchNui } from "../../utils/fetchNui";
import InventorySlot from "../../components/inventory/InventorySlot";
import { panelText } from "../panels";
import {
  formatCount,
  formatKg,
  formatMoney,
  formatWeight,
  isMoneyItem,
} from "../format";
import { selection, useSelection } from "../selection";
import { Rail } from "./Rail";

type Side = "left" | "right";

// The inventory types an item cannot be dropped into (it is bought or crafted from them instead).
const NO_DROP = new Set<string>([InventoryType.SHOP, InventoryType.CRAFTING]);

function tabName(inventory: Inventory, side: Side) {
  if (side === "left") return "Zsebek";
  const text = panelText(inventory, "right");
  return `${text.title}${text.accent ?? ""}`.trim();
}

function Title({ inventory, side }: { inventory: Inventory; side: Side }) {
  if (side === "left") {
    return (
      <h1 className="leb-title">
        Saját <span className="accent-text">leltár</span>
      </h1>
    );
  }
  const text = panelText(inventory, "right");
  return (
    <h1 className="leb-title">
      {text.title}
      {text.accent && <span className="accent-text">{text.accent}</span>}
    </h1>
  );
}

function Tab({
  inventory,
  side,
  active,
  onPick,
}: {
  inventory: Inventory;
  side: Side;
  active: boolean;
  onPick: () => void;
}) {
  // Dropping an item on the other tab moves it into that inventory (the first free slot).
  const [{ isOver }, drop] = useDrop<DragSource, void, { isOver: boolean }>(
    () => ({
      accept: "SLOT",
      collect: (monitor) => ({ isOver: monitor.isOver() && monitor.canDrop() }),
      canDrop: (source) =>
        !active &&
        source.inventory !== inventory.type &&
        !NO_DROP.has(source.inventory) &&
        !NO_DROP.has(inventory.type),
      drop: (source) => onDrop(source),
    }),
    [active, inventory.type],
  );
  return (
    <button
      ref={(el) => void drop(el)}
      className={`leb-tab ${active ? "on" : ""} ${isOver ? "over" : ""}`}
      onClick={onPick}
    >
      {tabName(inventory, side)}
    </button>
  );
}

function Key({ children, dim }: { children: React.ReactNode; dim?: boolean }) {
  return <span className={`key leb-key ${dim ? "dim" : ""}`}>{children}</span>;
}

const LebegoInventory: React.FC = () => {
  const left = useAppSelector(selectLeftInventory);
  const right = useAppSelector(selectRightInventory);
  const itemAmount = useAppSelector(selectItemAmount);
  const isBusy = useAppSelector((state) => state.inventory.isBusy);
  const dispatch = useAppDispatch();
  const picked = useSelection();
  // ox_inventory always sends a right inventory; an empty "new drop" is only the ground.
  const hasRight = !!right && right.type !== "" && right.id !== "";
  const [side, setSide] = useState<Side>("left");
  const inventory = side === "right" && hasRight ? right : left;

  // A newly opened trunk or stash starts on its own tab; a plain inventory on the pockets.
  useEffect(() => {
    setSide(hasRight && right.type !== "newdrop" ? "right" : "left");
  }, [right.id, right.type, hasRight]);

  const weight = useMemo(
    () =>
      inventory.maxWeight
        ? Math.floor(getTotalWeight(inventory.items) * 1000) / 1000
        : 0,
    [inventory.maxWeight, inventory.items],
  );

  const pickedInventory = picked
    ? picked.inventory === left.type
      ? left
      : picked.inventory === right.type
        ? right
        : null
    : null;
  const pickedSlot = pickedInventory?.items[picked!.slot - 1];
  const item =
    pickedSlot && isSlotWithItem(pickedSlot)
      ? (pickedSlot as SlotWithItem)
      : null;
  const fromPlayer = !!item && pickedInventory === left;
  const canMove =
    !!item &&
    hasRight &&
    !NO_DROP.has(left.type) &&
    !NO_DROP.has(right.type) &&
    right.type !== "";

  const use = () => item && fromPlayer && onUse(item);
  const give = () => item && fromPlayer && onGive(item);
  const move = () =>
    item &&
    canMove &&
    pickedInventory &&
    onDrop({ item, inventory: pickedInventory.type });

  // E uses, G gives, F moves to the other inventory (not while typing an amount).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement)?.tagName === "INPUT" || event.repeat)
        return;
      const key = event.key.toLowerCase();
      if (key === "e") use();
      else if (key === "g") give();
      else if (key === "f") move();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const data: string[] = [];
  if (item) {
    if (item.weight !== undefined) data.push(formatWeight(item.weight));
    if (item.count > 1 || isMoneyItem(item.name))
      data.push(
        isMoneyItem(item.name)
          ? formatMoney(item.count)
          : `${formatCount(item.count)} db`,
      );
    if (item.durability !== undefined)
      data.push(`${Math.round(item.durability)}% állapot`);
  }

  return (
    <div className="leb-inventory">
      <Rail active="bag" />
      <div className="leb-content">
        <div className="leb-label">
          {side === "left"
            ? `${left.label ?? ""}${left.id !== "" ? ` · ID ${left.id}` : ""}`
            : [
                panelText(right, "right").subtitle,
                panelText(right, "right").plate,
              ]
                .filter(Boolean)
                .join(" · ")}
        </div>
        <Title inventory={inventory} side={side} />
        <div className="leb-tabs">
          <Tab
            inventory={left}
            side="left"
            active={side === "left"}
            onPick={() => setSide("left")}
          />
          {hasRight && (
            <Tab
              inventory={right}
              side="right"
              active={side === "right"}
              onPick={() => setSide("right")}
            />
          )}
        </div>

        {!!inventory.maxWeight && (
          <div className="leb-weight">
            <span className="leb-small">Súly</span>
            <span className="leb-track">
              <span
                className={`leb-fill ${weight / inventory.maxWeight > 0.9 ? "warn" : ""}`}
                style={{
                  transform: `scaleX(${Math.min(1, weight / inventory.maxWeight)})`,
                }}
              />
            </span>
            <span className="leb-small num">
              {formatKg(weight)} / {formatKg(inventory.maxWeight)} kg
            </span>
          </div>
        )}

        <div
          className="leb-grid"
          style={{ pointerEvents: isBusy ? "none" : "auto" }}
        >
          {inventory.items.map((slot) => (
            <InventorySlot
              key={`${inventory.type}-${inventory.id}-${slot.slot}`}
              item={slot}
              inventoryType={inventory.type}
              inventoryGroups={inventory.groups}
              inventoryId={inventory.id}
            />
          ))}
        </div>

        <div className="leb-picked">
          {item ? (
            <>
              <span className="leb-mark" />
              <span
                className="leb-picked-image"
                style={{ backgroundImage: `url(${getItemUrl(item)})` }}
              />
              <span className="leb-picked-text">
                <span className="leb-picked-name">
                  {item.metadata?.label ?? Items[item.name]?.label ?? item.name}
                </span>
                <span className="leb-small">{data.join(" · ")}</span>
              </span>
            </>
          ) : (
            <span className="leb-small leb-hint">
              Mutass egy tárgyra · húzd a másik fülre az áttételhez
            </span>
          )}
        </div>
        <div className="leb-actions">
          <label className="leb-amount">
            <span className="leb-small">Mennyiség</span>
            <input
              className="num"
              inputMode="numeric"
              value={itemAmount > 0 ? itemAmount.toLocaleString("hu-HU") : ""}
              placeholder="mind"
              onChange={(event) =>
                dispatch(
                  setItemAmount(
                    parseInt(event.target.value.replace(/\D/g, ""), 10) || 0,
                  ),
                )
              }
            />
          </label>
          {fromPlayer && (
            <button className="leb-btn main" onClick={use}>
              Használ <Key>E</Key>
            </button>
          )}
          {fromPlayer && (
            <button className="leb-btn" onClick={give}>
              Átad <Key dim>G</Key>
            </button>
          )}
          {canMove && (
            <button className="leb-btn" onClick={move}>
              Áttesz <Key dim>F</Key>
            </button>
          )}
          <button className="leb-btn" onClick={() => fetchNui("exit")}>
            Bezár <Key dim>Esc</Key>
          </button>
        </div>
      </div>
    </div>
  );
};

// Forget the selection when the inventory closes, so the next opening starts clean.
export function clearLebegoSelection() {
  selection.set(null);
}

export default LebegoInventory;
