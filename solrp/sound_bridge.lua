-- SolRP: the player's sound settings (volumes of the "Hang" page) for this resource's page. A copy of rp-szerver
-- resources/[szn]/szn_sound/client/nui_bridge.lua, not an @include, so the start order in server.cfg does not matter.
-- Keep the two in step.

RegisterNUICallback('szn:sound:get', function(_, cb)
    if GetResourceState('szn_sound') ~= 'started' then return cb(false) end
    cb(exports.szn_sound:GetSettings())
end)

AddEventHandler('szn_sound:settings', function(settings)
    SendNUIMessage({ action = 'szn:sound', data = settings })
end)
