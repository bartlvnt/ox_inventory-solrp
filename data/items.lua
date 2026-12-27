-- SolRP's own item list (Hungarian names). It replaces both ox_inventory's sample list and the
-- list of the Qbox txAdmin recipe. rp-szerver checks it: lua tools/items_check.lua
--   * every item our szn_ resources use must be here, with a picture (web/images/<name>.png);
--   * the same names are in web/src/solrp/labels.ts.
-- A comment behind an item says who uses it. "Stock" = a resource of the recipe that stays
-- (rp-szerver docs/scriptek.md); its item names were read from its official source on 2026-12-22.
-- Left out on purpose: items of the resources we do not run (npwd, drugs and robbery packs, diving,
-- vineyard, fireworks, pawn shop) and the sample food of the recipe.
-- `client`, `server`, `consume`: as in the recipe or in the resource's own README. An item without
-- them is used through qbx_core's CreateUseableItem.
return {

    --------------------------------------------------------------------------------------------
    -- Money and papers
    --------------------------------------------------------------------------------------------

    -- ox_inventory, qbx_core
    ['money'] = {
        label = 'Készpénz',
    },

    -- szn_robbery (loot, black market, laundry); ox_inventory account
    ['black_money'] = {
        label = 'Piszkos pénz',
    },

    -- szn_characters (starter item; showing the card replaces the stock qbx_idcard); stock: qbx_cityhall
    ['id_card'] = {
        label = 'Személyi',
        weight = 10,
        stack = false,
        server = {
            export = 'szn_characters.useIdCard'
        }
    },

    -- szn_start: the number of the queue in the city hall, for the first day of a new character. The server gives it and takes it, and lets it go nowhere else.
    ['sorszam'] = {
        label = 'Sorszám',
        weight = 0,
        stack = false,
    },

    -- Stock: qbx_cityhall
    -- The card only shows it: whether it is valid is always szn_papers' register.
    ['driver_license'] = {
        label = 'Jogosítvány',
        weight = 10,
        stack = false,
        server = {
            export = 'szn_papers.useLicence'
        }
    },

    -- Stock: qbx_cityhall. The card only shows it: the licence itself is szn_police's register.
    ['weaponlicense'] = {
        label = 'Fegyverengedély',
        weight = 10,
        stack = false,
    },

    -- Stock: qbx_cityhall
    ['lawyerpass'] = {
        label = 'Ügyvédi igazolvány',
        weight = 10,
        stack = false,
    },

    --------------------------------------------------------------------------------------------
    -- Devices
    --------------------------------------------------------------------------------------------

    -- szn_phone (needs the item on the player), szn_characters (starter item), szn_shops, szn_crates.
    -- The recipe's npwd lines are gone: szn_phone replaces npwd and only counts the item.
    ['phone'] = {
        label = 'Telefon',
        weight = 190,
        stack = false,
        consume = 0,
    },

    -- Stock: mm_radio, qbx_ambulancejob (armoury); szn_shops, szn_crates
    ['radio'] = {
        label = 'Rádió',
        weight = 500,
        allowArmed = true,
        consume = 0,
        client = {
            event = 'mm_radio:client:use'
        }
    },

    -- Stock: mm_radio. Nothing sells it.
    ['jammer'] = {
        label = 'Rádiózavaró',
        weight = 10000,
        allowArmed = true,
        client = {
            event = 'mm_radio:client:usejammer'
        }
    },

    -- Stock: mm_radio (only when its battery is switched on). Nothing sells it.
    ['radiocell'] = {
        label = 'Rádióelem',
        weight = 100,
        stack = true,
        allowArmed = true,
        client = {
            event = 'mm_radio:client:recharge'
        }
    },

    -- Stock: qbx_binoculars; szn_shops, szn_crates
    ['binoculars'] = {
        label = 'Távcső',
        weight = 800,
    },

    --------------------------------------------------------------------------------------------
    -- Food and drink: szn_consumables, szn_shops, szn_crates.
    -- NO consume, client.status, client.usetime or export here, or ox_inventory uses the item up
    -- by itself and szn_consumables is never asked (its README).
    --------------------------------------------------------------------------------------------

    ['water'] = { label = 'Northmelt víz', weight = 500 },
    ['cola'] = { label = 'Sundown Cola', weight = 350 },
    ['coffee'] = { label = 'Pierhead kávé', weight = 200 },
    ['sandwich'] = { label = 'Hoot szendvics', weight = 200 },
    ['burger'] = { label = 'Hamburger', weight = 220 },
    ['beer'] = { label = 'Sör', weight = 330 },
    ['wine'] = { label = 'Bor', weight = 750 },
    ['whiskey'] = { label = 'Whisky', weight = 500 },
    ['vodka'] = { label = 'Vodka', weight = 500 },

    --------------------------------------------------------------------------------------------
    -- Health
    --------------------------------------------------------------------------------------------

    -- Stock: qbx_ambulancejob; szn_ems, szn_shops, szn_crates
    ['bandage'] = {
        label = 'Kötszer',
        weight = 115,
    },

    -- Stock: qbx_ambulancejob; szn_ems, szn_crates
    ['firstaid'] = {
        label = 'Elsősegély',
        weight = 1200,
    },

    -- Stock: qbx_ambulancejob
    ['painkillers'] = {
        label = 'Fájdalomcsillapító',
        weight = 50,
    },

    -- Stock: qbx_ambulancejob. Nothing sells it.
    ['ifaks'] = {
        label = 'Sebkötöző csomag',
        weight = 1200,
    },

    --------------------------------------------------------------------------------------------
    -- Tools and vehicles
    --------------------------------------------------------------------------------------------

    -- Stock: qbx_vehiclekeys, qbx_smallresources, ox_doorlock; szn_robbery, szn_crates
    ['lockpick'] = {
        label = 'Zárfeszítő',
        weight = 160,
    },

    -- Stock: qbx_vehiclekeys, qbx_smallresources; szn_robbery, szn_crates
    ['advancedlockpick'] = {
        label = 'Profi zárfeszítő',
        weight = 300,
    },

    -- szn_robbery, szn_crates
    ['drill'] = {
        label = 'Fúró',
        weight = 5000,
        stack = false,
    },

    -- Stock: vehiclehandler, all four as in its README; szn_shops, szn_crates
    ['repairkit'] = {
        label = 'Javítókészlet',
        weight = 2500,
        stack = true,
        close = true,
        description = 'Szerszámok az autó útközbeni javításához.',
        client = {
            image = 'repairkit.png',
        },
        server = {
            export = 'vehiclehandler.repairkit',
        }
    },

    ['advancedrepairkit'] = {
        label = 'Profi javítókészlet',
        weight = 5000,
        stack = true,
        close = true,
        description = 'Teljes szerszámkészlet az autó javításához.',
        client = {
            image = 'repairkit.png', -- no picture of its own yet
        },
        server = {
            export = 'vehiclehandler.advancedrepairkit',
        }
    },

    ['tirekit'] = {
        label = 'Gumijavító',
        weight = 250,
        stack = true,
        close = true,
        description = 'Egy kilyukadt kerék javításához.',
        client = {
            image = 'tirekit.png',
        },
        server = {
            export = 'vehiclehandler.tirekit'
        }
    },

    ['cleaningkit'] = {
        label = 'Tisztítókészlet',
        weight = 250,
        stack = true,
        close = true,
        description = 'Kendő és szappan, amitől újra csillog az autó.',
        client = {
            image = 'cleaningkit.png',
        },
        server = {
            export = 'vehiclehandler.cleaningkit'
        }
    },

    -- Stock: qbx_seatbelt. Nothing sells it.
    ['harness'] = {
        label = 'Versenyöv',
        weight = 200,
    },

    --------------------------------------------------------------------------------------------
    -- Materials
    --------------------------------------------------------------------------------------------

    -- szn_jobs (scrap collector, paid in this), szn_crates; stock: qbx_scrapyard, qbx_mechanicjob
    ['metalscrap'] = {
        label = 'Fémhulladék',
        weight = 100,
        stack = true,
        close = true,
        description = 'Eladható a fémfelvásárlónál vagy a bontónál.',
    },

    -- Stock: qbx_scrapyard, qbx_mechanicjob, both until our own scrapyard and workshop replace them
    ['steel'] = { label = 'Acél', weight = 100 },
    ['iron'] = { label = 'Vas', weight = 100 },
    ['copper'] = { label = 'Réz', weight = 100 },
    ['aluminum'] = { label = 'Alumínium', weight = 100 },
    ['plastic'] = { label = 'Műanyag', weight = 100 },
    ['glass'] = { label = 'Üveg', weight = 100 },
    ['rubber'] = { label = 'Gumi', weight = 100 },

    --------------------------------------------------------------------------------------------
    -- Crates, keys, valuables
    --------------------------------------------------------------------------------------------

    -- szn_crates (README): the picture is only a fallback, each crate's own is in its metadata
    ['szn_crate'] = {
        label = 'Láda',
        weight = 2000,
        stack = true,
        close = true,
        client = {
            image = 'crate_wood.png'
        },
        buttons = {
            {
                label = 'Megnézem és nyitom',
                action = function(slot)
                    exports.szn_crates:Look(slot)
                end
            }
        }
    },

    -- szn_motel (README)
    ['szn_motel_key'] = {
        label = 'Motelkulcs',
        weight = 20,
        stack = false,
        close = true,
    },

    -- szn_drugs (its README). No use of their own here: planting is asked from its server.
    ['weed_seed'] = { label = 'Kendermag', weight = 5 },
    ['plant_pot'] = { label = 'Virágcserép', weight = 1500 },
    ['weed_wet'] = { label = 'Nyers kender', weight = 40 },
    ['weed_dry'] = { label = 'Szárított kender', weight = 10 },
    ['weed_bag'] = { label = 'Tasak kender', weight = 5 },
    ['empty_bags'] = { label = 'Üres tasakok', weight = 2 },

    -- szn_crates
    ['diamond_ring'] = {
        label = 'Gyémántgyűrű',
        weight = 10,
    },

    --------------------------------------------------------------------------------------------
    -- Police
    --------------------------------------------------------------------------------------------

    -- Stock: qbx_police
    ['handcuffs'] = {
        label = 'Bilincs',
        weight = 200,
    },

    -- szn_police: used on somebody near; only the officer sees the number
    ['breathalyzer'] = {
        label = 'Alkoholszonda',
        weight = 300,
        stack = false,
    },

    -- szn_police: speed and plate of the car it is pointed at
    ['speed_gun'] = {
        label = 'Sebességmérő',
        weight = 900,
        stack = false,
    },

    -- Stock: qbx_police
    ['empty_evidence_bag'] = {
        label = 'Üres bizonyítéktasak',
        weight = 10,
    },

    -- Stock: qbx_police
    ['filled_evidence_bag'] = {
        label = 'Bizonyítéktasak',
        weight = 50,
        stack = false,
    },

    -- Stock: qbx_police puts seized cash into it (metadata.cash). It is missing from the recipe, and
    -- without it the seized cash simply disappears.
    ['moneybag'] = {
        label = 'Lefoglalt pénz',
        weight = 200,
        stack = false,
    },

    -- ox_inventory (its own effect: 100 armour); szn_crates
    ['armour'] = {
        label = 'Védőmellény',
        weight = 3000,
        stack = false,
        client = {
            anim = { dict = 'clothingshirt', clip = 'try_shirt_positive_d' },
            usetime = 3500
        }
    },

    --------------------------------------------------------------------------------------------
    -- Stock: qbx_smallresources (qbx_consumables) makes these six usable. Nothing gives or sells
    -- them; our own chain comes later (rp-szerver docs/scriptek.md, C).
    --------------------------------------------------------------------------------------------

    ['joint'] = { label = 'Sodort cigi', weight = 2 },
    ['cokebaggy'] = { label = 'Tasak kokain', weight = 10 },
    ['crack_baggy'] = { label = 'Tasak crack', weight = 10 },
    ['xtcbaggy'] = { label = 'Tasak ecstasy', weight = 10 },
    ['meth'] = { label = 'Metamfetamin', weight = 10 },
    ['oxy'] = { label = 'Oxikodon', weight = 10 },
}
