// SolRP browser preview: replays the messages ox_inventory's Lua sends, with Hungarian sample
// data from design/mockups/leltar.html. Loaded only in a plain browser (main.tsx).
// Pictures come from web/dev/items (copied by scripts/sync-design.mjs, never committed).
// Open http://127.0.0.1:5193/?demo=leltar
import type { ItemData } from '../typings/item';
import type { Inventory } from '../typings';

// A fresh copy per message, as Lua sends fresh JSON every time (the store freezes what it gets).
const send = (action: string, data: unknown) =>
  window.dispatchEvent(new MessageEvent('message', { data: { action, data: JSON.parse(JSON.stringify(data)) } }));

const item = (name: string, label: string, extra: Partial<ItemData> = {}): ItemData => ({
  name,
  label,
  stack: true,
  usable: true,
  close: true,
  count: 0,
  ...extra,
});

const ITEMS: Record<string, ItemData> = {
  phone: item('phone', 'Telefon', { stack: false }),
  id_card: item('id_card', 'Személyi', { stack: false }),
  car_key: item('car_key', 'Kocsikulcs', { stack: false }),
  water: item('water', 'Víz', { description: 'Fél literes ásványvíz.' }),
  sandwich: item('sandwich', 'Szendvics'),
  bandage: item('bandage', 'Kötszer'),
  radio: item('radio', 'Rádió', { stack: false }),
  toolbox: item('toolbox', 'Szerszámok', { stack: false }),
  lockpick: item('lockpick', 'Zárfeltörő'),
  jerrycan: item('jerrycan', 'Benzinkanna', { stack: false }),
  invoice: item('invoice', 'Számla'),
  money: item('money', 'Készpénz', { usable: false, image: 'dev/items/cash.png' }),
  car_parts: item('car_parts', 'Alkatrész'),
  first_aid: item('first_aid', 'Elsősegély'),
  motor_oil: item('motor_oil', 'Motorolaj'),
  car_jack: item('car_jack', 'Emelő', { stack: false }),
};

// ox_inventory's own Hungarian strings (locales/hu.json) for the parts the preview shows.
const LOCALE = {
  ui_use: 'Használ',
  ui_give: 'Átadás',
  ui_close: 'Bezárás',
  ui_drop: 'Eldobás',
  ui_durability: 'Tartósság',
};

const player: Inventory = {
  id: '24',
  type: 'player',
  slots: 50,
  label: 'Marcus Reyes',
  maxWeight: 30000,
  items: [
    { slot: 1, name: 'phone', count: 1, weight: 190 },
    { slot: 2, name: 'id_card', count: 1, weight: 10 },
    { slot: 3, name: 'car_key', count: 1, weight: 50 },
    { slot: 4, name: 'water', count: 3, weight: 1500 },
    { slot: 5, name: 'sandwich', count: 2, weight: 400 },
    { slot: 6, name: 'bandage', count: 5, weight: 575 },
    { slot: 7, name: 'radio', count: 1, weight: 400, metadata: { durability: 76 } },
    { slot: 8, name: 'toolbox', count: 1, weight: 3000 },
    { slot: 9, name: 'lockpick', count: 2, weight: 320, metadata: { durability: 18 } },
    { slot: 10, name: 'jerrycan', count: 1, weight: 5935 },
    { slot: 11, name: 'invoice', count: 4, weight: 20 },
    { slot: 12, name: 'money', count: 12450, weight: 0 },
  ],
};

const trunk: Inventory = {
  id: 'trunkSOL481',
  type: 'trunk',
  slots: 40,
  label: 'Csomagtartó',
  maxWeight: 60000,
  items: [
    { slot: 1, name: 'car_parts', count: 12, weight: 12000 },
    { slot: 2, name: 'first_aid', count: 1, weight: 1000 },
    { slot: 3, name: 'motor_oil', count: 4, weight: 4000 },
    { slot: 4, name: 'car_jack', count: 1, weight: 1000 },
  ],
};

const demos: Record<string, () => void> = {
  // Almost full pockets: the weight line turns red at 90%.
  'leltar-tele': () => {
    const full = { ...player, maxWeight: 13000 };
    send('init', { locale: LOCALE, items: ITEMS, leftInventory: full, imagepath: 'dev/items' });
    send('setupInventory', { leftInventory: full, rightInventory: trunk });
  },
  leltar: () => {
    send('init', { locale: LOCALE, items: ITEMS, leftInventory: player, imagepath: 'dev/items' });
    send('setupInventory', { leftInventory: player, rightInventory: trunk });
  },
};

// StrictMode and hot reload may load this module twice: fire only once per page load.
const w = window as unknown as { __solrpDemo?: boolean };
if (!w.__solrpDemo) {
  w.__solrpDemo = true;
  const name = new URLSearchParams(location.search).get('demo') ?? 'leltar';
  setTimeout(() => (demos[name] ?? demos.leltar)(), 300);
}
