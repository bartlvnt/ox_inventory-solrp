// Copies the SolRP design system (tokens.css = fixed base, brands/ = brand layer, fonts) into this fork.
// The source of truth is design/ in the SolRP server repo; the copy is committed so the fork
// builds on its own. Run it after a token or font change:
//   node scripts/sync-design.mjs [path/to/rp-szerver/design]
// Without an argument it looks for the server repo next to this one (../../rp-szerver/design).
// Also copies, for the browser preview only (web/dev/, never committed): the street picture
// and the mockup item pictures.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = path.resolve(process.argv[2] ?? path.join(web, "../../rp-szerver/design"));
const target = path.join(web, "src/solrp/design");

if (!existsSync(path.join(source, "tokens.css"))) {
  console.error(`No tokens.css in ${source}. Pass the design folder as the first argument.`);
  process.exit(1);
}

const fonts = [
  "Manrope-VF.woff2",
  "BarlowCondensed-SemiBold.woff2",
  "BarlowCondensed-Bold.woff2",
  "BarlowCondensed-ExtraBold.woff2",
  // OFL: the license text travels with every copy of the fonts.
  "OFL-Manrope.txt",
  "OFL-Barlow.txt",
];

mkdirSync(path.join(target, "fonts"), { recursive: true });
copyFileSync(path.join(source, "tokens.css"), path.join(target, "tokens.css"));
// The brand layer: only the brand files tokens.css imports (brands/solrp.css, the default brand).
// Device brands (the phone's lumio.css, ironleaf.css) are not needed here.
mkdirSync(path.join(target, "brands"), { recursive: true });
const imported = [...readFileSync(path.join(source, "tokens.css"), "utf8").matchAll(/@import\s+url\("brands\/([\w-]+\.css)"\)/g)].map((m) => m[1]);
for (const brand of imported) {
  copyFileSync(path.join(source, "brands", brand), path.join(target, "brands", brand));
}
for (const font of fonts) copyFileSync(path.join(source, "fonts", font), path.join(target, "fonts", font));
// The player's interface style (SolRP / Lebegő): design/theme/theme.ts.
mkdirSync(path.join(target, "theme"), { recursive: true });
copyFileSync(path.join(source, "theme/theme.ts"), path.join(target, "theme/theme.ts"));
// The shelf (Polc) of the Lebegő inventory: the same as in the shop (szn_menus).
mkdirSync(path.join(target, "shelf"), { recursive: true });
for (const f of ["shelf.css", "ground.ts"]) copyFileSync(path.join(source, "shelf", f), path.join(target, "shelf", f));

const dev = path.join(web, "dev");
const preview = path.join(source, "mockups/img/street.jpg");
if (existsSync(preview)) {
  mkdirSync(dev, { recursive: true });
  copyFileSync(preview, path.join(dev, "preview.jpg"));
}
const items = path.join(source, "items");
if (existsSync(items)) {
  mkdirSync(path.join(dev, "items"), { recursive: true });
  for (const file of readdirSync(items)) {
    if (!file.endsWith(".png")) continue;
    copyFileSync(path.join(items, file), path.join(dev, "items", file));
    copyFileSync(path.join(items, file), path.join(web, "images", file)); // in the game, over the stock picture of the same name
  }
}

console.log(`Design synced from ${source}`);
