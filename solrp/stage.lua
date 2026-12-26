-- SolRP: what stands behind the open inventory in the "Lebegő" style. The camera and the copy of the character are szn_menus' (client/pockets.lua); here
-- they are only asked for before the game is blurred, and the page is told whether they came. Without szn_menus nobody answers, and it is as it was.
-- Local events, never from the net. Nothing is decided here.

local Utils = require 'modules.utils.client'
local on, open = '', false

local function tell(car) SendNUIMessage({ action = 'szn:stage', data = { on = on, car = car } }) end

SolrpStage = {}

--- `right`: the other inventory, `data`: what it was opened with. Blurs the game when nothing stands behind the page.
function SolrpStage.open(right, data)
    local kind, entity = right.type, nil
    if kind == 'trunk' and type(data) == 'table' then
        entity = data.entity or data.netid and NetworkGetEntityFromNetworkId(data.netid)
    elseif kind == 'glovebox' then
        entity = cache.vehicle
    elseif kind == 'otherplayer' then
        local player = GetPlayerFromServerId(tonumber(right.id) or -1)
        entity = player ~= -1 and GetPlayerPed(player)
    end
    if not entity or entity == 0 or not DoesEntityExist(entity) then entity = nil end
    local before, answer, name = on, nil, nil
    on, open = '', false
    local listener = AddEventHandler('szn_inventory:stage', function(what, car) answer, name = what, car end)
    TriggerEvent('szn_inventory:open', kind, entity) -- a local event: whoever listens has answered when this returns
    RemoveEventHandler(listener)
    on, open = type(answer) == 'string' and answer or '', true
    tell(name)
    if on == '' then
        if client.screenblur then Utils.blurIn() end
    elseif before == '' and client.screenblur then
        Utils.blurOut() -- it was open over the blurred game a moment ago
    end
end

function SolrpStage.close()
    if not open then return end
    on, open = '', false
    TriggerEvent('szn_inventory:close')
end

-- The picture is lost while the inventory is open (hurt, walked away): the blurred game takes its place.
local function lost()
    if not open or on == '' then return end
    on = ''
    tell()
    if client.screenblur then Utils.blurIn() end
end
AddEventHandler('szn_inventory:stage', function(what) if what == '' then lost() end end)
-- Whoever held the camera has stopped, and cannot say it any more.
AddEventHandler('onResourceStop', function(name) if name == 'szn_menus' then lost() end end)
