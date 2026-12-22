// Hungarian names of our items (SolRP). They are the labels of data/items.lua and data/weapons.lua
// in this fork: rp-szerver's tools/items_check.lua fails when the two differ. The page shows them by
// item name, so an item keeps its Hungarian name even if somebody puts the recipe's English item
// list back on the server. Display only. Names not listed keep the label the server sent.
const HU: Record<string, string> = {
  // money and papers
  money: 'Készpénz',
  cash: 'Készpénz',
  black_money: 'Piszkos pénz',
  id_card: 'Személyi',
  driver_license: 'Jogosítvány',
  weaponlicense: 'Fegyvertartási engedély',
  lawyerpass: 'Ügyvédi igazolvány',
  // devices
  phone: 'Telefon',
  radio: 'Rádió',
  jammer: 'Rádiózavaró',
  radiocell: 'Rádióelem',
  binoculars: 'Távcső',
  // food and drink
  water: 'Víz',
  cola: 'Kóla',
  coffee: 'Kávé',
  sandwich: 'Szendvics',
  burger: 'Hamburger',
  beer: 'Sör',
  wine: 'Bor',
  whiskey: 'Whisky',
  vodka: 'Vodka',
  // health
  bandage: 'Kötszer',
  firstaid: 'Elsősegély',
  painkillers: 'Fájdalomcsillapító',
  ifaks: 'Sebkötöző csomag',
  // tools and vehicles
  lockpick: 'Zárfeszítő',
  advancedlockpick: 'Profi zárfeszítő',
  drill: 'Fúró',
  repairkit: 'Javítókészlet',
  advancedrepairkit: 'Profi javítókészlet',
  tirekit: 'Gumijavító',
  cleaningkit: 'Tisztítókészlet',
  harness: 'Versenyöv',
  // materials
  metalscrap: 'Fémhulladék',
  steel: 'Acél',
  iron: 'Vas',
  copper: 'Réz',
  aluminum: 'Alumínium',
  plastic: 'Műanyag',
  glass: 'Üveg',
  rubber: 'Gumi',
  // crates, keys, valuables
  szn_crate: 'Láda',
  szn_motel_key: 'Motelkulcs',
  diamond_ring: 'Gyémántgyűrű',
  // police
  handcuffs: 'Bilincs',
  empty_evidence_bag: 'Üres bizonyítéktasak',
  filled_evidence_bag: 'Bizonyítéktasak',
  moneybag: 'Lefoglalt pénz',
  armour: 'Védőmellény',
  // stock consumables nobody can get yet
  joint: 'Sodort cigi',
  cokebaggy: 'Tasak kokain',
  crack_baggy: 'Tasak crack',
  xtcbaggy: 'Tasak ecstasy',
  meth: 'Metamfetamin',
  oxy: 'Oxikodon',
  // weapons and ammunition
  WEAPON_PISTOL: 'Pisztoly',
  WEAPON_MUSKET: 'Vadászpuska',
  WEAPON_SNSPISTOL: 'Zsebpisztoly',
  WEAPON_CARBINERIFLE: 'Karabély',
  WEAPON_CROWBAR: 'Feszítővas',
  WEAPON_FLASHLIGHT: 'Zseblámpa',
  WEAPON_HAMMER: 'Kalapács',
  WEAPON_WRENCH: 'Csőkulcs',
  WEAPON_STUNGUN: 'Sokkoló',
  WEAPON_NIGHTSTICK: 'Gumibot',
  WEAPON_FIREEXTINGUISHER: 'Tűzoltó készülék',
  'ammo-9': 'Pisztolylőszer',
  'ammo-45': 'Zsebpisztoly-lőszer',
  'ammo-musket': 'Vadászlőszer',
  'ammo-rifle': 'Karabélylőszer',
};

/** The item data with the Hungarian name, when there is one. */
export function withHungarianLabel<T extends { label?: string }>(name: string, item: T | undefined): T | undefined {
  const label = HU[name];
  return item && label ? { ...item, label } : item;
}
