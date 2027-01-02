/* 62 · Novinky: log změn aplikace. Každá nová verze sem přidá řádky (datum, co, kde to najdeš);
   ukazují se jen posledních 7 dní, starší zmizí samy. p: 1 = týká se i hráčů. */
const CHANGELOG = [
  { d: '2027-01-02', t: 'Lajny nahoře v sestavě, útok a obrana jsou na sobě nezávislé. Když změníš hráče na jednom místě, ostatní dvě zůstanou, jak jsi je nastavil.', kde: 'Zápas → Sestava na zápas → Rozestavení' },
  { d: '2027-01-01', t: 'Rozestavení na zápas zpřístupníš hráčům jedním tlačítkem. Na obrazovce Dnes uvidí svůj post a úkoly a ty vidíš, kdo si to otevřel a kolik času na tom strávil.', kde: 'Zápas → Sestava na zápas → Hráči · Hráč → Dnes', p: 1 },
  { d: '2027-01-01', t: 'Zápas dorostu ukazuje rozestavení podle hráčského playbooku: útok 1-3-1 s rozehrávkou, příklady proběhů a rotací na videích z našich zápasů a repressingem, obranu 1-2-2 pro 1. lajnu a W pro 2. lajnu, na polovině soupeře i na naší. Každý post má svůj úkol a každému hráči můžeš připomenout jeho dovednost (vidí ji jen on), do sestavy přidáš náhradníky, přes „Podívat se jako hráč“ si projdeš, co uvidí hráč, hráče na postu vyměníš klepnutím. 3. lajnu přidáš, až ji budeš mít.', kde: 'Kalendář → zápas → Obsah → Sestava na zápas → Rozestavení' },
  { d: '2027-01-01', t: 'Rekordy jsou jen v silové přípravě. Když máš přepnuto na Florbal, na Přehledu ani na hráčské obrazovce Dnes se neukazují.', kde: 'Menu → Silová příprava → Přehled · Kondice a fyzio → Výkon → Rekordy', p: 1 },
  { d: '2026-12-31', t: 'Cvičení dorostu jsou ve složkách podle bloků tréninku, herního rozestavění, dovedností a zápasů. Složky si vytvoříš, přejmenuješ i přesuneš a cvičení mezi nimi přehodíš jedním klepnutím. Stejné složky uvidíš i při skládání tréninku.', kde: 'Knihovna → Florbalová cvičení → Složky dorostu' },
  { d: '2026-12-31', t: 'Videa z XPS se přehrají přímo u cvičení. Smazané cvičení jde nejdřív do koše, odkud ho obnovíš.', kde: 'Florbalová cvičení → cvičení · Složky dorostu → Koš' },
  { d: '2026-12-28', t: 'Dorostenci a Starší žáci mají akční plán: florbalové silné a slabé stránky označíš klepnutím, ze slabé uděláš bod plánu s úkolem, termínem a průběžnými záznamy. Plán jde ukázat i hráči.', kde: 'Hráči → hráč → Akční plán · Hráči → Akční plány' },
  { d: '2026-12-27', t: 'Tabule se na telefonu otevře přes celou obrazovku: velké hřiště, dole nástroje na palec, kroky animace a Přehrát. Jde to i s telefonem na šířku.', kde: 'Trénink → cvičení → Upravit diagram · Taktika · Florbalová cvičení' },
  { d: '2026-12-27', t: 'Hotový diagram nebo animaci ukážeš hráčům přes celou obrazovku.', kde: 'U diagramu → Celá obrazovka' },
  { d: '2026-12-27', t: 'Šéftrenér má u trenérů záznamy schůzek po kategoriích: co se zlepšilo, co funguje, co se přenáší do zápasu, co nefunguje, co upravit a úkoly do dalšího měsíce. Přepis nahrávky rozdělí do bodů. Ostatním se schůzky neukazují.', kde: 'Trenéři → Schůzky' },
  { d: '2026-12-27', t: 'Rozbory videí z Claude se vloží do aplikace, datum a soupeř se doplní z textu a rozbor se připojí k zápasu ze stejného dne.', kde: 'Florbal → Rozbory videí · Zápas → Hodnocení' },
  { d: '2026-12-27', t: 'Opraveno: záložka Maximálky u hráče s naměřenou rychlostí činky padala a pak nešel otevřít profil žádného hráče.', kde: 'Hráči → hráč → Maximálky' },
  { d: '2026-12-26', t: 'Hráč bez signálu: wellness, RPE i odcvičené série se uloží v telefonu a odešlou se samy po připojení, i když mezitím aplikaci zavřeš.', kde: 'Hráčská aplikace', p: 1 },
  { d: '2026-12-26', t: 'Série odškrtnutá těsně před odchodem z tréninku se už neztratí. Ukazatel postupu dojde na 100 % i s rozcvičovacími sériemi.', kde: 'Trénink', p: 1 },
  { d: '2026-12-26', t: 'Vlastní trénink: do historie se ukládají i cviky přidané během tréninku a trénink, který se po 5 h sám ukončí, už nezmizí.', kde: 'Hráč → Trénink', p: 1 },
  { d: '2026-12-26', t: '„Nezobrazovat mě v žebříčcích“ a čas ranní připomínky wellness se teď opravdu uloží.', kde: 'Hráč → Profil', p: 1 },
  { d: '2026-12-26', t: '„Dnes ještě necvičili“ vynechá omluvené, chybějící a zraněné. Odznak za docházku 100 % počítá jen svůj měsíc.', kde: 'Přehled' },
  { d: '2026-12-23', t: 'Po tréninku se povinně vyplní RPE 1–10 a známka trenérovi 1–5 (anonymně); dokud to není, aplikace jinam nepustí. Kdo nebyl, klepne na „Nebyl(a) jsem“.', kde: 'Hráčská aplikace po tréninku', p: 1 },
  { d: '2026-12-23', t: 'Kdo právě trénuje, je na soupisce nahoře se štítkem „teď trénuje“. Nový florbal v po, út a čt má rovnou obvyklý čas.', kde: 'Hráči · Kalendář' },
  { d: '2026-12-23', t: 'Přehled: „Návrhy úprav“, „Dnes ještě necvičili“ a „Bez zlepšení 2 týdny“ jsou jen v Silové přípravě a sbalené na jeden řádek (klepnutím rozbalíš).', kde: 'Přehled → Silová příprava' },
  { d: '2026-12-23', t: 'Přepínač Florbal / Silová příprava v menu a na obrazovce Dnes: silovka se ukáže sama ve středu 15–20 h, kolem týmového gymu a v čase rezervace gymu, jinak florbal. Přepnout jde kdykoli.', kde: 'Menu · Hráč → Dnes', p: 1 },
  { d: '2026-12-23', t: 'Reporty mají hotové vzory (ranní připravenost, zátěž, zdravotní tým, rozvoj, zápasový týden, posty, nominace) a nové karty: výkyvy zátěže, dostupnost, kde to bolí, zápasový týden.', kde: 'Menu → Reporty' },
  { d: '2026-12-23', t: 'Vlastní reporty: poskládáš si stránku z karet (připravenost, zátěž a ACWR, docházka, testy, porovnání…), uložíš pod názvem a vidí ji trenéři; počítá se vždy z aktuálních dat.', kde: 'Menu → Reporty' },
  { d: '2026-12-23', t: 'Odcvičené tréninky jsou v měsíčním kalendáři: tečka za každý trénink (zelená = zapsáno), klepnutím na den se ukážou jeho tréninky.', kde: 'Odcvičené tréninky', p: 1 },
  { d: '2026-12-23', t: 'Přehled hráče je čistší: trénink z minula, který už hráč odcvičil a zapsal RPE, z Dnes zmizí. Zůstane jen ten, u kterého ještě chybí „Zapsat RPE“ (hotové najde v záložce Plán).', kde: 'Hráč → Dnes', p: 1 },
  { d: '2026-12-23', t: 'Trénink určený vybraným hráčům (individuální, jednomu i více) se hráčům ukáže sám, bez zapínání „Zpřístupnit hráčům“. Nedokončený individuál na dnes hráči po otevření aplikace vyskočí přes celou obrazovku – odklikne ho („Teď ne“) nebo rovnou začne.', kde: 'Trénink → Hráči', p: 1 },
  { d: '2026-12-23', t: 'Individuální trénink (jeden hráč) se v „Dnes ještě necvičili“ ukáže celý den, i když má zadaný čas – nečeká se, až čas nastane.', kde: 'Přehled → Dnes ještě necvičili' },
  { d: '2026-12-23', t: 'Když v tréninku vybereš jediného hráče (individuální trénink), výchozí čas 16:00 / 17:30 se sám smaže – trénink je bez přesného času. Ručně zadaný čas zůstane.', kde: 'Trénink → Hráči' },
  { d: '2026-12-23', t: 'Rozdělaný trénink se po 5 h bez zápisu sám odevzdá (dřív 3 h); hráč se k němu může vrátit a upravit ho. Individuální trénink na dnes vyskočí hned po otevření aplikace (po ranním wellness) a v Dnes je nahoře se značkou „Pro tebe“.', kde: 'Hráč → Dnes', p: 1 },
  { d: '2026-12-23', t: 'Trénink v hráčské aplikaci je přehlednější: každý cvik je samostatná karta s odstupem, štítek metody (HE, RE, GPP…) už na telefonu nemizí v tečku, hlavička tabulky se nepřekrývá (série = #).', kde: 'Hráč → Dnes → trénink', p: 1 },
  { d: '2026-12-26', t: 'Přípravka, Elévové a Mladší žáci mají jednoduchý režim: přehled s dvouměsíčním zaměřením, evidenci všech tréninků (florbal i pohybovka) a docházku na jedno klepnutí. Bez kondice, zátěže a reportů.', kde: 'Vyber kategorii nahoře → Přehled' },
  { d: '2026-12-26', t: 'Trénink, který trenér pošle přes WhatsApp, zkopíruješ a vložíš. Datum, čas, kategorie, trenér a cvičení se z textu doplní samy.', kde: 'Mladší kategorie → Přehled → Vložit z WhatsAppu' },
  { d: '2026-12-26', t: 'Reporty jsou jen pro Starší žáky a Dorostence.', kde: 'Reporty' },
  { d: '2026-12-26', t: 'Florbalový trénink je přehlednější: nahoře krátký souhrn s hlavním a vedlejším fokusem a trenérskými poznámkami, plán má zobrazení Přehled a Podrobně, klepnutím na cvičení ho ukážeš přes celé okno a listuješ dál, minuty jdou měnit rovnou a na počítači je vedle plánu zásobník, ze kterého přidáš cvičení jedním klepnutím.', kde: 'Kalendář → trénink' },
  { d: '2026-12-26', t: 'Florbalový trénink napsaný na papíře opíšeš najednou: co řádek, to cvičení i s minutami („Střelba 15“). Před vložením vidíš, jak to aplikace přečetla. Jednotlivé cvičení přidáš řádkem dole pod plánem.', kde: 'Kalendář → trénink → Přepsat z papíru' },
  { d: '2026-12-21', t: 'Zdravotní záznamy (zranění, nemoci) čtou i v databázi jen role se zdravotním oprávněním (podle Nastavení → role); ostatním trenérům je databáze nepustí.', kde: 'Nastavení → role' },
  { d: '2026-12-21', t: 'Telefon: dlouhé názvy a jména se zalamují a nepřetékají ani na nejužším displeji, větší klikací plochy (Vše, řazení tabulek, barva vzhledu), ikonová tlačítka mají popisky, pomalý signál nezdržuje start (po 7 s se použije uložená kopie).', kde: 'celá aplikace' },
  { d: '2026-12-21', t: 'Opraven přihlašovací formulář „Kdo jsi? – hráč / trenér“ pro nové uživatele: přepisovala ho úvodní prohlídka hráče, takže se nový trenér nemusel dostat k registraci.', kde: 'První přihlášení' },
  { d: '2026-12-21', t: 'Přehled: nahoře nová karta „Dnes“ (dnešní tréninky s časem, skupinou a místem; když je volno, ukáže nejbližší další), pod ní zápas a až potom upozornění.', kde: 'Přehled' },
  { d: '2026-12-21', t: 'Kalendář na telefonu: záhlaví zabírá méně místa (Nový trénink + malé ikony vedle), rychlejší start aplikace.', kde: 'Kalendář' },
  { d: '2026-12-21', t: 'Cviky v bloku jdou posouvat nahoru a dolů a duplikovat (kopie i se sériemi).', kde: 'Trénink → cvik → rozbalit → šipky a Duplikovat' },
  { d: '2026-12-21', t: 'Při psaní názvu cviku se zase ukazuje nabídka cviků ze zásobníku (psaní ji už nezavře). Rozepsaný text se neztrácí ani v dalších polích aplikace.', kde: 'Trénink → název cviku' },
  { d: '2026-12-21', t: 'Individuální tréninky a jednotky programů už nemají pevný čas (dřív 16:00); čas si případně doplníš ručně.', kde: 'Hráč → Trénink, Kondice → Programy' },
  { d: '2026-12-21', t: 'Dlouhý program: v seznamech je jen nejbližší jednotka a poznámka, kolik dalších je v kalendáři.', kde: 'Kondice → Tréninky, Můj trénink' },
  { d: '2026-12-21', t: 'Plánování cviku: po výběru metody se samy nastaví série a rozsah opakování (HE 2× 4–7, RE 2× 6–12, GPP 3× 15–30, ME a DE jako dřív) a hned se přednastaví RIR/RPE; rozsah můžeš kdykoli přepsat v poli „Rozsah opakování“.', kde: 'Trénink → cvik → typ (ME/HE/RE…)' },
  { d: '2026-12-21', t: 'Přehled je kratší (třikrát): týdenní report, liga, statistiky hráčů, rekordy, odznaky a žebříčky jsou na nové stránce Statistiky (dlaždice na Přehledu a v menu pod Další).', kde: 'Přehled → Statistiky a žebříčky' },
  { d: '2026-12-21', t: 'Menu je kratší: nahoře Přehled, Kalendář, Hráči, Kondice, Chat, Tým a nastavení; Knihovna (Taktika, Cvičení, Cviky); a sbalené „Další“ (Můj trénink, Moje karta, Novinky, Trenéři, Návody, Nápady).', kde: 'Boční menu' },
  { d: '2026-12-21', t: 'Nový trénink: klepneš na + u dne v kalendáři (nebo na „Nový trénink“), vybereš skupinu a typ a dáš Vytvořit — obsah doplníš až v tréninku.', kde: 'Kalendář → + u dne' },
  { d: '2026-12-21', t: 'Hráč: po vyplnění wellness se dnešní tréninky (individuál, týmový, ve středu obě skupiny) ukážou velkými kartami přes celou obrazovku — stačí klepnout na svůj. Trenér: hlavička tréninku je jednoduchá: název, jeden řádek s termínem a stav; datum, čas, místo, zaměření, vzkaz a „Každou středu 2×“ jsou pod „upravit“; opravený přepínač středy.', kde: 'Hráč: po wellness; Trenér: detail tréninku', p: 1 },
  { d: '2026-12-21', t: 'Hráč: po vyplnění wellness se dnešní tréninky (individuál, týmový, ve středu obě skupiny) ukážou velkými kartami přes celou obrazovku — stačí klepnout na svůj. Trenér: formulář tréninku je kratší, zaměření, vzkaz a „Každou středu 2×“ jsou ve sbalitelném „Další nastavení“; opravený přepínač středy.', kde: 'Hráč: po wellness; Trenér: detail tréninku', p: 1 },
  { d: '2026-12-16', t: 'Telefon na šířku: editor hřiště má vlevo jen panel nástrojů (zůstává při posouvání), vedle něj co největší hřiště; kroky, poznámky a vlastnosti jsou pod hřištěm. Kalendář na telefonu: nahoře dny, dole jen vybraný den.', kde: 'Cvičení → hřiště; Kalendář' },
  { d: '2026-12-16', t: 'U každého cviku je tlačítko ▶ YouTube (hledání techniky) a trenér může přidat vlastní odkazy („+ odkaz“) — uvidí je všichni hráči u cviku.', kde: 'Trénink → u cviku; Knihovna', p: 1 },
  { d: '2026-12-16', t: 'Jednotné názvy cviků: hlavní cvik + variace v závorce (např. Bench Press (Close Grip), Bench Press (Chains)), jednoručky jako „DB …“. Pin press, floor press apod. zůstávají samostatné. Starý katalog sjednotí tlačítko „Sjednotit názvy cviků“ (nejdřív stáhne zálohu).', kde: 'Knihovna → Cviky' },
  { d: '2026-12-16', t: 'Kalendář: trénink, který se právě cvičí, má červené „● běží“. V tréninku zapni „Každou středu 2×“ a nejbližší středu se sám zkopíruje na 17:00–18:30 a 18:30–20:00 (dvě skupiny). V Živém pohledu trenér u každého cviku vidí série hráčů živě a může cvičit s nimi.', kde: 'Kalendář; Trénink → Živý pohled' },
  { d: '2026-12-16', t: 'Trenér: u tréninku nová záložka Živý pohled. Trénink vypadá jako u hráče a úpravy (vyměnit cvik, přidat/odebrat sérii, změnit metodu, rozsah opakování, přidat/odebrat cvik) se ukládají rovnou do plánu pro všechny hráče. Sérii jde smazat i potáhnutím doleva (i přes políčka).', kde: 'Trénink → Živý pohled', p: 1 },
  { d: '2026-12-16', t: 'Oprava: při plánování tréninku už nemizí rozepsané texty a čísla (ukládají se hned při psaní), nemusí se psát znovu. Rozepsaný trénink bez zápisu 3 hodiny se sám ukončí.', kde: 'Trénink → plánování; Můj trénink', p: 1 },
  { d: '2026-12-16', t: 'Trénink: v menu ••• u cviku jde změnit metodu (Max Effort ↔ Heavy Effort, Repeated, DE, GPP) a nastavit rozsah opakování (např. 8-10). Při tréninku ve dvou kamarád vidí tvoje zahřívací série (W) i plán opakování. Trenér vidí v kartě cviku živě série všech hráčů.', kde: 'Trénink → ••• u cviku; Trenér → karta cviku', p: 1 },
  { d: '2026-12-09', t: 'WHOOP přímo: hráč ťukne na Připojit WHOOP a spánek, HRV, klidový tep a recovery se načítají samy (předvyplní se ve wellness). Funguje, až správce zadá klíče WHOOP v Supabase.', kde: 'Profil → Údaje → Apple Zdraví / WHOOP' },
  { d: '2026-12-09', t: 'Vzkaz pro hráče je přímo v hlavním formuláři tréninku. Hráč ho vidí nahoře v tréninku a přijde mu oznámení (i když vzkaz změníš).', kde: 'Trénink → 📣 Vzkaz pro hráče', p: 1 },
  { d: '2026-12-09', t: 'Stroj obsazený? V menu cviku jsou 2–3 podobné cviky na jiné vybavení, ťuknutím cvičíš náhradu.', kde: 'Můj trénink → ⋯ u cviku', p: 1 },
  { d: '2026-12-09', t: 'Na konci tréninku mapa svalů: co jsi dnes zatížil a kolik sérií.', kde: 'Konec tréninku', p: 1 },
  { d: '2026-12-09', t: 'Rekord jako obrázek: ťukni na 🏅 u série a sdílej kartu do story nebo zpráv.', kde: 'Můj trénink → 🏅', p: 1 },
  { d: '2026-12-09', t: 'Hodnocení tréninku pěti hvězdami (anonymně, trenér vidí jen průměr).', kde: 'Konec tréninku', p: 1 },
  { d: '2026-12-09', t: 'Apple Zdraví / WHOOP: zkratka v iPhonu ráno pošle spánek, HRV a tep, hodiny spánku se předvyplní ve wellness.', kde: 'Profil → Údaje → Apple Zdraví', p: 1 },
  { d: '2026-12-09', t: 'Návrhy úprav hlídají i spánek: kdo spal pod 6 h, dostane návrh −10 %. Nic se nemění, dokud nepotvrdíš.', kde: 'Přehled → Návrhy úprav' },
  { d: '2026-12-09', t: 'Rozsah opakování (např. 8–12) zadáš jedním polem pro celý cvik. Hráč ho vidí u cviku pořád (🎯 8–12 opak.); odškrtnutí bez psaní zapíše spodní hranici.', kde: 'Trénink → cvik → Rozsah opakování', p: 1 },
  { d: '2026-12-09', t: 'Po hotové sérii se rozsvítí další, rozbalení cviku je plynulé. Soupiska po zápisu hráče přepočítá zátěž jen jemu.', kde: 'Můj trénink, Hráči', p: 1 },
  { d: '2026-12-09', t: 'Každá změna na obrazovce (psaní, odškrtnutí, stopky) je až 7× levnější – jedno CSS pravidlo zdržovalo celou stránku. Ozdobné animace se po 3 opakováních zastaví (méně baterie).', kde: 'Všude', p: 1 },
  { d: '2026-12-09', t: 'Rekord hlídá i vlastní trénink a druhá série se stejnou váhou už se nepočítá jako nový rekord. Kdo zrovna cvičí, uvidí tvůj rekord hned (když nejsi skrytý ze žebříčku).', kde: 'Můj trénink', p: 1 },
  { d: '2026-12-09', t: 'Konec pauzy teď pípne i na iPhonu (vibrace umí jen Android), poslední 3 s lišta pulzuje.', kde: 'Můj trénink → pauza', p: 1 },
  { d: '2026-12-09', t: 'Týdenní souhrn: v neděli (a v pondělí za minulý týden) tréninky, objem, rekordy, docházka a wellness.', kde: 'Dnes', p: 1 },
  { d: '2026-12-09', t: 'Texty sjednocené (tykání všude) a opravené cesty v nápovědách (Knihovna cviků, Lidé a přístupy).', kde: 'Všude', p: 1 },
  { d: '2026-12-09', t: 'Další zrychlení: Soupiska 5×, Kondice a Přehled 3× (po zápisu hráče se přepočítá jen on). Kratší hlášky a nápovědy.', kde: 'Soupiska, Kondice, Přehled' },
  { d: '2026-12-09', t: 'V sériích je šedě vidět, kolik jsi dal minule (nebo plán trenéra). Začneš psát = zmizí; odškrtneš bez psaní = doplní se.', kde: 'Můj trénink → cvik', p: 1 },
  { d: '2026-12-09', t: 'Kotouče: ťukáním přidáváš kotouče na osu a vidíš celkovou váhu, Použít ji zapíše do série.', kde: 'Můj trénink → cvik → Kotouče', p: 1 },
  { d: '2026-12-09', t: 'Graf maxima z posledních tréninků přímo u cviku.', kde: 'Můj trénink → cvik', p: 1 },
  { d: '2026-12-09', t: 'Typy cviků mají barvy (ME červená, DE modrá, HE oranžová…). Grafy se ukazují i se zapnutým Omezit pohyb na iPhonu.', kde: 'Tréninky', p: 1 },
  { d: '2026-12-09', t: 'Kratší a jasnější vysvětlivky v celé aplikaci.', kde: 'Všude', p: 1 },
  { d: '2026-12-09', t: 'Vyhledávání cviků je 20–35× rychlejší (dřív půl sekundy na každé písmeno). Přehled se po zápisu hráče přepočítá 4× rychleji – jen ten hráč, ne celý tým.', kde: 'Přidat cvik · Knihovna cviků · Přehled', p: 1 },
  { d: '2026-12-09', t: 'Typ cviku (ME, DE, HE, RE, GPP, CARs…) změníš přímo v řádku cviku v tréninku – mění se i co hráč zapisuje (DE = m/s), série zůstanou.', kde: 'Kalendář → gym trénink → cvik → Typ'  },
  { d: '2026-12-09', t: 'Trénink pro jednoho hráče jedním klikem – tlačítko + Trénink na kartě hráče (bez programu).', kde: 'Hráči → hráč → + Trénink' },
  { d: '2026-12-09', t: 'Psaní je plynulejší: aplikace po každé změně už nekopíruje celou databázi a na telefonu nepočítá rozmazání pozadí.', kde: 'Všude, hlavně psaní v tréninku', p: 1 },
  { d: '2026-12-09', t: 'Okno s hledáním cviku má pevnou výšku – pole, kam píšeš, už neuskočí dolů.', kde: 'Trénink → Přidat cvik', p: 1 },
  { d: '2026-12-09', t: 'Menu na telefonu přes celou obrazovku s tlačítkem Zavřít, bez šedého pruhu nahoře; při psaní zmizí spodní lišta a tlačítko +.', kde: 'Menu vlevo nahoře', p: 1 },
  { d: '2026-12-09', t: 'Karta na telefonu: záložky v jednom řádku (posunout prstem), hlavička hráče se vejde.', kde: 'Moje karta · Hráči → hráč', p: 1 },
  { d: '2026-12-09', t: 'Aplikace je mnohem rychlejší – Přehled, Hráči, Tým a Rekordy se načtou zhruba 40× rychleji a nesekají se.', kde: 'Všude', p: 1 },
  { d: '2026-12-08', t: 'Upozornění, když síla 2 týdny stojí – hráči i trenérovi.', kde: 'Hráč: Profil · Trenér: Přehled → Bez zlepšení 2 týdny', p: 1 },
  { d: '2026-12-08', t: 'Vývoj každé wellness metriky (spánek, energie, svaly, stres, nálada) za 12 týdnů.', kde: 'Hráč: Profil · Trenér: Hráči → hráč', p: 1 },
  { d: '2026-12-08', t: 'Hmotnost v čase a upozornění na úbytek ≥ 3 % za 3 týdny.', kde: 'Hráč: Profil · Trenér: Kondice → Připravenost', p: 1 },
  { d: '2026-12-08', t: 'Heat mapa připravenosti týmu za 7 dní.', kde: 'Kondice → Připravenost' },
  { d: '2026-12-08', t: 'Zranění za sezónu: kolik dní mimo, omezeně a od kdy plně.', kde: 'Kondice → Zranění · Hráči → hráč' },
  { d: '2026-12-08', t: 'Zátěžová progrese po zranění (Iso ramping → … → Overspeed eccentric), fyzio potvrzuje kroky.', kde: 'Kondice → Zranění → otevřít případ' },
  { d: '2026-12-08', t: 'Úspěšnost trenérů (docházka, wellness, zlepšení síly jejich hráčů) – jen pro vedení.', kde: 'Tým → Trenéři → dole' },
  { d: '2026-12-08', t: 'Průvodce aplikací pro nové hráče.', kde: 'Ukáže se hráči jednou po přihlášení', p: 1 },
  { d: '2026-12-08', t: 'Anonymní hodnocení tréninku (hvězdy + text) – trenér nevidí, kdo psal.', kde: 'Hráč: po tréninku u RPE · Trenér: Přehled', p: 1 },
  { d: '2026-12-08', t: 'Každé pondělí v 7:00 shrnutí minulého týdne do telefonu (šéftrenér celý klub, fyzio zranění).', kde: 'Přijde samo · report na Přehledu' },
  { d: '2026-12-08', t: 'Přehled na telefonu je kompaktnější – zápas a tento týden jsou hned nahoře, týdenní report níž.', kde: 'Přehled' },
  { d: '2026-12-08', t: 'Návrhy úprav: hráči s nízkou připraveností, vysokým ACWR nebo zraněním – potvrdíš a dostanou −20 % zátěže.', kde: 'Přehled → Návrhy úprav' },
  { d: '2026-12-08', t: 'Kdo dnes ještě necvičil + tlačítko Připomenout (zpráva do hráčovy aplikace).', kde: 'Přehled → Dnes ještě necvičili' },
  { d: '2026-12-08', t: 'Objem po týdnech (tuny a série) a sdílené poznámky trenérů ke každému hráči.', kde: 'Hráči → hráč → Přehled' },
  { d: '2026-12-08', t: 'Porovnání hráčů napříč kategoriemi a pozicemi (síla ×BW, docházka, wellness, objem).', kde: 'Hráči → dole Porovnání hráčů' },
  { d: '2026-12-08', t: 'Zápas: výsledek, hodnocení hráčů štítky (např. slabý v souboji) a poznámkou, rozcvička s upozorněním na bolesti.', kde: 'Kalendář → zápas → Hodnocení / Rozcvička' },
  { d: '2026-12-08', t: 'Po zápase hráč vyplní, jak se mu hrálo, co se povedlo a co zlepšit.', kde: 'Aplikace hráče → zápas → RPE', p: 1 },
  { d: '2026-12-08', t: 'PDF: vývoj metrik za sezónu po týdnech a tréninky za týden / měsíc / 3 měsíce / sezónu.', kde: 'Hráči → hráč → tlačítka nahoře' },
  { d: '2026-12-08', t: 'Moje cíle – hráč napíše cíl, trenér ho schválí.', kde: 'Hráč: Profil → Moje cíle · Trenér: Přehled → Cíle ke schválení', p: 1 },
  { d: '2026-12-08', t: 'Tlačítko „Bolí mě to" u každého cviku – zpráva jde trenérům.', kde: 'Aplikace hráče → trénink → cvik', p: 1 },
  { d: '2026-12-08', t: 'Graf připravenosti za 30 dní a čas ranní připomínky wellness (výchozí 8:00).', kde: 'Hráč: Profil · Trenér: Moje karta → Moje wellness', p: 1 },
  { d: '2026-12-08', t: 'Žebříčky (síla, zlepšení, docházka) a odznaky měsíce; v žebříčku se dá skrýt.', kde: 'Hráč: Trénink dole · Trenér: Přehled dole', p: 1 },
  { d: '2026-12-08', t: 'Oznámení: překonaný rekord, nový top 3 rekord všem, 2 dny bez wellness hráči i trenérům.', kde: 'Přijde samo do telefonu', p: 1 },
  { d: '2026-12-08', t: 'Živý kalendář – tréninky se samy aktualizují v kalendáři telefonu.', kde: 'Kalendář → Živý kalendář (hráč: Plán)', p: 1 },
  { d: '2026-12-08', t: 'Barva vzhledu (červená, modrá, zelená, oranžová, fialová) a lepší offline režim i pro hráče.', kde: 'Menu dole vlevo → Vzhled · Hráč: Profil', p: 1 },
  { d: '2026-12-08', t: 'Během pauzy mezi sériemi displej nezhasne, takže odpočet i zvuk doběhnou.', kde: 'Trénink → pauza', p: 1 },
];
const newsList = () => { const from = addDays(today(), -7); return CHANGELOG.filter((x) => x.d > from && (S.mode !== 'portal' || x.p)); };
const newsUnseen = () => newsList().filter((x) => x.d > pref.get('news-seen', '')).length;
function NewsPage() {
  const l = newsList();
  useEffect(() => { pref.set('news-seen', today()); notify(); }, []);
  const days = [...new Set(l.map((x) => x.d))].sort().reverse();
  return html`<div class="page">
    <${PageHead} eyebrow="Log změn" title="Novinky" sub="Změny za posledních 7 dní." />
    ${days.map((d) => html`<${Card} title=${fmtDate(d, { weekday: true })} eyebrow=${l.filter((x) => x.d === d).length + ' změn'}>
      ${l.filter((x) => x.d === d).map((x) => html`<div class="cn-i"><div>${x.t}</div><div class="muted small">Kde: ${x.kde}</div></div>`)}
    <//>`)}
    ${!l.length && html`<${Empty} icon="flag" title="Za posledních 7 dní nic nového" />`}
  </div>`;
}
/* upozornění na nové položky: trenér na Přehledu, hráč v Profilu (rozbalí se rovnou) */
function NewsNudge() {
  const n = newsUnseen(), [open, setOpen] = useState(false);
  if (!n && !open) return null;
  if (S.mode !== 'portal') return html`<button type="button" class="alert alert-btn" onClick=${() => go('novinky')}><${Icon} n="flag" /><div><b>${n} ${n === 1 ? 'novinka' : n < 5 ? 'novinky' : 'novinek'} v aplikaci</b><div class="small">Co je nového a kde to najdeš</div></div></button>`;
  return html`<${Card} title="Novinky v aplikaci" eyebrow="Posledních 7 dní">
    ${(open ? newsList() : newsList().slice(0, 3)).map((x) => html`<div class="cn-i"><div>${x.t}</div><div class="muted small">${fmtShort(x.d)} · Kde: ${x.kde}</div></div>`)}
    <div class="row gap-s">${!open && newsList().length > 3 && html`<${Btn} small onClick=${() => setOpen(true)}>Vše<//>`}<${Btn} small onClick=${() => { pref.set('news-seen', today()); setOpen(false); notify(); }}>Přečteno<//></div>
  <//>`;
}
