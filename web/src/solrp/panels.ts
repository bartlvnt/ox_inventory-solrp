// SolRP: what the two inventory cards are called (design/mockups/leltar.html).
// Lua sends a type and a label; the label is a plate for trunks and gloveboxes, a name for
// stashes, shops and other players, an id for drops. Each card gets a title,
// an optional subtitle and an optional plate chip.
import type { Inventory } from '../typings';

export interface PanelText {
  title: string;
  subtitle?: string;
  plate?: string;
}

export function panelText(inventory: Inventory, side: 'left' | 'right'): PanelText {
  const label = inventory.label ?? '';

  if (side === 'left') return { title: 'Zsebek', subtitle: 'Húzd át a tárgyat a másik oldalra' };

  switch (inventory.type) {
    case 'trunk':
      return { title: 'Csomagtartó', subtitle: 'Jármű', plate: label };
    case 'glovebox':
      return { title: 'Kesztyűtartó', subtitle: 'Jármű', plate: label };
    case 'newdrop':
      return { title: 'A földön', subtitle: 'Húzz ide egy tárgyat, hogy letedd' };
    case 'drop':
      return { title: 'A földön', subtitle: 'Amit valaki letett' };
    case 'dumpster':
      return { title: 'Kuka', subtitle: 'Hátha akad benne valami' };
    case 'policeevidence':
      return { title: 'Bizonyítéktár', subtitle: label };
    case 'shop':
      return { title: (label || 'Bolt').trim(), subtitle: 'Húzd a tárgyat a zsebedbe a vásárláshoz' };
    case 'crafting':
      return { title: (label || 'Barkácsolás').trim(), subtitle: 'Húzd a tárgyat a zsebedbe az elkészítéshez' };
    case 'otherplayer': // what server.lua sends for a searched player
    case 'player':
      return { title: label.trim(), subtitle: 'Átkutatás' };
    case 'container':
      return { title: label.trim(), subtitle: 'Tároló' };
    default:
      // stash and anything a script registers
      return { title: (label || 'Raktár').trim(), subtitle: 'Raktár' };
  }
}
