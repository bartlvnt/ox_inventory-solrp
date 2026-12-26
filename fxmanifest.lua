fx_version 'cerulean'
use_experimental_fxv2_oal 'yes'
lua54 'yes'
game 'gta5'
name 'ox_inventory'
author 'Overextended'
version '2.48.3'
repository 'https://github.com/overextended/ox_inventory'
description 'Slot-based inventory with item metadata support'

dependencies {
    '/server:6116',
    '/onesync',
    'oxmysql',
    'ox_lib',
}

shared_script '@ox_lib/init.lua'

ox_libs {
    'locale',
    'table',
    'math',
}

server_scripts {
    '@oxmysql/lib/MySQL.lua',
    'init.lua'
}

client_scripts {
    'init.lua',
    -- SolRP: the player's interface style (SolRP / Lebegő) for the page (a copy of szn_sound's bridge).
    'solrp/style_bridge.lua',
    -- SolRP: the player's sound settings for the page (a copy of szn_sound's bridge).
    'solrp/sound_bridge.lua',
    -- SolRP: one's own character, the car or the person who is searched behind the open inventory.
    'solrp/stage.lua',
}

ui_page 'web/build/index.html'

files {
    'client.lua',
    'server.lua',
    'locales/*.json',
    'web/build/index.html',
    'web/build/assets/*.js',
    'web/build/assets/*.css',
    'web/build/assets/*.wav',
    'web/build/assets/*.webp', -- SolRP: the workbench, the shelf of a store
    'web/images/*.png',
    'web/images/small/*.webp',
    'modules/**/shared.lua',
    'modules/**/client.lua',
    'modules/bridge/**/client.lua',
    'data/*.lua',
}
