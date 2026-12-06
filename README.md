# FBC Strakonice · Trenérské centrum

Webová aplikace pro trenéry a hráče. Běží jako statický web na **Vercelu**, data jsou v **Supabase**.

## Struktura

```
index.html            – kostra stránky, načítá styly a skripty v pořadí
css/app.css           – základní styly (barvy klubu, rozložení, komponenty); dále mobile.css, btp-trenink.css, animace.css
js/config.js          – připojení k Supabase (URL + anon klíč)
js/backend.js         – napojení na Supabase (databáze, přihlášení, soubory, stahování)
js/app/01-…56-*.js    – aplikace po sekcích (kalendář, hráči, kondice, taktika, chat…)
supabase/schema.sql   – tabulky a přístupová práva pro Supabase
vercel.json           – nastavení Vercelu (odkazy na nahrané soubory /_blob/…)
dev-server.mjs        – lokální náhled: `node dev-server.mjs` → http://localhost:5173
```

Soubory v `js/app/` se načítají v číselném pořadí a sdílí proměnné mezi sebou
(např. `S`, `html`, `put`, `patch` z 01–03 jsou dostupné všude). Při úpravách
nepřesouvej kód, který se spouští hned při načtení, do souboru s nižším číslem,
než má to, co používá.

Bez vyplněného `js/config.js` aplikace běží v **ukázkovém režimu** (demo data jen v prohlížeči).

## Zprovoznění

### 1. Supabase
1. Na https://supabase.com založ projekt (region např. Frankfurt).
2. **SQL Editor → New query**: vlož obsah `supabase/schema.sql`, dole přepiš `TVUJ@EMAIL.cz` na svůj e-mail a dej **Run**.
3. **Authentication → URL Configuration**:
   - *Site URL*: adresa webu na Vercelu (např. `https://fbc-trenerske-centrum.vercel.app`)
   - *Redirect URLs*: přidej tutéž adresu a `http://localhost:5173`
4. **Project Settings → API**: zkopíruj *Project URL* a klíč *anon public*.

### 2. Konfigurace
- `js/config.js`: vyplň `supabaseUrl` a `supabaseAnonKey`.
- `vercel.json`: nahraď `DOPLN-PROJEKT` za ID projektu (část URL před `.supabase.co`).

### 3. Vercel
Varianta A (GitHub): nahraj složku do repozitáře na GitHubu → na vercel.com *Add New → Project* → vyber repozitář → *Framework: Other*, bez build příkazu → Deploy.
Každý další push se nasadí sám.

Varianta B (příkazová řádka): `npx vercel` v této složce (poprvé se přihlásíš), pak `npx vercel --prod`.

### 4. Převod dat z Claude
V původním artefaktu: **Tým a nastavení → Stáhnout zálohu (JSON)**. V nové aplikaci tutéž zálohu nahraj přes import ve stejné sekci.
Trenérské účty se nepřevádí — trenéři se přihlásí e-mailem a přidáš je níže.

## Přístupy
- **Trenér (plný přístup)**: v Supabase SQL Editoru
  `insert into app_members (email, role) values ('trener@email.cz', 'editor');`
  Pak ho v aplikaci schválíš v *Tým a nastavení* (role, kategorie).
- **Hráč**: stačí, že se přihlásí e-mailem. Vidí zveřejněné tréninky a zapisuje jen svá data.
- Pokud nechceš, aby se mohl přihlásit kdokoli: Supabase → *Authentication → Sign In / Providers* → vypni *Allow new users to sign up* a uživatele zvi přes *Users → Invite*.

## Přístupová pravidla (stejná jako v Claude artefaktu)
| Data | Čtení | Zápis |
|---|---|---|
| vše | trenéři (`app_members`) | trenéři |
| `pub/*` (zveřejněné tréninky, soupiska) | každý přihlášený | trenéři |
| `px/<moje id>` (hráčský profil) | já | já |
| `data/users/<moje id>/*` (soukromé karty) | já | já |
