// SolRP: the sounds of the "Lebegő" inventory (rp-szerver design/DESIGN.md 11.6). Only these files are built into the page.
// The other style stays silent, as it was.
import type { Middleware } from '@reduxjs/toolkit';
import { sound, type SoundName } from './design/sound/sound';
import ui_open from './design/sound/sounds/ui_open.wav';
import ui_close from './design/sound/sounds/ui_close.wav';
import ui_click from './design/sound/sounds/ui_click.wav';
import ui_select from './design/sound/sounds/ui_select.wav';
import ui_tab_next from './design/sound/sounds/ui_tab_next.wav';
import ui_tab_prev from './design/sound/sounds/ui_tab_prev.wav';
import ui_error from './design/sound/sounds/ui_error.wav';
import item_pick from './design/sound/sounds/item_pick.wav';
import item_drop from './design/sound/sounds/item_drop.wav';
import item_drop_metal from './design/sound/sounds/item_drop_metal.wav';
import use_heal from './design/sound/sounds/use_heal.wav';
import { ui } from './design/theme/theme';
import { heals, isMetal } from './design/menu/items';

sound.use({ ui_open, ui_close, ui_click, ui_select, ui_tab_next, ui_tab_prev, ui_error, item_pick, item_drop, item_drop_metal, use_heal });

export const play = (name: SoundName) => ui.get().style === 'lebego' && sound.play(name);
export const playUse = (item?: string) => play(item && heals(item) ? 'use_heal' : 'ui_click');

/** An item lands when its move is asked for, a bought or crafted one when the server gave it; a "no" has its own sound. */
export const soundMiddleware: Middleware = (api) => (next) => (action) => {
  const { type, meta } = action as { type?: string; meta?: { arg?: { fromSlot?: number; fromType?: string } } };
  const step = /^inventory\/(\w+)\/(pending|fulfilled|rejected)$/.exec(type ?? '');
  if (step) {
    const [, what, state] = step;
    if (state === 'rejected') play('ui_error');
    else if (what === 'validateMove' ? state === 'pending' : state === 'fulfilled') {
      const { leftInventory, rightInventory } = api.getState().inventory;
      const from = meta?.arg?.fromType === 'player' ? leftInventory : rightInventory;
      const name = from.items[(meta?.arg?.fromSlot ?? 0) - 1]?.name;
      play(name && isMetal(name) ? 'item_drop_metal' : 'item_drop');
    }
  }
  return next(action);
};
