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
