// Hungarian names for the items a Qbox server ships with (SolRP, Shadow test 1, point 16).
// The server's item list (ox_inventory/data/items.lua from the Qbox recipe) is not part of this
// fork: only web/build is installed. So the page shows these names instead of the English labels,
// by item name. Display only: the item, its count and its use stay the server's.
// The lasting fix is to write the same labels into data/items.lua on the server; then this map
// simply agrees with it. Names not listed keep the label the server sent.
const HU: Record<string, string> = {
  money: 'Készpénz',
  cash: 'Készpénz',
  black_money: 'Piszkos pénz',
  markedbills: 'Megjelölt pénz',
  phone: 'Telefon',
  id_card: 'Személyi igazolvány',
  identification: 'Személyi igazolvány',
  driver_license: 'Jogosítvány',
  weaponlicense: 'Fegyvertartási engedély',
  lawyerpass: 'Ügyvédi igazolvány',
  radio: 'Rádió',
  water: 'Víz',
  water_bottle: 'Ásványvíz',
  sandwich: 'Szendvics',
  burger: 'Hamburger',
  tosti: 'Melegszendvics',
  twerks_candy: 'Cukorka',
  snikkel_candy: 'Csokoládé',
  coffee: 'Kávé',
  kurkakola: 'Kóla',
  sprunk: 'Üdítő',
  beer: 'Sör',
  whiskey: 'Whisky',
  vodka: 'Vodka',
  bandage: 'Kötszer',
  firstaid: 'Elsősegély-csomag',
  painkillers: 'Fájdalomcsillapító',
  ifaks: 'Sebkötöző csomag',
  lockpick: 'Zárfeltörő',
  advancedlockpick: 'Profi zárfeltörő',
  repairkit: 'Javítókészlet',
  advancedrepairkit: 'Profi javítókészlet',
  cleaningkit: 'Tisztítókészlet',
  tirerepairkit: 'Gumijavító készlet',
  jerry_can: 'Benzinkanna',
  harness: 'Versenyöv',
  armor: 'Golyóálló mellény',
  heavyarmor: 'Nehéz golyóálló mellény',
  parachute: 'Ejtőernyő',
  handcuffs: 'Bilincs',
  police_stormram: 'Faltörő kos',
  empty_evidence_bag: 'Üres bizonyítéktasak',
  filled_evidence_bag: 'Bizonyítéktasak',
  diving_gear: 'Búvárfelszerelés',
  binoculars: 'Távcső',
  weapon_flashlight: 'Zseblámpa',
  garbage: 'Szemét',
  paperbag: 'Papírzacskó',
  scrap_metal: 'Fémhulladék',
  clothing: 'Ruha',
  stickynote: 'Cetli',
  printerdocument: 'Dokumentum',
  car_key: 'Kocsikulcs',
  vehiclekeys: 'Kocsikulcs',
};

/** The item data with the Hungarian name, when there is one. */
export function withHungarianLabel<T extends { label?: string }>(name: string, item: T | undefined): T | undefined {
  const label = HU[name];
  return item && label ? { ...item, label } : item;
}
