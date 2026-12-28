// The kind of every item, in this one place: it gives the light behind it on its card (tokens.css --jm-lit-*, menu.css .jm-kind-*). A new item of ours gets
// its code here too (tools/items_check.lua says when one is missing). An unknown one is "other"; a weapon, its ammunition
// and its parts are "plain" without being listed.
import type { Kind } from './Menu';

const CODES: Record<Kind, string> = {
  health: 'bandage firstaid painkillers ifaks medikit defibrillator saline splint tourniquet medical_bag',
  food: 'water cola coffee sandwich burger beer wine whiskey vodka champagne cocktail peanuts chips chocolate donut fries hotdog energy_drink orange_juice sprunk pizza_ham pizza_ham_slice',
  tool: 'part_engine part_oil part_battery part_brake part_clutch part_panel part_tire phone radio jammer radiocell binoculars lockpick advancedlockpick drill repairkit advancedrepairkit tirekit cleaningkit harness car_jack jerry_can umbrella lighter backpack parachute handcuffs ziptie breathalyzer speed_gun plant_pot empty_bags police_stormram spike_strip tow_rope alarm_jammer blindfold burner_phone carbon_filter cooking_kit drug_test empty_vials gas_mask glass_cutter gloves hand_press key_programmer radio_scanner safe_stethoscope stamp tracker_detector WEAPON_CROWBAR WEAPON_FLASHLIGHT WEAPON_HAMMER WEAPON_WRENCH WEAPON_FIREEXTINGUISHER WEAPON_PETROLCAN',
  paper: 'id_card sorszam driver_license weaponlicense lawyerpass police_badge szn_document invoice stickynote ledger_book license_plate car_key szn_motel_key vehicle_papers empty_evidence_bag filled_evidence_bag',
  money: 'money cash black_money moneybag money_envelope card_bank fake_money',
  plain: 'metalscrap scrapmetal steel iron copper aluminum plastic glass rubber armour WEAPON_PISTOL WEAPON_MUSKET WEAPON_SNSPISTOL WEAPON_CARBINERIFLE WEAPON_STUNGUN WEAPON_NIGHTSTICK ammo-9 ammo-45 ammo-musket ammo-rifle',
  // What is taken, what it is made of, and what is passed off as it (docs/szerek-1-kor.md).
  drug: 'joint cokebaggy crack_baggy xtcbaggy meth oxy weed cocaine weed_seed weed_wet weed_dry weed_bag speed ecstasy mushroom steroid morphine sedative skarlox kanaril blue_barrel red_flower filler dye white_brick fake_bag',
  value: 'diamond_ring',
  other: 'szn_crate crate_wood crate_metal crate_safe crate_military crate_xmas bouquet firework1 cigarette_pack cigarette',
};

const kinds = new Map(Object.entries(CODES).flatMap(([kind, codes]) => codes.split(' ').map((code) => [code, kind as Kind] as const)));

export const kindOf = (code = ''): Kind => kinds.get(code) ?? (/^(WEAPON_|ammo-|at_)/.test(code) ? 'plain' : 'other');

/** What rings like metal when it is put down (item_drop_metal). */
const METAL = new Set('metalscrap scrapmetal steel iron copper aluminum part_engine part_battery part_brake part_clutch part_panel car_jack jerry_can drill repairkit advancedrepairkit lockpick advancedlockpick handcuffs spike_strip police_stormram car_key szn_motel_key diamond_ring license_plate'.split(' '));
export const isMetal = (code: string) => METAL.has(code) || (/^(WEAPON_|ammo-|at_)/.test(code) && code !== 'WEAPON_NIGHTSTICK');

/** What heals has its own sound when it is used (use_heal). */
export const heals = (code: string) => kindOf(code) === 'health';
