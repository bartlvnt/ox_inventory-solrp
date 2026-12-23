-- SolRP: the sample shops General, Liquor, YouTool, Ammunation and BlackMarketArms are gone.
-- szn_shops (corner shop, hardware store, gun store with licence and register) and szn_robbery
-- (black market) replace them; next to ours they would sell the same without our checks.
return {
	-- The police armoury and the medics' store are szn_stations' (duty, place and amounts checked there).
	VendingMachineDrinks = {
		name = 'Italautomata',
		inventory = {
			{ name = 'water', price = 10 },
			{ name = 'cola', price = 10 },
		},
		model = {
			`prop_vend_soda_02`, `prop_vend_fridge01`, `prop_vend_water_01`, `prop_vend_soda_01`
		}
	}
}
