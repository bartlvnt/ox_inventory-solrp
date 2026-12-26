// Copies the SolRP design system (tokens, brands, fonts, the kit of the large screens, the sounds of the inventory) and the item
// pictures into this fork. The source of truth is design/ in the SolRP server repo, and so is the list of what is copied:
// this only calls its design/sync-design.mjs. The copy is committed, so the fork builds on its own.
//   node scripts/sync-design.mjs [path/to/rp-szerver/design]
// Also, for the browser preview only (web/dev/, never committed): what stands in for the game (places, a character, a car).
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = path.resolve(process.argv[2] ?? path.join(web, "../../rp-szerver/design"));

if (!existsSync(path.join(source, "tokens.css"))) {
  console.error(`No tokens.css in ${source}. Pass the design folder as the first argument.`);
  process.exit(1);
}
const done = spawnSync(process.execPath, [path.join(source, "sync-design.mjs"), "--only", "ox_inventory"], { stdio: "inherit" });
if (done.status) process.exit(done.status);

mkdirSync(path.join(web, "dev"), { recursive: true });
for (const [from, to] of [["mockups/img/street.jpg", "preview.jpg"], ["montazs/jatekmenu/emberek/kereskedo.webp", "them.webp"],
  ["menu/pictures/parkolohaz.webp", "parkolohaz.webp"], ["menu/pictures/utca.webp", "utca.webp"], ["menu/pictures/muhely.webp", "muhely.webp"], ["assets/autok/festheto/lorent-kep.webp", "auto-kep.webp"], ["assets/autok/festheto/lorent-lak.webp", "auto-lak.webp"]])
  if (existsSync(path.join(source, from))) copyFileSync(path.join(source, from), path.join(web, "dev", to));
console.log(`Design synced from ${source}`);
