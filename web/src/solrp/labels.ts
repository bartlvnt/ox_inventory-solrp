// Hungarian names of our items (SolRP). They are the labels of data/items.lua and data/weapons.lua
// in this fork: rp-szerver's tools/items_check.lua fails when the two differ. The page shows them by
// item name, so an item keeps its Hungarian name even if somebody puts the recipe's English item
// list back on the server. Display only. Names not listed keep the label the server sent.
// \u00ad: a word longer than a place may break there (the inventory shows a name in two lines at most).
export const HU: Record<string, string> = {
  // money and papers
  money: 'Készpénz',
  cash: 'Készpénz',
  black_money: 'Piszkos pénz',
  id_card: 'Személyi',
  sorszam: 'Sorszám',
  driver_license: 'Jogo\u00adsítvány',
  weaponlicense: 'Fegyver\u00adengedély',
  lawyerpass: 'Ügyvédi igazolvány',
  // devices
  phone: 'Telefon',
  radio: 'Rádió',
  jammer: 'Rádió\u00adzavaró',
  radiocell: 'Rádióelem',
  binoculars: 'Távcső',
  // food and drink
  water: 'Northmelt víz',
  cola: 'Sundown Cola',
  coffee: 'Pierhead kávé',
  sandwich: 'Hoot szendvics',
  burger: 'Ham\u00adburger',
  beer: 'Sör',
  wine: 'Bor',
  whiskey: 'Whisky',
  vodka: 'Vodka',
  // health
  bandage: 'Kötszer',
  firstaid: 'Első\u00adsegély',
  painkillers: 'Fájdalom\u00adcsillapító',
  ifaks: 'Sebkötöző csomag',
  // tools and vehicles
  lockpick: 'Zár\u00adfeszítő',
  advancedlockpick: 'Profi zárfeszítő',
  drill: 'Fúró',
  repairkit: 'Javító\u00adkészlet',
  advancedrepairkit: 'Profi javító\u00adkészlet',
  tirekit: 'Gumi\u00adjavító',
  cleaningkit: 'Tisztító\u00adkészlet',
  harness: 'Versenyöv',
  // materials
  metalscrap: 'Fém\u00adhulladék',
  steel: 'Acél',
  iron: 'Vas',
  copper: 'Réz',
  aluminum: 'Alumínium',
  plastic: 'Műanyag',
  glass: 'Üveg',
  rubber: 'Gumi',
  // crates, keys, valuables
  szn_crate: 'Láda',
  szn_motel_key: 'Motel\u00adkulcs',
  diamond_ring: 'Gyémánt\u00adgyűrű',
  // szn_drugs
  weed_seed: 'Kendermag',
  plant_pot: 'Virág\u00adcserép',
  weed_wet: 'Nyers kender',
  weed_dry: 'Szárított kender',
  weed_bag: 'Tasak kender',
  empty_bags: 'Üres tasakok',
  breathalyzer: 'Alkohol\u00adszonda',
  speed_gun: 'Sebesség\u00admérő',
  // police
  handcuffs: 'Bilincs',
  empty_evidence_bag: 'Üres bizo\u00adnyíték\u00adtasak',
  filled_evidence_bag: 'Bizonyíték\u00adtasak',
  moneybag: 'Lefoglalt pénz',
  armour: 'Védő\u00admellény',
  // stock consumables nobody can get yet
  joint: 'Sodort cigi',
  cokebaggy: 'Tasak kokain',
  crack_baggy: 'Tasak crack',
  xtcbaggy: 'Tasak ecstasy',
  meth: 'Metam\u00adfetamin',
  oxy: 'Oxikodon',
  // weapons and ammunition
  WEAPON_PISTOL: 'Pisztoly',
  WEAPON_MUSKET: 'Vadász\u00adpuska',
  WEAPON_SNSPISTOL: 'Zseb\u00adpisztoly',
  WEAPON_CARBINERIFLE: 'Karabély',
  WEAPON_CROWBAR: 'Feszítő\u00advas',
  WEAPON_FLASHLIGHT: 'Zseb\u00adlámpa',
  WEAPON_HAMMER: 'Kalapács',
  WEAPON_WRENCH: 'Csőkulcs',
  WEAPON_STUNGUN: 'Sokkoló',
  WEAPON_NIGHTSTICK: 'Gumibot',
  WEAPON_FIREEXTINGUISHER: 'Tűzoltó készülék',
  'ammo-9': 'Pisztoly\u00adlőszer',
  'ammo-45': 'Zsebpisztoly-lőszer',
  'ammo-musket': 'Vadász\u00adlőszer',
  'ammo-rifle': 'Karabély\u00adlőszer',
};

/** The item data with the Hungarian name, when there is one. */
export function withHungarianLabel<T extends { label?: string }>(name: string, item: T | undefined): T | undefined {
  const label = HU[name];
  return item && label ? { ...item, label } : item;
}
