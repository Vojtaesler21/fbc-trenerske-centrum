# FBC Strakonice · Trenérské centrum

Uživatel píše česky, odpovídej česky a stručně. Chce šetřit tokeny: **nečti celé soubory, hledej v `MAPA.md`** (`grep -n jméno MAPA.md`), pak čti jen konkrétní řádky (Read s offset/limit, nebo `sed -n`). Soubory v `js/app` mají dlouhé řádky — při grepu používej `cut -c1-250`.

## Graphify (mapa kódu, šetří tokeny)
- Nainstalovaný v `C:\Users\PC\.local\bin` (přidej do PATH). `graphify update .` obnoví graf (bez LLM, pár sekund; po větších změnách). Pak `graphify explain "jmenoFunkce"` = kde je, co volá a kdo ji volá; `graphify path "A" "B"`; `graphify query "otázka"`. Výstup `graphify-out/` se necommituje.
- Pozor: graf nevidí přepisy `X = function` v pozdějších souborech ani volání mezi soubory přes globální jména → u funkcí ověř i `grep -n "X = function" js/app/*.js`.

## Aplikace
- Preact + htm, **bez build kroku**. Klasické skripty `js/app/01…56-*.js` načítané v `index.html` sdílí globální jména (žádné moduly). Pozdější soubor smí dřívější `function X` jen **obalit** (`const _X = X; X = function (…) { … _X … }`). Když má funkce vypadat úplně jinak, uprav ji v jejím souboru — nikdy ji neprogramuj znovu v pozdějším souboru (vzniká mrtvý duplicitní kód). Nikdy nedeklaruj stejné top-level `const` ani `function` ve dvou souborech.
- `js/backend.js`: `window.claude` nad Supabase (tabulka `docs`: path `kolekce/id`, data jsonb; `doc_patch`; Realtime). `window.fbcSupabase` = klient.
- Store (`02`): `S.d.<kolekce>`, `put/patch/del` → fronta → cloud. `S.mode`: `cloud` (trenér) | `portal` (hráč, data v `px/<uid>`, tréninky z `pub/*`) | `local` (demo).
- Hráčská aplikace: `30`, `41`, `23` (`hydratePortal`, `portalWrite`). Trenérská navigace: `13`. Rekordy: `45`. Karta trenéra: `09` (údaje `staff/<uid>.card`, Tým → Trenéři, připomínka na Přehledu) + `55` (Moje karta). Složky cvičení dorostu, koš a videa: `74` (`cfg/cvslozky`, `drills.fid`, `drills.trash`). Rozestavení v zápase dorostu (1-3-1, 1-2-2, W 2-1-2): `75` (`lineups.forms`, útok `a` a obrana `d` nezávislé na `lines.slots`, `cfg/rozestaveni`), situace z playbooku: `76`. Zpřístupnění hráčům a kdo to otevřel: `77` (`lineups.share` → `pub/_lin_<id>`, hráč píše `px.in.form`) + `supabase/24-rozestaveni-hracum.sql`. Rozebraná videa k rozestavení nahrává trenér v aplikaci (`assets`, náhodný název v `cfg/rozestaveni.v`), do repa nepatří ani videa, ani odkazy. Katalog cviků: `16` + `43` + `46` (`EXERCISE_SEED`). Oznámení do telefonu: `47` + `sw.js` + `supabase/07-oznameni-push.sql` + `supabase/functions/push/index.ts`.
- CSS: `css/app.css` (základ), `mobile.css` (telefon), `btp-trenink.css`, `animace.css` (načítá se poslední; úpravy pro telefon dávej sem).

## Po každé změně (bez ptaní)
1. `node --check` změněných JS; ověř v náhledu (preview `fbc`, port 5173; cookie `fbc-local=1` = demo bez databáze; hráče simuluj: `S.d.px.local={ok:true,pid,card:{…}}; S.me.id='local'; S.mode='portal'; hydratePortal(); notify()`). V skrytém panelu neběží rAF → v testech `setTimeout`.
2. Commit jako Vojtaesler21 (nastaveno v repo configu), zpráva česky, končí `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. `git push` na `main` → Vercel nasadí sám (`npx --yes vercel@latest ls` = stav).
3. SQL / Edge Function: přes Supabase dashboard ve vestavěném prohlížeči (přihlášeno): SQL editor → `monaco.editor.getModels()[0].setValue(...)`, porovnej hash s lokálním souborem, Run (potvrď dialog „destructive“). Testy dat dělej v `do $$ … raise exception …$$` (vše se vrátí zpět).
4. Po větších změnách: `node tools/mapa.mjs` (obnoví `MAPA.md`).
5. Každou změnu viditelnou pro uživatele zapiš do `CHANGELOG` v `js/app/62-novinky-log-zmen.js` (datum, co, kde to najde; `p: 1` = i hráči). Stránka Novinky ukazuje jen posledních 7 dní, starší řádky při další úpravě smaž.

## Nikdy
- Nezadávej hesla, klíče ani tokeny; `service_role` klíč nikdy neukládej. Necommituj `.vercel`, `.claude/settings.local.json`, `*zaloha*.json` (osobní data).
- Oznámení posílá jen databáze těm, koho se týkají — při změnách chatu/tréninků zkontroluj spouštěč `docs_push`.
