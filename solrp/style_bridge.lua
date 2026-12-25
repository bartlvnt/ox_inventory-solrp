-- SolRP: the player's interface settings (style SolRP / Lebegő, size, comfort options) for this
-- resource's page. A copy of rp-szerver resources/[szn]/szn_sound/client/style_bridge.lua, not an
-- @include, so the start order in server.cfg does not matter. Keep the two in step.

RegisterNUICallback('szn:ui:get', function(_, cb)
    if GetResourceState('szn_sound') ~= 'started' then return cb({}) end
    cb(exports.szn_sound:GetUiPrefs())
end)

-- szn_sound fires this when it starts and on every change (a local event, never from the net).
AddEventHandler('szn_sound:ui', function(prefs)
    SendNUIMessage({ action = 'szn:ui', data = prefs })
end)

-- What came into the pockets or went out of them, in the Lebegő look: a plate among ox_lib's notices, with the name our page knows (Hungarian).
-- Only for the eyes: the page tells what the server has told it.
RegisterNUICallback('szn:item', function(d, cb)
    cb(1)
    if type(d) ~= 'table' or type(d.name) ~= 'string' or type(d.label) ~= 'string' then return end
    lib.notify({ item = { name = d.name, label = d.label, count = tonumber(d.count) or 1, out = d.out == true, picture = type(d.picture) == 'string' and d.picture or nil } })
end)

-- The weapon in the hand: its tile of the hotbar is white.
AddEventHandler('ox_inventory:currentWeapon', function(weapon)
    SendNUIMessage({ action = 'szn:hand', data = type(weapon) == 'table' and tonumber(weapon.slot) or false })
end)
