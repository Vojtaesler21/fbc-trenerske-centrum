# MAPA projektu (generováno: node tools/mapa.mjs — needitovat ručně)

Formát: `soubor` — popis z hlavičky; pod tím `název:řádek` globálních funkcí, komponent a konstant.

## `index.html` (81 ř.)

_(bez globálních jmen)_

## `js/backend.js` (421 ř.)
BACKEND — náhrada za window.claude nad Supabase
_(bez globálních jmen)_

## `js/mobile.js` (285 ř.)
MOBILNÍ CHOVÁNÍ — haptika, stažení panelu dolů, skrývání navigace
_(bez globálních jmen)_

## `js/animace.js` (111 ř.)
ANIMACE — vlna po klepnutí, odhalení při rolování, počítání čísel,
_(bez globálních jmen)_

## `sw.js` (30 ř.)

_(bez globálních jmen)_

## `js/app/01-core-konstanty-ciselniky-utility.js` (234 ř.)
01 · CORE — konstanty, číselníky, utility
LOGO_SRC:7 Logo:8 uid:9 clone:10 num:11 round:12 fmtNum:13 clamp:14 byKey:15 czSort:16 initials:17 cls:18 plural:19 safeUrl:20 pad:23 toISO:24 fromISO:25 today:26 addDays:27 diffDays:28 weekStart:29 isoWeek:30 DAYS:31 DAYS_LONG:32 MONTHS:33 MONTHS_GEN:34 wdIdx:35 fmtDate:36 fmtShort:43 relDay:44 fmtTs:50 DEFAULT_CATEGORIES:53 SESSION_TYPES:62 SESSION_STATUS:72 ITEM_MODES:74 ROLES:78 roles:88 roleDef:95 staffRoles:97 hasStaffRole:98 rolesLabel:99 rolesPatch:100 POSITIONS:102 AVAIL:104 ATTENDANCE:110 WELLNESS_Q:119 BODY_AREAS:126 RPE_SCALE:129 RTP_STAGES:135 INJURY_TYPES:143 MOVE_RANGE:146 MOVE_SENS:147 MOVE_LABEL:148 JOINTS:155 moveKeys:166 ALL_MOVE_KEYS:167 GOAL_STATUS_FIELDS:169 GOAL_STATUS_VALUES:175 POINT_B:177 DEFAULT_TESTS:192 STRENGTH_LIFTS:202 REL_BANDS:203 relBand:204 BOARD_W:207 EQUIPMENT:208 DRAW_TOOLS:219 acwrTone:230 readinessTone:231 e1rm:232 roundPlate:233

## `js/app/02-store-sdilena-databaze-claude.js` (628 ř.)
02 · STORE — sdílená databáze (claude db), lokální režim, zápisy
COLS:5 LOCAL_KEY:6 S:8 DB:23 listeners:24 notifyQueued:25 notify:26 useStore:31 pref:38 isObj:44 deepMerge:45 stableStr:53 jsonClean:54 pending:57 OUTBOX_KEY:58 NET_CODES:59 isNetErr:60 mergeOps:61 outboxTimer:66 outboxPaths:67 saveOutbox:68 restoreOutbox:77 retryTimer:93 scheduleRetry:94 flushQueue:98 enqueue:101 runQueue:108 execOp:134 handleWriteError:157 CACHE_COLS:169 CACHE_KEY:170 cacheTimer:171 saveCache:172 loadCache:177 put:182 patch:192 del:203 putMine:211 delMine:217 bulkPut:223 pubTimers:234 afterWrite:235 syncPub:249 pubName:259 syncRoster:263 pubView:272 boot:306 staleTimer:341 subscribeAll:342 startPortal:375 startLocal:381 localTimer:391 saveLocal:392 cfg:398 categories:399 catById:400 testDefs:401 myStaff:402 myRole:403 myRoles:409 canManage:415 canMed:416 myCats:417 scopeCats:422 inScope:423 playersList:425 playersInScope:429 playerName:430 sessionPlayers:431 sessionsList:435 staffName:437 profTimer:444 resolveProfiles:445 loadEntries:459 loadSummary:469 dailyLoads:478 wellnessFor:484 wellBaseline:493 readinessFlag:501 zTxt:510 wellScore:511 latestWellness:512 wellnessHistory:516 attendanceStats:521 best1RM:530 activeInjuries:551 availability:554 itemBoard:558 seedDemo:561 demoBoard:610 hasStrength:620 defaultCat:621 YOUNG_CATS:623 isYoung:624 YOUNG_TYPES:625 typesFor:626 olderInScope:627

## `js/app/03-ui-sdilene-komponenty.js` (246 ř.)
03 · UI — sdílené komponenty
ICONS:5 Icon:52 Btn:56 TF:63 Field:76 Sel:79 Seg:85 Pill:88 TypeTag:91 Avatar:95 Empty:98 Card:101 PageHead:107 Tabs:110 Modal:115 ErrorGuard:131 ConfirmBtn:145 toasts:154 toast:155 Toasts:161 Spark:168 Bars:186 Meter:195 Stat:199 PlayerPicker:204 AvailDot:218 CatSwitch:225 CatSelect:232 offerDownload:238

## `js/app/04-takticka-tabule-florbalove-hriste.js` (392 ř.)
04 · TAKTICKÁ TABULE — florbalové hřiště 40 × 20 m (1000 × 500)
M:5 emptyBoard:6 smoothPath:11 simplify:24 r1:31 VERT_MQ:35 useVertBoard:36 upright:43 Rink:45 Equip:64 Token:84 Drawing:97 Trails:117 BoardSVG:130 BoardView:150 BoardEditor:211

## `js/app/05-kalendar-a-treninky-florbal.js` (560 ř.)
05 · KALENDÁŘ A TRÉNINKY (florbal, gym, pohybovka, zápas…)
POHYB_TEMPLATE:5 GYM_TEMPLATE:12 newSession:14 duplicateSession:25 sessionTitle:36 sessionMinutes:37 NewSessionMenu:39 SessionChip:49 CalendarView:57 SessionView:121 ItemsEditor:189 GymProgram:268 BlocksEditor:271 parseQuick:301 MOD_MODES:309 exMod:310 effectiveEx:311 modSummary:324 ModsEditor:325 sessionRiskFor:341 MVT:350 mvtFor:351 lvPoints:352 lvProfile:365 VbtCard:375 LibPick:410 GymExRow:417 GymResults:482 AttendancePanel:498 RpePanel:519 FeedbackPanel:544

## `js/app/06-hraci-soupiska-profil-kondicni.js` (301 ř.)
06 · HRÁČI — soupiska, profil, kondiční karta, testy
addPlayer:5 pxStatus:11 RosterView:12 PlayerView:49 PlayerOverview:95 useCard:131 ConditionCard:136 MovementScreen:157 MoveCell:179 testEntries:201 saveTestEntry:202 removeTestEntry:207 latestTest:208 bestTest:209 relStrength:214 PlayerTests:223 TestForm:257 PlayerDev:284

## `js/app/07-monitoring-pripravenost-zatez-dochazka.js` (318 ř.)
07 · MONITORING (připravenost, zátěž, docházka, testy) + FYZIO
ReadinessBoard:5 LoadTable:30 LoadForm:65 AttendanceTable:81 TeamTests:91 BulkTestForm:118 stageAvail:136 saveCase:137 PhysioCases:158 CaseCard:183 RTP_CRITERIA:193 INJ_CONTEXT:200 INJ_CONTACT:201 INJ_ONSET:202 INJ_REC:203 critList:204 critMet:205 stageProgress:211 caseDaysLost:215 CritRow:217 CaseForm:230 PlayerPhysio:307

## `js/app/08-knihovna-zasobnik-cviceni-gym.js` (102 ř.)
08 · KNIHOVNA — zásobník cvičení, gym cviky, materiály
LibraryView:5 GymLibrary:16 MAT_FOLDERS:64 Materials:65

## `js/app/09-rozvoj-obdobi-hraci-den.js` (144 ř.)
09 · ROZVOJ (období), HRACÍ DEN (sestavy), ŠATNA, KARTY TRENÉRŮ
EVAL_SCALE:5 PeriodsView:8 PeriodEditor:24 LINE_SLOTS:56 LineupsView:57 LineupEditor:68 CoachCardsView:113 CoachList:137

## `js/app/10-zapis-hrace-hracska-aplikace.js` (101 ř.)
10 · ZÁPIS HRÁČE (hráčská aplikace) — wellness, gym, RPE
KioskWellness:5 KioskGym:34 KioskRpe:85

## `js/app/11-hracsky-pohled-jen-cteni.js` (54 ř.)
11 · HRÁČSKÝ POHLED (jen čtení přes odkaz) — kalendář a plány
PortalApp:5

## `js/app/12-nastaveni-tym-a-role.js` (216 ř.)
12 · NASTAVENÍ — tým a role, klub, oznámení, import/export
SETTAB_ALIAS:5 SettingsView:6 PeopleAdmin:18 InviteHelp:28 Announcements:42 StaffAdmin:54 MyProfile:69 ClubSettings:80 DataTools:113 rb:152 buildImport:157

## `js/app/13-prehled-aplikacni-ram-navigace.js` (221 ř.)
13 · PŘEHLED + APLIKAČNÍ RÁM (navigace, router, onboarding)
go:5 Dashboard:7 NAV_GROUPS:96 NAV:102 MOBILE_NAV:103 useRoute:105 routeView:110 navActive:136 SyncBadge:138 Onboarding:148 App:177

## `js/app/14-silove-kondicni-priprava-hub.js` (280 ř.)
14 · SILOVĚ-KONDIČNÍ PŘÍPRAVA — hub, programy, tréninky, maxima, karty
SC_TYPES:5 KEY_LIFTS:6 KONDICE_GROUPS:8 KONDICE_SUB:9 KondiceView:10 scSessions:40 compliance:41 recentPRs:47 ScOverview:64 ScSessions:120 MaxBoard:135 CardsOverview:149 moveLabel:172 ProgramsView:181 ProgramEditor:204

## `js/app/15-taktika-playbook-zasobnik-cviceni.js` (155 ř.)
15 · TAKTIKA (playbook) + ZÁSOBNÍK CVIČENÍ ve stylu XPS
TACTIC_CATS:5 DRILL_PHASES:16 INTENSITY:17 favs:18 toggleFav:19 syncTacticPub:22 TacticsView:33 TacticModal:57 DrillEditor:103

## `js/app/16-profil-hrace-silne-slabe.js` (346 ř.)
16 · PROFIL HRÁČE (silné/slabé stránky), TĚLESNÁ HMOTNOST,
playerBW:9 setTargetKg:18 GOOD_RANGE:25 jointStatus:26 JSTATUS:33 goalOptimal:34 goalTone:35 autoProfile:38 StrengthsCard:66 BulkStrengthForm:88 S3:123 S4:124 EX:125 EXERCISE_SEED:126 SeedLibraryBtn:201 gymexBy:209 seedOrLib:210 limitationPlan:213 createLimitationSession:252 createLimitationProgram:258 DiagnosticsView:269 seasonStart:313 exposureHours:314 PhysioView:334

## `js/app/17-balik-a-b-opakovani.js` (245 ř.)
17 · BALÍK A+B — opakování, chybějící data, šablony týdne,
cloneSessionTo:8 RepeatBox:16 DataGaps:39 WEEK_TEMPLATES:57 WeekTemplateBtn:69 EX_JOINTS:97 exerciseJoints:107 sessionRisks:114 RiskWarnings:138 LineChart:162 ProgressCharts:181 RANGE_RANK:221 mvScore:222 Reassessment:223

## `js/app/18-zjednoduseni-sestava-v-zapase.js` (90 ř.)
18 · ZJEDNODUŠENÍ — sestava v zápase, dnes udělat, tlačítko +,
MatchLineup:8 TodayTodo:16 repeatLast:35 SearchModal:45 Fab:65 applyTheme:80 ThemeSwitch:85

## `js/app/19-zasobnik-cviceni-po-kartach.js` (157 ř.)
19 · ZÁSOBNÍK CVIČENÍ PO KARTÁCH
DRILL_SECTIONS:8 POHYB_SECTIONS:20 sectionsFor:25 drillDomain:26 drillSection:27 drillTopic:37 DrillCard:39 DrillLibrary:51 DrillSectionFields:126 DrillPicker:139

## `js/app/20-rust-a-biologicke-dospivani.js` (140 ř.)
20 · RŮST A BIOLOGICKÉ DOSPÍVÁNÍ (PHV)
sexOf:6 ageAt:7 growthEntries:8 maturityOffset:9 growthVelocity:19 MAT_STATUS:28 maturity:29 PHV_ADVICE:41 PlayerGrowth:50 GrowthTeam:91 BulkGrowthForm:111

## `js/app/21-upozorneni-udalosti-zvonek-odbery.js` (174 ř.)
21 · UPOZORNĚNÍ — události, zvonek, odběry, e-mailové předvolby
TOPICS:5 muteDepth:15 quiet:16 recentEv:17 logEvent:18 EV_COLS:32 autoEvent:45 notifyPrefs:69 saveNotifyPrefs:75 canSeeEvent:81 myEvents:87 unreadCount:91 markSeen:92 seenEventIds:94 onEventsSnapshot:95 pruneEvents:107 NotifyBell:113 NotifyPanel:119 NotifySettings:135

## `js/app/22-pdf-zpravy-hrac-rodice.js` (163 ř.)
22 · PDF ZPRÁVY — hráč (rodiče / lékař / trenér), případ, fyzio
loadedScripts:5 loadScript:6 htmlToPdf:10 PDF_STATE:41 openPdf:42 exportPlayerPdf:43 exportCasePdf:44 exportPhysioPdf:45 PdfHost:46 PdfPreview:52 PdfHead:69 PSec:72 PlayerReport:73 CaseReport:119 PhysioReport:133

## `js/app/23-hracske-ucty-px-uid.js` (263 ř.)
20 · HRÁČSKÉ ÚČTY (px/<uid>) — hráč zapisuje do svého dokumentu,
normTxt:6 myPx:7 portalWrite:11 hydratePortal:30 startPx:69 pxTimer:85 schedulePx:86 buildCard:87 syncPx:106 PlayerCardView:144 POS_OPTS:163 cleanProfile:164 pxRequest:167 PlayerProfileForm:168 PxLink:186 PlayerAccounts:227

## `js/app/24-rychly-zapis-jeden-radek.js` (56 ř.)
21 · RYCHLÝ ZÁPIS — jeden řádek = test do karty, grafu i maxim
LIFT_ALIAS:5 quickParse:6 QuickLog:33

## `js/app/25-chat-treneru-kanaly-po.js` (42 ř.)
22 · CHAT TRENÉRŮ — kanály po kategoriích, @zmínky hráčů a trenérů
ChatView:5 chatUnread:36 PlayerChatMentions:37

## `js/app/26-upozorneni-tymova-nastenka-sablony.js` (130 ř.)
23 · UPOZORNĚNÍ, TÝMOVÁ NÁSTĚNKA, ŠABLONY, ÚLOŽIŠTĚ
AlertsCard:5 TeamBoard:31 SX:55 PS:56 BL:57 PROGRAM_PRESETS:58 PresetBtn:70 DeployedList:84 backupRunning:95 autoBackup:96 StorageCard:111 VideoUpload:125

## `js/app/27-propojeni-zdravi-zraneni-pohybove.js` (58 ř.)
24 · PROPOJENÍ ZDRAVÍ — zranění ↔ pohybové vyšetření ↔ hlášená bolest
AREA_JOINT:5 JOINT_AREA:6 casesForJoint:7 painHistory:8 newCaseFrom:11 CaseJointScreen:17 HealthLinks:37

## `js/app/28-historie-cviku-hrace-vse.js` (82 ř.)
25 · HISTORIE CVIKŮ HRÁČE — vše, co kdy odcvičil (gym + testy)
exerciseHistory:5 HIST_RANGES:29 histFrom:30 ExerciseHistory:31 ExerciseDetail:48

## `js/app/29-cast-tela-upper-lower.js` (78 ř.)
26 · ČÁST TĚLA (upper / lower / trup) + METODY DÁVKOVÁNÍ
BODY_LBL:5 RE_LOWER:6 RE_UPPER:7 RE_CORE:8 exBody:9 BodyChips:29 BodyTag:32 sx:38 ACCOM:39 METHODS:40 guessMethod:51 methodOf:60 MethodPicker:61 methodLabel:77

## `js/app/30-hrac-vlastni-profil-a.js` (324 ř.)
27 · HRÁČ — vlastní profil a statistiky, vlastní tréninky,
pxInWrite:7 selfProfile:14 lastOf:15 pxMessages:18 playerUnread:23 coachPlayerUnread:24 allPlayerUnread:25 ChatThread:27 PlayerChat:40 CoachPlayerChat:50 PlayerChats:59 syncTplPub:74 playerTemplates:83 PlayerTemplates:84 tplToExs:97 SelfWorkout:102 PlayerTraining:170 PlayerProfile:188 PlayerApp:225 pxOf:277 overloadList:278 syncPxSelf:283

## `js/app/31-evidence-cviku-vysvetlivky-gymy.js` (480 ř.)
28 · EVIDENCE CVIKU, VYSVĚTLIVKY, GYMY A VYBAVENÍ, VARIANTY, VIDEA
GLOSSARY:7 INFO:43 openInfo:44 Info:45 InfoHost:49 TRACK:57 METHOD_TRACK:67 trackOf:68 isEffort:81 e1rmLog:83 TrackChips:90 planTxt:96 SetLog:101 initLog:120 logSummary:129 libEx:138 videoFor:139 VideoBtn:146 syncLib:152 EQUIP:164 EQ_RULES:192 guessEquip:227 equipFor:228 EquipChips:237 gymSupply:245 blockCheck:246 assignStations:255 BlockGymCheck:263 GymSelect:276 GS:283 GymPlan:284 dims:304 GymMap:305 GymEditor:306 GymsView:344 VARIANT_MODS:361 UNIT_TXT:368 variantLabel:369 rootOf:372 ensureVariant:373 VariantPicker:383 libSorted:475

## `js/app/32-progrese-hrace-odpocet-pauzy.js` (216 ř.)
29 · PROGRESE HRÁČE, ODPOČET PAUZY, UPOZORNĚNÍ NA PŘETÍŽENÍ, VIDEO
compactSet:7 isDoneSet:8 perfHistory:9 perfCard:26 sessBest:40 bestTxt:48 improveStreak:49 setsTxt:54 repRange:67 rirTarget:68 actualRir:69 kgStep:70 roundKg:71 progressTarget:72 cmpSet:97 ProgressHint:107 setFeedback:118 applyFeedback:133 REST:146 REST_DEF:147 restFor:148 startRest:149 stopRest:150 restBeep:151 RestTimer:152 summaryItems:169 WorkoutSummary:178 SessionSummary:190 ProgressList:196 ytId:207 VideoModal:208

## `js/app/33-tydenni-vyzva-zlepseni-vuci.js` (200 ř.)
30 · TÝDENNÍ VÝZVA (zlepšení vůči sobě) + NÁVRH LEHČÍHO TÝDNE
computeBoard:9 syncBoard:33 BoardRows:39 TeamChallenge:44 CoachChallenge:56 perfSessions:65 deloadCheck:82 applyDeload:91 deloadActive:105 DeloadRow:106 syncDeloadEvents:111 CODE_ABC:124 genCode:125 normCode:126 normName:127 accessPendingCount:128 ApproveModal:130 RolesEditor:178

## `js/app/34-registrace-schvalovani.js` (182 ř.)
34 · REGISTRACE — žádosti o přístup, schválení / zamítnutí v aplikaci
ACCESS_ROLES:6 ACCESS_STATUS:7 AccessRequests:9 PasswordCard:62 ApproveRow:84 PendingBanner:114 cardOptions:128 CardSelect:132 LinkCardBtn:141 unlinkPx:162 pxEntriesFor:167 AccountLinkCard:168

## `js/app/35-vlastni-trenink-rekordy.js` (503 ř.)
35 · VLASTNÍ TRÉNINK, ZÁPIS SÉRIÍ, REKORDY A ŽEBŘÍČEK, MŮJ TRÉNINK (trenér)
gymAdj:7 ownLib:8 ownSend:9 LOGF:10 FOCUS_FIELDS:12 focusFieldsOf:13 fieldsOf:18 trackFromFields:25 trackForFbc:26 fieldsPatch:27 fieldsTxt:28 FieldPicker:29 pubEx:36 pubBlocks:37 cleanOwnBlocks:38 ownEx:46 ExPickSheet:47 OwnWorkout:67 GymSummary:111 logSetTxt:126 GymResultDetail:135 TrainingLog:142 LF_HEAD:155 fmtDur:156 prevSetsFor:157 prevTxt:167 BODY_CZ:168 FOCUS_MAIN:169 liftEvents:170 exBests:185 prOf:190 prTimeline:197 shortPerson:202 WB_CACHE:203 weekBoard:204 MEDAL:231 WeekBoard:232 ProgressPanel:244 clubPrs:262 ClubPrs:267 RecordsTab:275 DashRecords:279 LeaderboardPage:282 KioskGym:288 selfPidOf:417 ensureSelf:418 MyTrainingView:419 KioskRpe:432 KioskLeaderboard:448 adjKg:466 inSessionAdj:467 OFF_ICE:473 buzz:474 EX_FOCUS:475 maxRefOf:476 LF_ORDER:479 focusOf:480 MePrGoal:494

## `js/app/36-oblibene-sdileni-spolecne.js` (126 ř.)
36 · OBLÍBENÉ TRÉNINKY, SDÍLENÍ KAMARÁDŮM, SPOLEČNÝ TRÉNINK (2+ lidí)
SOC_ABC:12 socCode:13 normCodeIn:14 socialOk:15 myDisplayName:16 cleanTrack:19 planFromW:26 planToW:29 dbGet:32 dbSet:33 shareText:34 useFavs:42 SocialStart:53 SocialBar:77 GroupPanel:99

## `js/app/37-role-trener-chat-kategorie.js` (72 ř.)
37 · ROLE, PŘIŘAZENÍ TRENÉRA HRÁČI, TÝMOVÝ CHAT KATEGORIE (trenéři + hráči)
RoleChecks:9 coachOptions:16 CoachPicker:19 playerCoachNames:25 CatChat:28 myPlayerCat:58 PlayerChatTabs:63

## `js/app/38-vyber-fitko-soubory-odkazy-zamereni.js` (240 ř.)
38 · CHYTRÝ VÝBĚR CVIKŮ (podle bloku A/B/C/D), FITKO A VYBAVENÍ,
rawEx:8 exText:9 BLOCK_PRESETS:12 clubGyms:20 MY_GYM_KEY:24 gymChoice:25 gymTypes:26 missingEquip:31 MyGymEditor:36 GymBar:45 ExPickSheet:61 blocksToPlan:99 planExsFlat:103 planText:104 sharePlanFile:111 readPlanFile:120 PlanFileOpen:123 LINK_CATS:128 CoachLinksView:129 FOCUS_BUCKETS:163 bucketOf:170 sessionFocus:181 SEASON_START:186 focusRange:187 FocusBar:195 FocusCard:199 QualityDonut:214 QualityLegend:228 QualityPie:233

## `js/app/39-napady-chyby.js` (92 ř.)
39 · NÁPADY A CHYBY — vlákna jako na Discordu
FB_TYPES:8 FB_STATUS:9 fbIsCoach:10 fbMyName:11 fbId:12 useFbData:14 fbSeenKey:26 FeedbackBoard:28 FbThread:69

## `js/app/40-karta-hrace-cela.js` (118 ř.)
40 · CELÁ KARTA PRO HRÁČE — pohybové vyšetření, všechny testy, všechny tréninky
__buildCardBase:7 PlayerScreenView:29 PlayerTestsView:38 ATT_TXT:51 PlayerHistoryView:52 PlayerFullCard:64 __buildCardFull:69 PlayerHealthView:80 __PlayerProfileBase:105 PlayerProfile:106

## `js/app/41-hrac-vlastni-trenink.js` (46 ř.)
41 · HRÁČ: VLASTNÍ TRÉNINK STEJNĚ JAKO TRENÉR
pselfCreate:7 PlayerOwnFlow:12

## `js/app/42-obsah-treninku-graf.js` (109 ř.)
42 · OBSAH TRÉNINKŮ — co se trénuje (v % času) za trénink / týden / měsíc / sezonu
CONTENT_BUCKETS:8 ITEM_TO_BUCKET:22 GYM_TO_BUCKET:23 TYPE_TO_BUCKET:24 sessionContent:27 itemBoardSafe:48 contentRange:50 pctOf:59 ContentBar:60 ContentDonut:64 ContentLegend:77 ContentCard:84 ContentPie:102

## `js/app/43-katalog-cviku.js` (119 ř.)
43 · VELKÝ KATALOG CVIKŮ — Max Effort, Dynamic Effort, doplňky / hypertrofie
KAT_FIELDS:10 KAT_SETS:15 KAT_NOTES:20 katEx:25 KATALOG:27 katAdd:28

## `js/app/44-trenink-ve-dvou.js` (138 ř.)
44 · TRÉNINK VE DVOU (a víc) — pozvánka přímo v aplikaci, společné cviky,
PAIR_TTL:11 pairOk:12 hhmm:13 pairSetTxt:14 pairPlanEx:15 pairRegister:19 pairStart:26 pairAddEx:31 pairInvite:36 pairEvent:40 PairInvites:46 PairInviteSheet:79 PairPanel:102 PairMateSets:133

## `js/app/45-rekordy-hlavni-cviky.js` (123 ř.)
45 · REKORDY — Lower body a Upper body
REC_SKIP:9 REC_LIFTS:10 recLiftOf:15 recBests:18 recTables:39 recRank:50 REC_TIMER:58 scheduleRecSync:59 syncRec:60 recFromPub:69 LiftRecords:75 RecordsTab:115 DashRecords:120

## `js/app/46-databaze-cviku.js` (921 ř.)
46 · DATABÁZE CVIKŮ — 876 cviků z free-exercise-db (github.com/yuhonas/free-exercise-db, licence Unlicense = volné dílo)
DB_MUS:8 DB_EX:10

## `js/app/47-oznameni-do-telefonu.js` (168 ř.)
47 · OZNÁMENÍ DO TELEFONU (Web Push)
PUSH_TYPES:7 pushSb:12 pushOk:13 pushIOS:14 pushStandalone:15 pushKeyBytes:16 pushB64:17 pushReg:19 pushSub:23 pushRpc:24 pushPublicKey:25 pushSave:33 pushDefaults:37 pushEnable:39 pushDisable:52 pushRefresh:59 pushGo:75 usePushGo:101 usePushState:111 PushCard:125

## `supabase/functions/push/index.ts` (144 ř.)
=============================================================
SB_URL:9 SB_KEY:10 SUBJECT:11 enc:12 b64u:14 unb64u:19 cat:23 rpc:25 vapidKeys:36 jwtCache:46 vapidAuth:47 hmac:59 encrypt:63 merge:83 running:97

## `supabase/02-registrace.sql`
my_role:21 can_read_doc:28 can_write_doc:36 members: read:52 members: request:55 members: decide:58 members: remove:61 assets: upload:66

## `supabase/03-chat-sdileni-spolecne.sql`
my_cats:10 can_read_doc:24 can_write_doc:36

## `supabase/04-napady-chyby.sql`
can_read_doc:7 can_write_doc:20

## `supabase/05-registrace-bez-cekani.sql`
members: request:7

## `supabase/06-schvalovani-s-tymem.sql`
members: request:7 member_uid:11

## `supabase/07-oznameni-push.sql`
push_subs:22 push_queue:35 push_keys:54 push_uuid:66 push_obj:71 push_arr:74 push_fresh:78 push_today:84 push_approved:88 push_player_uids:95 push_staff_uids:107 push_player_coaches:117 push_staff_name:134 push_player_name:139 push_cat_name:144 push_train_uids:155 push_train_text:162 push_add:175 docs_push:188 docs_push:247 push_wellness_reminder:250 push_kick:272 push_queue_kick:284 push_queue_kick:288 push_keys_get:291 push_keys_set:295 push_claim:301 push_done:336 push_public_key:349 push_save:352 push_remove:363 push_prefs:368 push_test:374

## `supabase/schema.sql`
app_members:11 my_role:18 is_admin:23 members: admin read:29 members: owner write:31 docs:35 can_read_doc:53 can_write_doc:60 docs: read:71 docs: insert:72 docs: update:73 docs: delete:74 jsonb_deep_merge:77 doc_patch:94 docs_touch:102 docs_touch:105 profiles:108 profiles: read:115 profiles: own insert:117 profiles: own update:119 assets: upload:135 assets: admin delete:137

## `css/animace.css` (146 ř.)
posuvník pod vybranou záložkou (nastavuje js/animace.js):8 · posuvný „palec“ u přepínačů (Seg):24 · odezva na stisk (telefon):37 · rekordy: grafický pruh síly + nástup řádků:60 · karty a statistiky: jemný lesk při nástupu:73 · načítání: pulzující logo:78 · obsah po přepnutí záložky jemně najede:82

## `css/app.css` (1252 ř.)
eyebrow / headings:57 · buttons:65 · inputs:85 · seg / tabs / chips / pills:107 · shell:144 · cards & common:185 · menus / modal / toasts:242 · charts:262 · dashboard:278 · calendar:317 · session:360 · board:433 · roster / player:500 · monitoring:540 · physio:567 · periods / lineups / room:595 · kiosk:637 · portal:708 · boot / onboarding:722

## `css/btp-trenink.css` (269 ř.)
rekordy v hlavních cvicích (45):247

## `css/mobile.css` (713 ř.)
všude: dotyk bez probliknutí, plynulé posouvání:7 · okna = vysouvací panely zespodu (telefon):93 · přechody obrazovek a vstup obsahu:107 · přihlášení / registrace: celá obrazovka na telefonu:121 · zápis tréninku na telefonu: větší řádky, palcem dosažitelné:130 · PC: nic nepřetěžovat:136 · 36 · oblíbené, sdílení, společný trénink:152 · čistší telefon: filtry v jednom posuvném řádku, kratší popisky, zarovnané akce:184 · 38 · výběr cviků: doporučení, fitko:214 · 38 · návody a odkazy:230 · 38 · zaměření tréninků:242 · chat na telefonu: bubliny, psaní dole, celá výška:257 · 39 · nápady a chyby:335 · koláč kvalit:355 · 40 · celá karta hráče:396 · zdraví hráče:407 · kalendář na telefonu: všechny dny + pruh dnů:427 · zápis tréninku: přetažení = smazat, pauza, animace:449 · taktická tabule na telefonu:622 · spodní lišta: vždy dobře čitelná a vždy po ruce:651 · Max Effort cíl a guma:678 · trénink ve dvou:690
