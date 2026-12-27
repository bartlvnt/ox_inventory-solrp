// SolRP browser preview: replays the messages ox_inventory's Lua sends, with Hungarian sample
// data from design/mockups/leltar.html. Loaded only in a plain browser (main.tsx).
// Pictures come from web/images; the man on the left from web/dev (scripts/sync-design.mjs, never committed).
// Open http://127.0.0.1:5193/?demo=leltar
import type { ItemData } from '../typings/item';
import type { Inventory } from '../typings';
import { HU } from './labels';

/** What stands in for the game's camera; ?karakter=0: nothing, as in a car, cuffed, or with no room for a camera. */
const NOBODY = new URLSearchParams(location.search).get('karakter') === '0';
const SCENES: Record<string, { on: string; picture: string }> = {
  newdrop: { on: 'me', picture: '/dev/marcus.webp' }, drop: { on: 'me', picture: '/dev/marcus.webp' }, trunk: { on: 'car', picture: '' }, otherplayer: { on: 'them', picture: '/dev/them.webp' },
};

/** The car of the preview in a dark coat: the same sum as rp-szerver design/tools/car_paint.mjs (there jm/PaintedCar.tsx). */
async function paintedCar() {
  const load = async (src: string) => { const image = new Image(); image.src = src; await image.decode(); return image; };
  const [car, coat] = await Promise.all([load('/dev/auto-kep.webp'), load('/dev/auto-lak.webp')]);
  const sheet = Object.assign(document.createElement('canvas'), { width: car.width, height: car.height }), draw = sheet.getContext('2d')!;
  draw.drawImage(coat, 0, 0);
  const lak = draw.getImageData(0, 0, car.width, car.height), own = [0.19, 0.2, 0.215];
  for (let i = 0; i < lak.data.length; i += 4) {
    const s = lak.data[i] / 128, high = Math.max(0, Math.min(1, (s - 1.12) / 0.6)) * 0.7, deep = Math.min(1.08, s ** 1.25);
    for (let c = 0; c < 3; c++) { const v = own[c] * deep + 0.02 * s; lak.data[i + c] = 255 * Math.min(1, v + (1 - v) * high); }
  }
  draw.putImageData(lak, 0, 0);
  const out = Object.assign(document.createElement('canvas'), { width: car.width, height: car.height }), paint = out.getContext('2d')!;
  paint.drawImage(car, 0, 0);
  paint.drawImage(sheet, 0, 0);
  return out.toDataURL('image/webp', 0.95);
}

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
  const stage = () => send('szn:stage', { ...(NOBODY ? { on: '' } : SCENES[right.type]), car: right.type === 'trunk' || right.type === 'glovebox' ? 'Lorent Classic' : undefined });
  stage();
  if (right.type === 'trunk' && !NOBODY) void paintedCar().then((picture) => { SCENES.trunk.picture = picture; stage(); });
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
// The plans of the frames without a window: rp-szerver docs/uj-feluletek-5/22, 23 and design/targyak/kepernyok/203, 204.
ITEMS.WEAPON_FLASHLIGHT = item('WEAPON_FLASHLIGHT', 'Zseblámpa', { stack: false, description: 'Fény a sötét helyekre.' });
ITEMS.repairkit = item('repairkit', 'Javítókészlet', { count: 1, stack: false, description: 'Elindítja a lerobbant autót, de a kopást nem javítja ki.' });
for (const [name, label] of [['part_brake', 'Fékbetét'], ['part_battery', 'Akkumulátor'], ['part_tire', 'Gumi'], ['tow_rope', 'Vontatókötél']]) ITEMS[name] ??= item(name, label);
const plan = (...list: [string, number, number, object?][]) => list.map(([name, count, weight, metadata], i) => ({ slot: i + 1, name, count, weight, ...(metadata ? { metadata } : {}) }));
const planPockets: Inventory = { ...player, items: plan(['phone', 1, 190], ['radio', 1, 400, { durability: 82 }], ['bandage', 5, 575], ['water', 3, 1500], ['WEAPON_FLASHLIGHT', 1, 425],
  ['repairkit', 1, 2500], ['id_card', 1, 10], ['driver_license', 1, 10], ['car_key', 1, 50], ['money', 12450, 0], ['lockpick', 2, 320, { durability: 24 }], ['painkillers', 1, 50], ['sandwich', 2, 400], ['coffee', 1, 200], ['cigarette_pack', 1, 20], ['lighter', 1, 5750]) };
const planTrunk: Inventory = { ...trunk, maxWeight: 120000, items: plan(['part_battery', 1, 14000], ['part_tire', 4, 32000], ['jerry_can', 1, 8000, { durability: 70 }], ['car_jack', 1, 2000], ['tow_rope', 1, 1500], ['part_oil', 6, 3000], ['firstaid', 2, 1000]) };
const planSearched: Inventory = { ...otherPlayer, items: plan(['money', 320, 0], ['phone', 1, 190], ['id_card', 1, 10, { firstname: 'Elena', lastname: 'Vasquez' }]) };
const planStash: Inventory = { ...stash, label: 'Crankjaw műhely, raktár', items: plan(['bandage', 8, 920], ['part_oil', 15, 7500], ['WEAPON_FLASHLIGHT', 1, 125], ['painkillers', 6, 200, { durability: 59 }], ['part_battery', 4, 1000],
  ['part_brake', 12, 1200], ['car_jack', 1, 1000], ['repairkit', 5, 1500], ['part_tire', 18, 1500], ['jerry_can', 2, 500], ['radio', 3, 400], ['cleaningkit', 7, 155]) };

// Dirty money, a wide name and price in every corner; locked rows of a shop.
const dirtyPlayer: Inventory = { ...sample, items: [...sample.items, { slot: 19, name: 'black_money', count: 38200, weight: 0 }] };

// The first day of a new character (szn_start, rp-szerver design/targyak/kepernyok/273.jpg): the number of the queue among the pockets, or on a quick button.
ITEMS.sorszam = item('sorszam', 'Sorszám', { stack: false, count: 1 });
const ticket = { label: 'Sorszám: 47', number: 47, description: 'Ezzel hívnak a 2. ablakhoz. A te számod: 47.' };
const firstDay = (slot: number, more: object = {}) => () => {
  withRight(newdrop, { ...player, items: [{ slot: 1, name: 'phone', count: 1, weight: 190 }, { slot: slot === 6 ? 7 : 6, name: 'id_card', count: 1, weight: 10 }, { slot: 8, name: 'money', count: 500, weight: 0 }, { slot: 9, name: 'water', count: 2, weight: 1000 },
    { slot, name: 'sorszam', count: 1, weight: 0, metadata: ticket }].sort((one, other) => one.slot - other.slot) })();
  send('szn:lesson', { at: 2, main: 'TAB', skip: 'DELETE', ...more });
};

const demos: Record<string, () => void> = {
  'zsebek-elsonap': firstDay(6),
  'zsebek-elsonap-gyors': firstDay(2, { main: 'JOBB CTRL' }),
  'zsebek-elsonap-biztos': firstDay(6, { sure: true }),
  'zsebek-elsonap-nincsgomb': firstDay(6, { main: undefined, skip: undefined }),
  'terv-zsebek': withRight(newdrop, planPockets),
  'terv-csomagtarto': withRight(planTrunk, planPockets),
  'terv-motozas': withRight(planSearched, planPockets),
  'terv-raktar': withRight(planStash, planPockets),
  'motozas-nevtelen': withRight({ ...planSearched, label: '' }, planPockets), // what server.lua sends today: it hides the name
  'motozas-ures': withRight({ ...planSearched, items: [] }, planPockets),
  'motozas-sok': withRight({ ...otherPlayer, label: 'Maximilian-Alexander Featherstonehaugh', items: fill(17) }, planPockets),
  'megnezes-raktar': withRight({ ...planStash, type: 'inspect', viewed: 'stash' }, planPockets), // /viewinv
  'megnezes-ember': withRight({ ...planSearched, type: 'inspect', viewed: 'player' }, planPockets),
  'megnezes-csomagtarto': withRight({ ...planTrunk, type: 'inspect', viewed: 'trunk' }, planPockets),
  'raktar-ures': withRight({ ...stash, items: [] }),
  'csomagtarto-ures': withRight({ ...trunk, items: [] }),
  taska: withRight({ ...trunk, id: 'c-1', type: 'container', label: 'Papírzacskó', slots: 5, maxWeight: 1000, items: plan(['burger', 2, 500]) }),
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
    withRight(trunk, full)();
  },
  leltar: withRight(trunk),
};

// StrictMode and hot reload may load this module twice: fire only once per page load.
const w = window as unknown as { __solrpDemo?: boolean };
if (!w.__solrpDemo) {
  w.__solrpDemo = true;
  const name = new URLSearchParams(location.search).get('demo') ?? 'leltar';
  setTimeout(() => (demos[name] ?? demos.leltar)(), 300);
}
