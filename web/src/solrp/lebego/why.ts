import { canCraftItem, canPurchaseItem } from '../../helpers';
import { store } from '../../store';
import type { SlotWithItem } from '../../typings';

/** Why a thing of a shop or a workbench cannot be had now, in a word or two; '' when it can. The server decides, this only shows. */
export function whyNot(item: SlotWithItem, from: string): string {
  if (from === 'shop' && item.count === 0) return 'Elfogyott';
  if (from === 'shop' && !canPurchaseItem(item, { type: from, groups: store.getState().inventory.rightInventory.groups })) return 'Rang kell';
  if (from === 'crafting' && !canCraftItem(item, from)) return 'Hiányos';
  return '';
}
