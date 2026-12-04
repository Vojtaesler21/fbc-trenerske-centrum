"use strict";
/* ============================================================
   43 · VELKÝ KATALOG CVIKŮ — Max Effort, Dynamic Effort, doplňky / hypertrofie
   Každý cvik má rovnou nastavené, co se u něj zapisuje:
     Max Effort      → váha + opakování (a aplikace tlačí překonat rekord)
     Dynamic Effort  → série × opakování + rychlost (m/s) + guma
     Doplňky         → váha + opakování + RIR
   Do klubového zásobníku se nahraje tlačítkem „Načíst do zásobníku“ (Kondice → Cviky).
   ============================================================ */
const KAT_FIELDS = {
  me: { focus: 'me', fields: ['kg', 'reps'], track: ['kg', 'reps'], effort: 'rpe', restSeconds: 180 },
  de: { focus: 'de', fields: ['kg', 'reps', 'ms', 'band'], track: ['kg', 'reps', 'ms', 'band'], effort: 'rpe', restSeconds: 60, vbt: true },
  hyp: { focus: 'hyp', fields: ['kg', 'reps', 'eff'], track: ['kg', 'reps', 'rir'], effort: 'rir', restSeconds: 90 },
};
const KAT_SETS = {
  me: () => [{ reps: '3' }, { reps: '2' }, { reps: '1' }, { reps: '1' }],
  de: (r = '2', n = 8) => Array.from({ length: n }, () => ({ reps: r })),
  hyp: (r = '8–12', n = 3) => Array.from({ length: n }, () => ({ reps: r })),
};
const KAT_NOTES = {
  me: 'Max Effort: rozcvič se a stupňuj do 1–3 opakování nad 90 %. Cíl je překonat svůj rekord. Variantu měň po 1–3 týdnech.',
  de: 'Dynamic Effort: 40–60 % maxima, každé opakování co nejrychleji, pauza 45–60 s. Zapiš rychlost (m/s) a gumu.',
  hyp: 'Doplněk: kontrolovaná technika, 1–3 opakování v rezervě (RIR). Když dáš horní hranici rozsahu, přidej váhu.',
};
const katEx = (name, cat, kind, sets, note) => ({ name, category: cat, defaultSets: sets || KAT_SETS[kind](), notes: note || KAT_NOTES[kind], ...KAT_FIELDS[kind], kat: true });

const KATALOG = [];
const katAdd = (list) => { for (const e of list) KATALOG.push(e); };

/* ---------------- MAX EFFORT ---------------- */
{
  const squats = ['Box Squat (nízký box)', 'Box Squat (paralelní box)', 'Box Squat (vysoký box)', 'Safety Bar Box Squat', 'Cambered Bar Squat', 'Cambered Bar Box Squat', 'Buffalo Bar Squat', 'Zercher Squat', 'Zercher Box Squat', 'Anderson Squat (z kolíků)', 'Pause Squat', 'Pin Squat', 'High Bar Squat', 'Low Bar Squat', 'Front Box Squat', 'Safety Bar Front Squat', 'Overhead Squat', 'Belt Squat (těžký)', 'Hack Squat (osa za tělem)', 'Bulharský dřep s osou (těžký)'];
  const pulls = ['Sumo Deadlift', 'Conventional Deadlift', 'Deficit Deadlift (5 cm)', 'Deficit Deadlift (10 cm)', 'Deficit Sumo Deadlift', 'Rack Pull (pod kolena)', 'Rack Pull (nad kolena)', 'Block Pull (pod kolena)', 'Block Pull (nad kolena)', 'Snatch-grip Deadlift', 'Trap Bar Deadlift (nízké úchopy)', 'Trap Bar Deadlift (vysoké úchopy)', 'Romanian Deadlift (těžký)', 'Stiff-leg Deadlift', 'Paused Deadlift (pod koleny)', 'Jefferson Deadlift', 'Zercher Deadlift', 'Sumo Block Pull', 'Axle Deadlift', 'Single-leg RDL s osou'];
  const presses = ['Floor Press (těžký)', 'Board Press (1 deska)', 'Board Press (2 desky)', 'Board Press (3 desky)', 'Board Press (4 desky)', 'Pin Press (nízko)', 'Pin Press (střed)', 'Pin Press (vysoko)', 'Spoto Press', 'Larsen Press', 'Pause Bench Press', 'Close-grip Floor Press', 'Football Bar Bench Press', 'Football Bar Floor Press', 'Cambered Bar Bench Press', 'Incline Bench Press (těžký)', 'Decline Bench Press', 'Dumbbell Floor Press (těžký)', 'Axle Bench Press', 'Reverse-grip Bench Press', 'Wide-grip Bench Press', 'Bench Press s výdrží na hrudi 3 s'];
  const overhead = ['Strict Overhead Press', 'Push Press', 'Z Press', 'Log Press', 'Axle Overhead Press', 'Behind-the-neck Press', 'Seated Overhead Press', 'Pin Overhead Press', 'Single-arm Dumbbell Press (těžký)', 'Landmine Press (těžký)'];
  const gms = ['Safety Bar Good Morning', 'Cambered Bar Good Morning', 'Seated Good Morning', 'Zercher Good Morning', 'Box Good Morning', 'Arched-back Good Morning', 'Good Morning z kolíků'];
  const rows = ['Pendlay Row (těžký)', 'Barbell Row (těžký)', 'Seal Row (těžký)', 'Weighted Pull-up (těžký)', 'Weighted Chin-up (těžký)', 'T-bar Row (těžký)', 'Meadows Row (těžký)'];
  const mods = [['s gumami', 'band'], ['s řetězy', 'chain'], ['reverse band', 'rband']];
  const accom = ['Box Squat (paralelní box)', 'Safety Bar Box Squat', 'Cambered Bar Squat', 'Sumo Deadlift', 'Conventional Deadlift', 'Block Pull (pod kolena)', 'Floor Press (těžký)', 'Spoto Press', 'Football Bar Bench Press', 'Close-grip Floor Press', 'Strict Overhead Press', 'Safety Bar Good Morning'];
  const grp = (names, g) => names.map((n) => katEx(n, 'Max Effort · ' + g, 'me'));
  katAdd(grp(squats, 'dřep'));
  katAdd(grp(pulls, 'tah'));
  katAdd(grp(presses, 'bench'));
  katAdd(grp(overhead, 'nad hlavu'));
  katAdd(grp(gms, 'good morning'));
  katAdd(grp(rows, 'přítah'));
  for (const n of accom) for (const [m, a] of mods) katAdd([{ ...katEx(`${n.replace(' (těžký)', '')} – ${m}`, 'Max Effort · akomodační odpor', 'me', null, KAT_NOTES.me + ' Odpor gum/řetězů ~25 % zátěže nahoře.'), accom: a === 'chain' ? 'chain' : 'band' }]);
}

/* ---------------- DYNAMIC EFFORT ---------------- */
{
  const de = (n, g, r, k, note) => katEx(n, 'Dynamic Effort · ' + g, 'de', KAT_SETS.de(r, k), note);
  const lifts = [['Speed Box Squat', '2', 10], ['Speed Safety Bar Box Squat', '2', 10], ['Speed Cambered Bar Squat', '2', 10], ['Speed Front Squat', '2', 8], ['Speed Squat (bez boxu)', '2', 10], ['Speed Belt Squat', '3', 8], ['Speed Sumo Pull', '1', 8], ['Speed Conventional Pull', '1', 8], ['Speed Trap Bar Pull', '1', 8], ['Speed Deficit Pull', '1', 6], ['Speed Bench Press', '3', 9], ['Speed Close-grip Bench', '3', 8], ['Speed Football Bar Bench', '3', 8], ['Speed Floor Press', '3', 8], ['Speed Push Press', '2', 8], ['Speed Landmine Press', '3', 6], ['Speed Good Morning', '3', 6], ['Speed Hip Thrust', '3', 6], ['Speed Rows (Pendlay)', '3', 6], ['Speed Lunge (výpad)', '3/strana', 6]];
  for (const [n, r, k] of lifts) { katAdd([de(n, 'činka', r, k)]); katAdd([{ ...de(`${n} – gumy`, 'činka s gumou', r, k), accom: 'band' }]); katAdd([{ ...de(`${n} – řetězy`, 'činka s řetězy', r, k), accom: 'chain' }]); }
  const oly = ['Hang Power Clean', 'Power Clean', 'Hang Power Snatch', 'Power Snatch', 'Clean Pull', 'Snatch Pull', 'High Pull', 'Jump Shrug', 'Push Jerk', 'Split Jerk', 'Dumbbell Snatch (jednoruč)', 'Dumbbell Hang Clean', 'Kettlebell Snatch', 'Kettlebell Clean', 'Mid-thigh Pull', 'Hang Clean Pull', 'Muscle Snatch', 'Clean from Blocks', 'Snatch from Blocks', 'Landmine Clean'];
  katAdd(oly.map((n) => de(n, 'olympijské varianty', '2', 6)));
  const jumps = ['Box Jump (vysoký)', 'Seated Box Jump', 'Weighted Box Jump (jednoručky)', 'Box Jump z kleku', 'Single-leg Box Jump', 'Depth Jump do boxu', 'Broad Jump (série 3 skoků)', 'Dumbbell Jump Squat', 'Barbell Jump Squat', 'Trap Bar Jump (lehký)', 'Hex Bar Countermovement Jump', 'Tuck Jump', 'Squat Jump', 'Split Squat Jump', 'Lateral Box Jump', 'Hurdle Jump (série)', 'Band-assisted Jump', 'Band-resisted Broad Jump', 'Kettlebell Jump Squat', 'Vertikální výskok (CMJ)', 'Skok do dálky z místa na jedné noze', 'Bounding (střídavé odrazy)', 'Lateral Bound (série)', 'Skater Jump (výbušný)', 'Ankle Hop (série)', 'Drop Jump (reaktivní)', 'Repeated Box Jump', 'Stair Bound', 'Frog Jump', 'Star Jump'];
  katAdd(jumps.map((n) => de(n, 'skoky', '3', 5)));
  const throws = ['Med Ball Chest Pass (o zeď)', 'Med Ball Scoop Toss', 'Med Ball Overhead Backward Throw', 'Med Ball Rotational Throw', 'Med Ball Side Toss (stoj bokem)', 'Med Ball Slam', 'Med Ball Rotational Slam', 'Med Ball Squat-to-Throw', 'Med Ball Kneeling Chest Pass', 'Med Ball Half-kneeling Rotational Throw', 'Med Ball Shot Put', 'Med Ball Granny Toss', 'Med Ball Lunge Rotational Throw', 'Med Ball Step-in Chest Pass', 'Med Ball Single-arm Throw', 'Med Ball Supine Chest Throw', 'Med Ball Overhead Forward Throw', 'Med Ball Drop-step Rotational Throw', 'Florbalová střela s gumou (výbušně)', 'Rotační landmine hod'];
  katAdd(throws.map((n) => de(n, 'hody a rotace', '3', 5)));
  const sprints = ['Sled Sprint (lehké saně)', 'Band-resisted Sprint', 'Parachute Sprint', 'Hill Sprint (krátký)', 'Sprint 10 m z polovysokého startu', 'Sprint 20 m letmý', 'Flying 10 m', 'Prowler Sprint', 'Resisted Lateral Shuffle (guma)', 'Resisted Crossover Run (guma)', 'Wall Drill A-skip', 'Start z leže na břiše (10 m)', 'Start z kleku (10 m)', 'Reaktivní start na signál', 'Change of Direction 5-0-5', 'Pro Agility 5-10-5', 'Florbalový start s hokejkou (10 m)', 'Sprint s otočkou 180°'];
  katAdd(sprints.map((n) => de(n, 'sprinty a starty', '1', 6)));
  const upper = ['Plyo Push-up', 'Clap Push-up', 'Drop Push-up (z boxů)', 'Band-resisted Push-up (výbušně)', 'Speed Band Press (stoj)', 'Kettlebell Swing (výbušný)', 'Banded Kettlebell Swing', 'Explosive Inverted Row', 'Landmine Push Press', 'Battle Rope Slams (výbušné)', 'Speed Pull-up', 'Dumbbell Push Press (výbušný)'];
  katAdd(upper.map((n) => de(n, 'horní polovina', '3', 6)));
}

/* ---------------- DOPLŇKY / HYPERTROFIE ---------------- */
{
  const h = (n, g, r, k) => katEx(n, 'Doplňky · ' + g, 'hyp', KAT_SETS.hyp(r, k));
  const combos = (moves, impl, g, r, k) => moves.flatMap((m) => impl.map((i) => h(`${m} – ${i}`, g, r, k)));
  /* hrudník */
  katAdd(combos(['Bench Press', 'Incline Press', 'Decline Press'], ['jednoručky', 'Smith', 'stroj'], 'hrudník', '8–12', 3));
  katAdd(combos(['Rozpažky (fly)'], ['jednoručky', 'kladka', 'stroj (pec deck)', 'šikmá lavice'], 'hrudník', '10–15', 3));
  katAdd(['Cable Crossover (shora)', 'Cable Crossover (zdola)', 'Svend Press', 'Dip na bradlech (vlastní váha)', 'Weighted Dip', 'Push-up s vestou', 'Deficit Push-up', 'Ring Push-up', 'Squeeze Press (jednoručky)', 'Landmine Press (oběma rukama)', 'Guillotine Press', 'Hex Press'].map((n) => h(n, 'hrudník', '8–12', 3)));
  /* záda */
  katAdd(combos(['Přítah v předklonu', 'Jednoruční přítah'], ['jednoručka', 'kladka', 'stroj'], 'záda', '8–12', 3));
  katAdd(combos(['Stahování kladky'], ['široký úchop', 'úzký úchop', 'podhmat', 'neutrální úchop', 'jednoruč'], 'záda', '10–12', 3));
  katAdd(['Chest-supported Row', 'Chest-supported Dumbbell Row', 'Kroc Row', 'Inverted Row', 'Ring Row', 'Seated Cable Row (V-úchop)', 'Seated Cable Row (široký úchop)', 'Straight-arm Pulldown', 'Pullover (jednoručka)', 'Cable Pullover', 'Pull-up (vlastní váha)', 'Chin-up (vlastní váha)', 'Neutral-grip Pull-up', 'Commando Pull-up', 'Rack Chin', 'Helms Row', 'Yates Row', 'Machine Row (unilaterální)', 'Lat Prayer (kladka)', 'Renegade Row'].map((n) => h(n, 'záda', '8–12', 3)));
  /* ramena */
  katAdd(combos(['Upažování'], ['jednoručky', 'kladka', 'stroj', 'gumou', 'v leže bokem'], 'ramena', '12–20', 3));
  katAdd(combos(['Zadní delty – rozpažování'], ['jednoručky v předklonu', 'kladka', 'stroj (reverse pec deck)', 'na šikmé lavici'], 'ramena', '12–20', 3));
  katAdd(['Arnold Press', 'Seated Dumbbell Press', 'Machine Shoulder Press', 'Cuban Press', 'Y-T-W na šikmé lavici', 'Front Raise (kotouč)', 'Front Raise (kladka)', 'Lu Raise', 'Egyptian Lateral Raise', 'Upright Row (kladka)', 'High Face Pull', 'Band Dislocates', 'External Rotation (kladka)', 'External Rotation vleže bokem', 'Prone Trap Raise', 'Scaption Raise'].map((n) => h(n, 'ramena', '10–15', 3)));
  /* trapézy */
  katAdd(['Barbell Shrug', 'Dumbbell Shrug', 'Trap Bar Shrug', 'Behind-the-back Shrug', 'Kelso Shrug', 'Cable Shrug', 'Snatch-grip High Pull (lehký)', 'Farmer Hold (výdrž)'].map((n) => h(n, 'trapézy', '10–15', 3)));
  /* biceps */
  katAdd(combos(['Bicepsový zdvih'], ['osa', 'EZ osa', 'kladka', 'jednoručky střídavě', 'na Scottově lavici', 'na šikmé lavici', 'gumou'], 'biceps', '8–12', 3));
  katAdd(['Spider Curl', 'Concentration Curl', 'Bayesian Curl (kladka)', 'Drag Curl', 'Zottman Curl', 'Reverse Curl (EZ osa)', 'Cross-body Hammer Curl', 'Rope Hammer Curl', 'Cable Curl jednoruč', '21s (bicepsový zdvih)'].map((n) => h(n, 'biceps', '8–12', 3)));
  /* triceps */
  katAdd(combos(['Tricepsové stlačování'], ['lano', 'rovná tyč', 'V-tyč', 'jednoruč podhmatem'], 'triceps', '10–15', 3));
  katAdd(combos(['Francouzský tlak'], ['EZ osa', 'jednoručky', 'kladka nad hlavou'], 'triceps', '8–12', 3));
  katAdd(['Skull Crusher', 'Tate Press', 'Close-grip Push-up', 'Bench Dip', 'Overhead Cable Extension (lano)', 'Kickback (jednoručka)', 'Kickback (kladka)', 'Rolling Dumbbell Extension', 'Katana Extension', 'Board Press (lehký, objem)', 'Diamond Push-up', 'Dip Machine'].map((n) => h(n, 'triceps', '8–15', 3)));
  /* předloktí a úchop */
  katAdd(['Wrist Curl', 'Reverse Wrist Curl', 'Wrist Roller', 'Plate Pinch', 'Fat Grip Hold', 'Dead Hang', 'Towel Pull-up', 'Gripper (posilovač úchopu)', 'Rice Bucket', 'Radiální deviace (kladivo)', 'Ulnární deviace (kladivo)', 'Pronace a supinace s kladivem'].map((n) => h(n, 'předloktí a úchop', '12–20', 3)));
  /* nohy – kvadricepsy */
  katAdd(combos(['Leg Press'], ['široký postoj', 'úzký postoj', 'jednonož'], 'kvadricepsy', '10–15', 3));
  katAdd(combos(['Bulharský dřep'], ['jednoručky', 'osa', 'Smith', 'důraz na kvadriceps', 'důraz na hýždě'], 'nohy', '8–12', 3));
  katAdd(combos(['Výpad'], ['vpřed', 'vzad', 'chůze', 'stranou', 'z deficitu'], 'nohy', '8–12/strana', 3));
  katAdd(['Leg Extension', 'Single-leg Leg Extension', 'Sissy Squat', 'Hack Squat (stroj)', 'Pendulum Squat', 'Goblet Squat', 'Heel-elevated Goblet Squat', 'Cyclist Squat', 'Step-up (jednoručky)', 'Step-up (osa)', 'Lateral Step-up', 'Petersen Step-up', 'Spanish Squat (dynamický)', 'Reverse Nordic', 'Pistol Squat (na box)', 'Skater Squat', 'Smith Machine Squat', 'Belt Squat (objem)', 'Landmine Squat', 'Front Foot Elevated Split Squat'].map((n) => h(n, 'kvadricepsy', '8–12', 3)));
  /* hamstringy */
  katAdd(combos(['Zakopávání (leg curl)'], ['vleže', 'vsedě', 've stoje jednonož', 'na fitballu', 'se slideboardem'], 'hamstringy', '8–12', 3));
  katAdd(['Romanian Deadlift (jednoručky)', 'Single-leg RDL (jednoručka)', 'B-stance RDL', 'Kettlebell RDL', 'Cable Pull-through', 'Good Morning (lehký, objem)', '45° Back Extension (důraz hamstringy)', 'Razor Curl', 'Glute-Ham Raise (asistovaný)', 'Hamstring Walkout', 'Single-leg Glute Bridge (paty na lavici)', 'Long-lever Bridge'].map((n) => h(n, 'hamstringy', '8–12', 3)));
  /* hýždě */
  katAdd(combos(['Hip Thrust'], ['osa', 'stroj', 'jednonož', 'guma', 'Smith'], 'hýždě', '8–12', 3));
  katAdd(['Glute Bridge (osa)', 'Frog Pump', 'Cable Kickback', 'Glute Kickback (stroj)', 'Abdukce (stroj)', 'Abdukce vleže bokem', 'Monster Walk (guma)', 'Lateral Band Walk', 'Clamshell (guma)', 'Fire Hydrant', 'Reverse Hyper (objem)', 'Kettlebell Swing (objem)', 'Curtsy Lunge', '45° Hyperextenze (důraz hýždě)', 'Hip Abduction (kladka)', 'Adukce (stroj)', 'Copenhagen Adduction (krátká páka)', 'Side-lying Adduction', 'Single-leg Hip Thrust (vlastní váha)', 'Step-down (excentrický)'].map((n) => h(n, 'hýždě a kyčle', '10–15', 3)));
  /* lýtka a holeně */
  katAdd(combos(['Výpony'], ['ve stoje (stroj)', 'vsedě', 'na leg pressu', 'jednonož s jednoručkou', 'na schodu', 'Smith'], 'lýtka', '10–20', 3));
  katAdd(['Tibialis Raise (opřený o zeď)', 'Tibialis Bar', 'Výpony s pokrčeným kolenem (soleus)', 'Farmer Walk na špičkách', 'Jump Rope (lýtka)', 'Achilles Eccentric Drop'].map((n) => h(n, 'lýtka a holeně', '12–20', 3)));
  /* trup */
  katAdd(['Cable Crunch', 'Decline Sit-up', 'Weighted Sit-up', 'Hanging Knee Raise', 'Toes-to-bar', 'Dragon Flag', 'L-sit', 'Russian Twist (kotouč)', 'Landmine Rotation', 'Cable Woodchop (shora)', 'Cable Woodchop (zdola)', 'Half-kneeling Pallof Press', 'Tall-kneeling Cable Lift', 'Side Bend (jednoručka)', 'Stir the Pot', 'Body Saw', 'Hollow Body Hold', 'Plank s vestou', 'Side Plank s abdukcí', 'Dead Bug s gumou', 'Bear Crawl', 'Reverse Crunch', 'Ab Wheel z kleku', 'Ab Wheel ze stoje', 'Hanging Windshield Wiper', 'Copenhagen Side Plank (dlouhá páka)', 'Waiter Walk (kettlebell nad hlavou)', 'Overhead Carry', 'Front Rack Carry', 'Zercher Carry', 'Sandbag Carry', 'Yoke Walk', 'Sled Push (objem)', 'Sled Pull (zpětná chůze)', 'Back Extension s rotací', 'McGill Curl-up', 'Bird Dog s vahou', 'Suitcase Deadlift'].map((n) => h(n, 'trup a nosení', '8–15', 3)));
  /* krk a prevence (florbal) */
  katAdd(['Neck Flexion (kotouč)', 'Neck Extension (kotouč)', 'Neck Lateral Flexion (guma)', 'Neck Harness Extension', 'Rotátory ramene – vnitřní rotace (kladka)', 'Rotátory ramene – zevní rotace 90/90 (guma)', 'Wrist Extension s hokejkou', 'Hokejkový roller (zápěstí)', 'Single-leg Balance s rušením', 'Lateral Lunge s rotací (florbal)', 'Adductor Squeeze (míč)', 'Hip Airplane', 'Cossack Squat', 'Banded Hip Flexor March', 'Psoas March (vleže)', 'Seated Knee Raise s vahou'].map((n) => h(n, 'prevence a florbal', '10–15', 3)));
}

/* bez duplicit vůči stávajícímu zásobníku a sobě navzájem */
{
  const seen = new Set(EXERCISE_SEED.map((e) => (e.name || '').trim().toLowerCase()));
  for (const e of KATALOG) { const k = e.name.trim().toLowerCase(); if (seen.has(k)) continue; seen.add(k); EXERCISE_SEED.push(e); }
}
