// SolRP: what the two inventory cards are called (design/mockups/leltar.html).
// Lua sends a type and a label; the label is a plate for trunks and gloveboxes, a name for
// stashes, shops and other players, an id for drops. Each card gets a title (with the part
// that takes the accent gradient), an optional subtitle and an optional plate chip.
import type { Inventory } from '../typings';

export interface PanelText {
  title: string;
  accent?: string; // the end of the title in the accent gradient (DESIGN.md rule 5)
  subtitle?: string;
  plate?: string;
}

// "Mirror Park raktár" -> title "Mirror Park", accent "raktár"; one word stays white.
const lastWordAccent = (text: string): Pick<PanelText, 'title' | 'accent'> => {
  const words = text.trim().split(/\s+/);
  if (words.length < 2) return { title: text.trim() };
  const accent = words.pop()!;
  return { title: `${words.join(' ')} `, accent };
};

export function panelText(inventory: Inventory, side: 'left' | 'right'): PanelText {
  const label = inventory.label ?? '';

  if (side === 'left') return { title: 'Zsebek', subtitle: 'Húzd át a tárgyat a másik oldalra' };

  switch (inventory.type) {
    case 'trunk':
      return { title: 'Csomag', accent: 'tartó', subtitle: 'Jármű', plate: label };
    case 'glovebox':
      return { title: 'Kesztyű', accent: 'tartó', subtitle: 'Jármű', plate: label };
    case 'newdrop':
      return { title: 'A ', accent: 'földön', subtitle: 'Húzz ide egy tárgyat, hogy letedd' };
    case 'drop':
      return { title: 'A ', accent: 'földön', subtitle: 'Amit valaki letett' };
    case 'dumpster':
      return { title: 'Kuka', subtitle: 'Hátha akad benne valami' };
    case 'policeevidence':
      return { title: 'Bizonyíték', accent: 'tár', subtitle: label };
    case 'shop':
      return { ...lastWordAccent(label || 'Bolt'), subtitle: 'Húzd a tárgyat a zsebedbe a vásárláshoz' };
    case 'crafting':
      return { ...lastWordAccent(label || 'Barkácsolás'), subtitle: 'Húzd a tárgyat a zsebedbe az elkészítéshez' };
    case 'player':
      return { ...lastWordAccent(label), subtitle: 'Átkutatás' };
    case 'container':
      return { ...lastWordAccent(label), subtitle: 'Tároló' };
    default:
      // stash and anything a script registers
      return { ...lastWordAccent(label || 'Raktár'), subtitle: 'Raktár' };
  }
}
