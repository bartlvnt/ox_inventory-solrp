// SolRP browser preview: replays the messages ox_inventory's Lua sends, with Hungarian sample
// data from design/mockups/leltar.html. Loaded only in a plain browser (main.tsx).
// Pictures come from web/images; the man on the left from web/dev (scripts/sync-design.mjs, never committed).
// Open http://127.0.0.1:5193/?demo=leltar
import type { ItemData } from '../typings/item';
import type { Inventory } from '../typings';
import { HU } from './labels';
import { setCharacter } from './character';

// The man who stands in for the player's own character; ?karakter=0: nobody, as in the game today.
if (new URLSearchParams(location.search).get('karakter') !== '0') setCharacter({ kind: 'picture', url: '/dev/marcus.webp' });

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

// `count` is how many the player holds in total (Lua keeps it up to date); crafting checks it.
const ITEMS: Record<string, ItemData> = {
  phone: item('phone', 'Telefon', { count: 1, stack: false }),
  id_card: item('id_card', 'Személyi', { count: 1, stack: false }),
  car_key: item('car_key', 'Kocsikulcs', { count: 1, stack: false }),
  water: item('water', 'Northmelt víz', { count: 3, description: 'Fél literes ásványvíz.' }),
  sandwich: item('sandwich', 'Hoot szendvics', { count: 2 }),
  bandage: item('bandage', 'Kötszer', { count: 5, description: 'Kisebb sebek ellátására. Elállítja a vérzést.' }),
  radio: item('radio', 'Rádió', { count: 1, stack: false, description: 'Kézi adó-vevő a csapatnak.' }),
  repairkit: item('repairkit', 'Javítókészlet', { count: 1, stack: false }),
  lockpick: item('lockpick', 'Zárfeszítő', { count: 2, description: 'Egyszerű zárakhoz. Használat közben **kopik**.' }),
  jerry_can: item('jerry_can', 'Benzin\u00adkanna', { count: 1, stack: false }),
  invoice: item('invoice', 'Számla', { count: 4 }),
  money: item('money', 'Készpénz', { usable: false, image: 'images/money.png' }),
  part_engine: item('part_engine', 'Alkatrész'),
  firstaid: item('firstaid', 'Elsősegély', { description: 'Komolyabb sérülésekhez.' }),
  part_oil: item('part_oil', 'Motorolaj'),
  car_jack: item('car_jack', 'Emelő', { stack: false }),
  WEAPON_FLASHLIGHT: item('WEAPON_FLASHLIGHT', 'Zseblámpa', { stack: false }),
  driver_license: item('driver_license', 'Jogosítvány', { stack: false }),
  cigarette_pack: item('cigarette_pack', 'Cigaretta'),
  lighter: item('lighter', 'Öngyújtó', { stack: false }),
  szn_document: item('szn_document', 'Irat'),
  painkillers: item('painkillers', 'Fájdalomcsillapító', { description: 'Rövid időre csökkenti a fájdalmat.' }),
  tirekit: item('tirekit', 'Gumijavító'),
  WEAPON_CROWBAR: item('WEAPON_CROWBAR', 'Feszítővas', { stack: false }),
  szn_crate: item('szn_crate', 'Láda', { description: 'Nyisd meg a jobb gombos menüből.' }),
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
    { slot: 7, name: 'radio', count: 1, weight: 400, metadata: { durability: 76, serial: 'RD-40417' } },
    { slot: 8, name: 'repairkit', count: 1, weight: 3000 },
    { slot: 9, name: 'lockpick', count: 2, weight: 320, metadata: { durability: 18 } },
    { slot: 10, name: 'jerry_can', count: 1, weight: 5935 },
    { slot: 11, name: 'invoice', count: 4, weight: 20 },
    { slot: 12, name: 'money', count: 12450, weight: 0 },
  ],
};

const trunk: Inventory = {
  id: 'trunkSOL481',
  type: 'trunk',
  slots: 40,
  label: 'SOL 481',
  maxWeight: 60000,
  items: [
    { slot: 1, name: 'part_engine', count: 12, weight: 12000 },
    { slot: 2, name: 'firstaid', count: 1, weight: 1000 },
    { slot: 3, name: 'part_oil', count: 4, weight: 4000 },
    { slot: 4, name: 'car_jack', count: 1, weight: 1000 },
  ],
};

// The second panel in every form ox_inventory opens it.
const glovebox: Inventory = {
  id: 'gloveSOL481',
  type: 'glovebox',
  slots: 5,
  label: 'SOL 481',
  maxWeight: 10000,
  items: [
    { slot: 1, name: 'invoice', count: 2, weight: 10 },
    { slot: 2, name: 'firstaid', count: 1, weight: 1000 },
  ],
};

const newdrop: Inventory = { id: 'newdrop', type: 'newdrop', slots: 30, maxWeight: 100000, items: [] };

const drop: Inventory = {
  id: 'drop-8812',
  type: 'drop',
  slots: 30,
  label: 'drop-8812',
  maxWeight: 100000,
  items: [
    { slot: 1, name: 'water', count: 1, weight: 500 },
    { slot: 2, name: 'jerry_can', count: 1, weight: 5000, metadata: { durability: 40 } },
  ],
};

const stash: Inventory = {
  id: 'mirrorpark_storage',
  type: 'stash',
  slots: 80,
  label: 'Crankjaw Műhely',
  maxWeight: 400000,
  items: [
    { slot: 1, name: 'part_engine', count: 48, weight: 48000 },
    { slot: 2, name: 'part_oil', count: 20, weight: 20000 },
    { slot: 3, name: 'car_jack', count: 2, weight: 2000 },
    { slot: 4, name: 'repairkit', count: 3, weight: 9000 },
    { slot: 5, name: 'firstaid', count: 6, weight: 6000 },
  ],
};

const shop: Inventory = {
  id: 'shop-24-7',
  type: 'shop',
  slots: 6,
  label: 'Éjjel-nappali bolt',
  groups: { mechanic: 0 },
  items: [
    { slot: 1, name: 'water', count: 0, weight: 500, price: 4 } as never,
    { slot: 2, name: 'sandwich', weight: 200, price: 9 } as never,
    { slot: 3, name: 'bandage', weight: 115, price: 25 } as never,
    { slot: 4, name: 'phone', weight: 190, price: 850 } as never,
    { slot: 5, name: 'lockpick', weight: 160, price: 120, currency: 'black_money' } as never,
    { slot: 6, name: 'car_jack', weight: 1000, price: 300, grade: 2 } as never,
  ],
};

const crafting: Inventory = {
  id: 'bench-1',
  type: 'crafting',
  slots: 3,
  label: 'Szerelő munkapad',
  items: [
    { slot: 1, name: 'lockpick', weight: 160, ingredients: { part_engine: 2 } } as never,
    { slot: 2, name: 'firstaid', weight: 1000, ingredients: { bandage: 3, water: 1 } } as never,
    { slot: 3, name: 'car_jack', weight: 1000, duration: 8000, ingredients: { part_engine: 20, lockpick: 0.5 } } as never,
  ],
};

const NAMES = Object.keys(ITEMS).filter((name) => name !== 'money');

/** rp-szerver design/targyak/kepernyok/65.jpg */
const benchPlan: Inventory = {
  ...crafting,
  slots: 4,
  items: [
    { slot: 1, name: 'firstaid', weight: 1000, duration: 12000, ingredients: { bandage: 3, water: 1 } } as never,
    { slot: 2, name: 'repairkit', weight: 3000, duration: 20000, count: 2, ingredients: { bandage: 1, lockpick: 0.1 } } as never,
    { slot: 3, name: 'lockpick', weight: 160, ingredients: { part_engine: 2 } } as never,
    { slot: 4, name: 'car_jack', weight: 1000, duration: 8000, ingredients: { part_engine: 20, lockpick: 0.5 } } as never,
  ],
};
/** Twelve recipes, one of seven parts and a long name. */
const benchLong: Inventory = {
  ...crafting,
  label: 'Los Santos Nagykereskedelmi Szerelőcsarnok',
  slots: 12,
  items: Array.from({ length: 12 }, (_, i) => ({ slot: i + 1, name: i ? NAMES[(i * 5) % NAMES.length] : 'painkillers', weight: 200, duration: 95000, count: i ? undefined : [1, 3], ingredients: i ? { water: i } : { bandage: 1, water: 9, sandwich: 1, lockpick: 0.9, part_engine: 4, radio: 1, invoice: 2 } }) as never),
};

const otherPlayer: Inventory = {
  id: '31',
  type: 'otherplayer', // server.lua sends this for another player
  slots: 50,
  label: 'Elena Vasquez',
  maxWeight: 30000,
  items: [
    { slot: 1, name: 'phone', count: 1, weight: 190 },
    { slot: 2, name: 'money', count: 320, weight: 0 },
    { slot: 3, name: 'id_card', count: 1, weight: 10 },
  ],
};

// ?blur=0: the server switched inventory:screenblur off.
const BLUR = new URLSearchParams(location.search).get('blur') !== '0';

const withRight = (right: Inventory, left: Inventory = player) => () => {
  send('init', { locale: LOCALE, items: ITEMS, leftInventory: left, imagepath: 'images', screenblur: BLUR });
  send('setupInventory', { leftInventory: left, rightInventory: right });
};

// The player's group, for the shop's rank-locked item (mechanic grade 1 < required 2).
const mechanic: Inventory = { ...player, groups: { mechanic: 1 } };

// The hotbar over the game (inventory closed), as the mockup fills it: phone, radio, bandage,
// water, an empty slot 5. Lua toggles it with TAB; it hides itself after 3 s.
const hotbarPlayer: Inventory = {
  ...player,
  items: [
    { slot: 1, name: 'phone', count: 1, weight: 190 },
    { slot: 2, name: 'radio', count: 1, weight: 400, metadata: { durability: 76 } },
    { slot: 3, name: 'bandage', count: 5, weight: 575 },
    { slot: 4, name: 'water', count: 3, weight: 1500 },
    { slot: 6, name: 'lockpick', count: 2, weight: 320, metadata: { durability: 18 } },
  ],
};

// Empty pockets, pockets with something in every place, and a stash too long for the screen.
const fill = (count: number) =>
  Array.from({ length: count }, (_, i) => {
    const name = NAMES[(i * 5) % NAMES.length];
    return { slot: i + 1, name, count: ITEMS[name].stack ? ((i * 7) % 23) + 1 : 1, weight: 200, ...(i % 6 === 4 ? { metadata: { durability: 15 + ((i * 11) % 80) } } : {}) };
  });
const emptyPlayer: Inventory = { ...player, items: [] };
const fullPlayer: Inventory = { ...player, maxWeight: 10800, items: fill(50) };
const longStash: Inventory = { ...stash, items: fill(80) };
// A name and a description longer than their line, and a gap of whole shelves between two items.
const gaps: Inventory = {
  ...player,
  items: [
    { slot: 2, name: 'water', count: 1240, weight: 500, metadata: { label: 'Kézzel címkézett ásványvíz a Vinewood-dombokról', description: 'Hosszú leírás, ami biztosan nem fér ki egyetlen sorba: a palack oldalán kézírás, a kupakja sértetlen, és a címkéje szerint tavaly palackozták.' } },
    { slot: 14, name: 'phone', count: 1, weight: 190 },
  ],
};

// The two pictures the design was made after (design/montazs/leltar-uveg).
const everyday: Inventory = {
  ...player,
  items: [
    { slot: 1, name: 'phone', count: 1, weight: 190 },
    { slot: 2, name: 'radio', count: 1, weight: 400, metadata: { durability: 76, serial: 'RD-40417' } },
    { slot: 3, name: 'bandage', count: 5, weight: 575 },
    { slot: 4, name: 'water', count: 3, weight: 1500 },
    { slot: 5, name: 'WEAPON_FLASHLIGHT', count: 1, weight: 125 },
    { slot: 6, name: 'money', count: 12450, weight: 0 },
    { slot: 7, name: 'id_card', count: 1, weight: 10 },
    { slot: 8, name: 'driver_license', count: 1, weight: 10 },
    { slot: 9, name: 'car_key', count: 1, weight: 50 },
    { slot: 10, name: 'sandwich', count: 2, weight: 400 },
    { slot: 11, name: 'cigarette_pack', count: 1, weight: 20 },
    { slot: 12, name: 'lighter', count: 1, weight: 30 },
    { slot: 13, name: 'lockpick', count: 2, weight: 320, metadata: { durability: 18 } },
    { slot: 14, name: 'szn_document', count: 4, weight: 20 },
    { slot: 15, name: 'painkillers', count: 1, weight: 50 },
    { slot: 16, name: 'szn_crate', count: 1, weight: 2000, metadata: { label: 'Karácsonyi láda', image: 'crate_xmas', description: 'Eseményláda' } },
  ],
};
const carTrunk: Inventory = {
  ...trunk,
  items: [
    ...trunk.items,
    { slot: 5, name: 'repairkit', count: 2, weight: 5000 },
    { slot: 6, name: 'jerry_can', count: 1, weight: 5000, metadata: { durability: 40 } },
    { slot: 7, name: 'tirekit', count: 1, weight: 2000 },
    { slot: 8, name: 'WEAPON_CROWBAR', count: 1, weight: 2500 },
  ],
};

// Every item of data/items.lua and our weapons, to see that no name is cut.
const every: Inventory = {
  ...stash,
  label: 'Minden tárgy',
  items: Object.keys(HU)
    .filter((name) => name !== 'cash')
    .map((name, i) => ({ slot: i + 1, name, count: 1, weight: 100 })),
};
for (const [name, label] of Object.entries(HU)) ITEMS[name] ??= item(name, label);

// The picture the look was made after (design/montazs/jatekmenu/kepek/solrp-01-leltar.jpg).
ITEMS.burger ??= item('burger', 'Hamburger');
ITEMS.coffee ??= item('coffee', 'Pierhead kávé');
ITEMS.umbrella ??= item('umbrella', 'Esernyő', { stack: false });
const sample: Inventory = {
  ...player,
  items: [
    { slot: 1, name: 'phone', count: 1, weight: 190 },
    { slot: 2, name: 'radio', count: 1, weight: 400 },
    { slot: 3, name: 'bandage', count: 5, weight: 575 },
    { slot: 4, name: 'WEAPON_FLASHLIGHT', count: 1, weight: 125 },
    { slot: 5, name: 'water', count: 3, weight: 1500 },
    { slot: 6, name: 'burger', count: 1, weight: 250 },
    { slot: 7, name: 'sandwich', count: 2, weight: 400 },
    { slot: 8, name: 'coffee', count: 1, weight: 200 },
    { slot: 9, name: 'id_card', count: 1, weight: 10 },
    { slot: 10, name: 'driver_license', count: 1, weight: 10 },
    { slot: 11, name: 'szn_motel_key', count: 1, weight: 20 },
    { slot: 12, name: 'lockpick', count: 2, weight: 320 },
    { slot: 13, name: 'umbrella', count: 1, weight: 500 },
    { slot: 14, name: 'lighter', count: 1, weight: 30 },
    { slot: 15, name: 'cigarette_pack', count: 1, weight: 20 },
    { slot: 16, name: 'szn_crate', count: 1, weight: 2000, metadata: { image: 'crate_xmas' } },
    { slot: 17, name: 'firstaid', count: 2, weight: 2400, metadata: { durability: 86, description: 'Komolyabb sérülésekhez. Lassan gyógyít.' } },
    { slot: 18, name: 'money', count: 12450, weight: 0 },
  ],
};
const sampleTrunk: Inventory = {
  ...trunk,
  items: [
    { slot: 1, name: 'repairkit', count: 2, weight: 6000 },
    { slot: 2, name: 'part_engine', count: 12, weight: 12000 },
    { slot: 3, name: 'jerry_can', count: 1, weight: 8000 },
    { slot: 4, name: 'part_oil', count: 4, weight: 4000 },
    { slot: 5, name: 'WEAPON_CROWBAR', count: 1, weight: 2500 },
  ],
};
// Dirty money, a wide name and price in every corner; locked rows of a shop.
const dirtyPlayer: Inventory = { ...sample, items: [...sample.items, { slot: 19, name: 'black_money', count: 38200, weight: 0 }] };

const demos: Record<string, () => void> = {
  minta: withRight(sampleTrunk, sample),
  'piszkos-penz': withRight(sampleTrunk, dirtyPlayer),
  'osszes-targy': withRight(every, everyday),
  hetkoznap: withRight(carTrunk, everyday),
  'csak-zsebek': withRight(newdrop, everyday),
  'leltar-ures': withRight(newdrop, emptyPlayer),
  'leltar-50': withRight(newdrop, fullPlayer),
  'leltar-hezag': withRight(newdrop, gaps),
  'raktar-hosszu': withRight(longStash),
  // Item notices over the game, as Lua sends them: [slot item, locale key, count?].
  ertesites: () => {
    send('init', { locale: LOCALE, items: ITEMS, leftInventory: player, imagepath: 'images', screenblur: BLUR });
    const notify = (item: object, key: string, count?: number) => send('itemNotify', [item, key, count]);
    setTimeout(() => notify({ name: 'water', slot: 4, count: 2, weight: 1000 }, 'used', 1), 400);
    setTimeout(() => notify({ name: 'phone', slot: 1, count: 1, weight: 190 }, 'ui_added', 1), 700);
    setTimeout(() => notify({ name: 'lockpick', slot: 9, count: 1, weight: 160 }, 'ui_removed', 1), 1000);
  },
  gyorssav: () => {
    send('init', { locale: LOCALE, items: ITEMS, leftInventory: hotbarPlayer, imagepath: 'images', screenblur: BLUR });
    setTimeout(() => send('toggleHotbar', {}), 1200);
    setTimeout(() => send('szn:used', 2), 1400);
  },
  csomagtarto: withRight(trunk),
  kesztyutarto: withRight(glovebox),
  fold: withRight(newdrop),
  'fold-targyakkal': withRight(drop),
  raktar: withRight(stash),
  bolt: withRight(shop, mechanic),
  munkapad: withRight(crafting),
  'munkapad-terv': withRight(benchPlan),
  'munkapad-hosszu': () => withRight(benchLong)(),
  'munkapad-ures': withRight({ ...crafting, items: [] }),
  kutatas: withRight(otherPlayer),
  // Almost full pockets: the weight line turns red at 90%.
  'leltar-tele': () => {
    const full = { ...player, maxWeight: 13000 };
    send('init', { locale: LOCALE, items: ITEMS, leftInventory: full, imagepath: 'images', screenblur: BLUR });
    send('setupInventory', { leftInventory: full, rightInventory: trunk });
  },
  leltar: () => {
    send('init', { locale: LOCALE, items: ITEMS, leftInventory: player, imagepath: 'images', screenblur: BLUR });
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
