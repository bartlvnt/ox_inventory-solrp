# ox_inventory – SolRP felület

Az [overextended/ox_inventory](https://github.com/overextended/ox_inventory) v2.48.3 kiadása, a SolRP kinézetével. A felület (`web/`) és az adatfájlok (`data/items.lua`, `data/shops.lua`, a fegyvernevek a `data/weapons.lua`-ban) a mieink; a `client.lua`-ban néhány kis, „SolRP” megjegyzéssel jelölt változás van. A leltár logikája (húzás, súly, a szervernek küldött üzenetek) az eredeti. A kinézet a SolRP szerver repójának `design/` mappáját követi (`DESIGN.md`, `tokens.css`, `mockups/leltar.html`).

## Mi változott

Elemenként haladunk. Ami nincs a táblázatban, az még a gyári kinézet.

| Hely | Változás |
|---|---|
| `src/solrp/design/` | A SolRP tokenek és betűk másolata. Ne kézzel szerkeszd, hanem a `scripts/sync-design.mjs` futtatásával frissítsd. |
| `vite.config.ts` | A betűk a CSS-be ágyazva, mert a kiadás `fxmanifest.lua`-ja csak a `build/assets/*.js` és `*.css` fájlokat szolgálja ki. |
| `src/main.tsx`, `src/App.tsx`, `src/solrp/demo.ts` | A tokenek betöltése. Böngészőben helyi háttérkép és magyar próbaadatok, a gyári angol minta és az internetről letöltött háttér helyett. |
| **1. Fő tárgylista:** `components/inventory/InventoryGrid.tsx`, `InventorySlot.tsx`, `InventoryHeader.tsx`, `components/utils/WeightBar.tsx`, `src/index.scss` | Sötét üvegkártya, fejlécben a cím és a súly („12,4 / 30 kg”), alatta a súly vonalmérője (90%-tól piros). 6 oszlopos rács, 4 sor látszik, a többi görgethető, a széle elhalványul. A tárgyhely csempe: kép, jobb felül a darabszám (készpénznél „$12 450”), alul a név, tartós tárgynál vékony vonal (25% alatt piros). Ráhúzáskor és húzás célhelyeként fehér keretet kap. A gyorssáv helyei (1–5) bal felül billentyűsapkát kapnak. A lap bal felső sarkában „Saját leltár”, a karakter neve és szerver-azonosítója, jobb felül „Esc Bezárás”. A saját leltár kártyacíme mindig „Zsebek”. A tárgy súlya kikerült a csempéről. |
| **2. Második panel:** `src/solrp/panels.ts`, `InventoryGrid.tsx` (`side`), `InventorySlot.tsx` | A jobb oldali kártya címe a típusból jön: Csomagtartó / Kesztyűtartó (alcím „Jármű” és rendszám-címke), A földön (új és meglévő), Kuka, Bizonyítéktár, raktár (a neve, utolsó szava színátmenetes), bolt, munkapad, átkutatott játékos (a neve, „Átkutatás”). Súlykorlát nélküli panelnél (bolt, munkapad) a vonal helye üres marad, így a két kártya egy magasságban kezdődik. Boltban az elfogyott tárgy „Elfogyott” feliratot kap az ár helyett. A billentyűsapka csak a saját zsebeken látszik. |
| **3. Tárgy részletei:** `components/inventory/SlotTooltip.tsx`, `components/utils/Tooltip.tsx`, `src/solrp/craft.ts` | Sötét üvegkártya (két kártyaréteg, hogy a leltár fölött is olvasható legyen): név, súly (a halomé, darabszámmal), leírás, állapot vonalmérővel (25% alatt piros), sorozatszám és a többi metaadat magyar címkével. Munkapadon minden alapanyag kép, név és „van / kell” sorral; ami hiányzik, piros, fent „N hiányzik”. A számolás a gyári `canCraftItem` tükre (`solrp/craft.ts`). Boltban készlet, ár (piszkos pénz levendulával, `--color-dirty`), és „Ehhez magasabb rang kell”, ha a rang miatt zárolt. A kártya mindig a képernyő közelebbi széle felé nyílik, így nem takarja a középső oszlopot. |
| **4. Gyorstárgysor:** `components/inventory/InventoryHotbar.tsx`, `src/index.scss` | A játék fölött (TAB, 3 mp-ig) középen lent öt 64-es csempe, 40 px-re az aljától, a mockup szerint: billentyűsapka, kép, darabszám (csak 1-nél több), név, tartósságcsík. A csempe a kártya sötét üvege, mert nincs mögötte leltárkártya. Halványulva csúszik be és ki. A súly kikerült róla. A tárgykép mögött halvány fény (`--glow-item`), a leltár csempéin is, hogy a sötét tárgyak ne olvadjanak bele. |
| **5. Mennyiség- és helyi menü:** `InventoryControl.tsx`, `UsefulControls.tsx`, `InventoryContext.tsx`, `components/utils/menu/Menu.tsx`, `src/index.scss` | Középső oszlop a mockup szerint (120 px, a rácsok tetejével egy vonalban): „Mennyiség” mező magyar ezres tagolással (10 000), alatta „0 = az egész halom”, és három szellemgomb: Használat, Átadás (ezekre húzható a tárgy, ráhúzáskor fehér keret), Bezárás. Helyi menü (jobb klikk): kis sötét üvegkártya, a sor ráhúzáskor fehéres; a beágyazott menü nyila vonalas ikon. Jobb alsó sarokban kerek üveggomb vonalas „i” ikonnal; a „Hasznos billentyűk” kártya billentyűsapkákkal, magyar gombnevekkel (Jobb klikk, Alt + Bal klikk …), az emoji nélkül. |
| **Tárgyértesítések:** `components/utils/ItemNotifications.tsx`, `src/index.scss` | A játék fölött, középen a gyorssáv helye fölött kis értesítő-lapkák (`--color-notice`): tárgykép a halvány fénnyel, a művelet címkeként (Bekerült, Kikerült, Használva, Elrakva, Előveve), utána „1× Víz”. A magyar igék a felületen vannak, mert a Lua oldali fordítás („Törölve”, „Adva”) félrevezető. |

## Két stílus: SolRP és Lebegő

A játékos választja a szerveren (`/stilus` vagy a „Hang” oldal, szn_sound); a leltár azonnal követi (`src/solrp/design/theme/theme.ts`, a szerver repójából másolva). Mindkét elrendezés megmarad, a stílus dönt (`components/inventory/index.tsx`).

- **SolRP:** a két kártya és a középső oszlop, ahogy eddig.
- **Lebegő** (`src/solrp/lebego/`, rp-szerver `design/DESIGN.md` 11.5, 2026. 12. 26.): nincs ablak. Zsebek (`Pockets.tsx`), csomagtartó és más tárolók (`Pair.tsx`), motozás (`Person.tsx`), raktár a rajzolt polcon (`Rack.tsx`), munkapad (`Bench.tsx`). Ami közös (kijelölés, billentyűk, műveletek, elemek): `board.tsx`; egy rekesz: `Place.tsx`. A húzás, a kattintások és a szervernek küldött üzenetek a gyári rekeszé és a `dnd/*.ts`-é.
- **Ami a lap mögött áll** (a saját karakter, az autó, a motozott ember): `solrp/stage.lua` megkérdezi a `szn_menus`-t, mielőtt a játék elmosódna; a `client.lua`-ban ezért három helyen az elmosás helyett ez áll, bezáráskor pedig a párja. Ha a `szn_menus` nem fut, minden a régi. Az oldal: `src/solrp/scene.ts`.
- Böngészőben: `?demo=terv-zsebek&theme=lebego`, `terv-csomagtarto`, `terv-motozas`, `terv-raktar`; `&karakter=0`: kamera nélkül.
- A stílust a `solrp/style_bridge.lua` adja át (a szn_sound bridge-ének másolata, így az indítási sorrend nem számít); a manifest tölti be.

## Prémium UI, 1. lépés (`premium-ui` ág, 2026. 12. 22.)

A narancs–pink átmenet csak a fő gombon van („ezt nyomd meg most”), sötét felirattal. Címek, kijelölések, vonalak fehérek; hibánál a piros mellett háromszög is van; a legkisebb betű 1080p-n 19 px (Manrope), illetve 20 px (Barlow Condensed). A Lebegő az alapértelmezett stílus. Szabályok: rp-szerver `design/DESIGN.md` 10., ellenőrzés: `node design/tools/premium_check.mjs --contrast` ugyanott. Ha a fenti leírás színátmenetes címet vagy kijelölést említ, az a `lebego` ág állapota. Vissza: `git checkout lebego`.

**2026. 12. 24. óta a Lebegőben a fő gomb fehér** (rp-szerver `design/DESIGN.md` 11.2); a narancs–pink ott az ünnepé és a logóé, ebben a forkban nem jelenik meg. A SolRP-nézet nem változott.

## Fejlesztés böngészőben (Mac)

```sh
cd web
npx bun@1 install --frozen-lockfile
node scripts/sync-design.mjs ../../rp-szerver/design   # tokenek, betűk, helyi háttér és mockup-tárgyképek
npx vite --port 5193
```

Próbák:
- http://127.0.0.1:5193/?demo=leltar: zsebek és csomagtartó a mockup tárgyaival;
- `?demo=leltar-tele`: majdnem tele zseb, piros súlycsík;
- tárgyértesítések: `?demo=ertesites`;
- gyorstárgysor: `?demo=gyorssav` (1,5 mp múlva jelenik meg, 3 mp-ig látszik);
- második panel: `?demo=csomagtarto`, `kesztyutarto`, `fold`, `fold-targyakkal`, `raktar`, `bolt`, `munkapad`, `kutatas`.

A `web/dev/` mappa (háttér, a mockup tárgyképei, képernyőképek a `dev/kepek/`-ben) csak helyben van, nem kerül a repóba és a buildbe.

## Telepítés a szerverre

A szerver repójának telepítője másolja fel (`tools/telepit.ps1`, leírás: `docs/ox_lib-telepites.md` ugyanott): ellenőrzi a gyári verziót (v2.48.3), ment, és átviszi, amit ez a fork megváltoztatott. A `web/build` készen van a repóban, a szerverre nem kell Node; változtatás után `npm run build`, és a `web/build`-et is commitold. A tárgyképeket (`web/images`) és a `data/` három fájlját is viszi. Vissza: ugyanaz a script `-Vissza` kapcsolóval.

## Upstream frissítés átvétele

```sh
git fetch upstream --tags
git checkout premium-ui
git rebase --onto vX.Y.Z v2.48.3  premium-ui   # vX.Y.Z: az új hivatalos kiadás
```

- Ütközés akkor lehet, ha az új kiadás ugyanazt a felületfájlt módosította, mint mi. Ilyenkor a gyári változást kézzel átvesszük.
- Utána ellenőrizd, hogy a NUI-üzenetek alakja (`client.lua`, `modules/` → `src/typings/`) nem változott-e.
- Írd át ebben a README-ben az alapverziót, és a szerver `CLAUDE.md`-jében az ox_inventory verzióját.

## Tárgyak, boltok, nevek

- **`data/items.lua`: a SolRP tárgylistája**, magyar nevekkel. Minden tárgy mellett ott van, melyik resource használja. A gyári minta és a Qbox-recept listája helyére lép.
- **`data/shops.lua`:** a `General`, `Liquor`, `YouTool`, `Ammunation` és `BlackMarketArms` kikerült, ezeket a `szn_shops` és a `szn_robbery` váltja ki. A `PoliceArmoury` maradt, civil fegyverengedély nélkül, bilinccsel és bizonyítéktasakkal.
- **`src/solrp/labels.ts`** ugyanazokat a neveket adja a felületen, így egy visszakerült angol lista mellett is magyar marad. A `\u00ad` jel azt mutatja, hol törhet meg egy hosszú szó.
- **Ellenőrzés** a szerver repójából: `lua tools/items_check.lua` (megvan-e minden tárgy, a képe, és egyezik-e a neve). Minden tárgy egyszerre a böngészőben: `?demo=osszes-targy`.
- **A rácsban nincs levágott név:** ami egy sorba nem fér, két sorba kerül, és a kép fölötte kicsit kisebb. A pénz jelvénye nem lóg a képre, 1,3×-os méretnél sem.

## Shadow-teszt 1., 17. pont: egymásra csúszó feliratok

- **Bal fent** („Identification card” a „Saját leltár” címen): ez a tárgy-tooltip volt. A helyét csak az egérmozgás állította be, így ha a leltár egy álló kurzor alatt nyílt, a (0, 0) pontban jelent meg. Most a `mouseover` is beállítja, és amíg nincs ismert egérpozíció, a tooltip nem jelenik meg (`components/utils/Tooltip.tsx`). Mindkét stílusban érvényes.
- **Jobb fent** (a pénz az „ESC Bezárás” és a „Bank” sor fölött): ez a HUD volt, amely átlátszott a leltáron. A szn_hud mostantól elrejtőzik, amíg egy felületnek kurzora van (14. pont).

## Shadow-teszt 1., 23. pont: üres „A földön” panel

- **Ok:** a gyári ox_inventory a TAB-ra csak akkor nyitja meg a letett tárgyakat, ha a játékos 1,2 m-en belül van, és ha ez a legközelebbi pont. Messzebbről egy új, üres letevőhelyet nyit (`newdrop`), ezért látszott az üres „A földön” panel. Ez nem hiba, hanem a gyári működés: oda lehet áthúzni, amit le akarsz tenni.
- **Javítás** (`client.lua`, a TAB-billentyű): a legközelebbi letett tárgy 2 m-ről is megnyílik. Ha 2 és 8 m között van, egy értesítés szól, hogy menj közelebb. A szerver ugyanúgy maga ellenőrzi a távolságot, a kliens nem dönt semmiről.
- **Teendő a Shadow-n:** letenni egy tárgyat, egy-két lépést hátrálni, TAB. Ellenőrizni, hogy a tárgy megjelenik-e, illetve 3–5 m-ről jön-e az értesítés.
