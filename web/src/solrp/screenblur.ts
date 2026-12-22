// Does the game blur itself behind the open inventory (convar inventory:screenblur, sent with "init")?
// Without it the glass of the "Lebegő" inventory has to be much darker (brands/solrp-lebego.css).
export function setScreenBlur(on: boolean | undefined) {
  document.documentElement.toggleAttribute('data-no-blur', on === false);
}
