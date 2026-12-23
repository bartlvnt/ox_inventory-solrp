/**
 * The browser's own fetch, taken before anybody can take it away.
 *
 * ox_lib and ox_inventory empty window.fetch and XMLHttpRequest on purpose (their web/src/utils/fetchNui.ts), so that nothing else on the
 * page can call out, and keep the real one for themselves. That stays. Our shared modules (sound, theme) are not strangers there: they use
 * this one. It has to be the VERY FIRST import of the page's main.tsx, before anything that may import fetchNui:
 *
 *   import './solrp/design/net/fetch';
 *
 * Tested on the finished builds, started as the game starts them: node design/tools/game_start.mjs
 */
export const realFetch: typeof window.fetch = window.fetch.bind(window);
