// SolRP: per-ingredient status for the crafting tooltip. Mirrors helpers/canCraftItem exactly,
// so what the tooltip calls missing is what keeps the item locked.
//   count >= 1: consumed; the player must hold that many (Items[name].count, kept by Lua)
//   count 0..1: a tool; the player needs one with at least count*100 durability
import { Items } from '../store/items';
import { store } from '../store';
import { isSlotWithItem } from '../helpers';

export interface IngredientStatus {
  name: string;
  label: string;
  need: number; // as Lua sends it
  have: number; // items held (for tools: 1 if a good enough one is held)
  ok: boolean;
}

export function ingredientStatus(name: string, need: number): IngredientStatus {
  const label = Items[name]?.label || name;

  if (need >= 1) {
    const have = Items[name]?.count ?? 0;
    if (have >= need) return { name, label, need, have, ok: true };
  }

  const leftItems = store.getState().inventory.leftInventory.items;
  const good = leftItems.some(
    (slot) => isSlotWithItem(slot) && slot.name === name && need < 1 && slot.metadata?.durability >= need * 100
  );

  return { name, label, need, have: need >= 1 ? (Items[name]?.count ?? 0) : good ? 1 : 0, ok: good };
}
