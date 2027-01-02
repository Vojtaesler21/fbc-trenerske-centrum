# MAPA projektu (generováno: node tools/mapa.mjs — needitovat ručně)

Formát: `soubor` — popis z hlavičky; pod tím `název:řádek` globálních funkcí, komponent a konstant.

## `index.html` (113 ř.)

_(bez globálních jmen)_

## `js/backend.js` (437 ř.)
BACKEND — náhrada za window.claude nad Supabase
_(bez globálních jmen)_

## `js/mobile.js` (285 ř.)
MOBILNÍ CHOVÁNÍ — haptika, stažení panelu dolů, skrývání navigace
_(bez globálních jmen)_

## `js/animace.js` (111 ř.)
ANIMACE — vlna po klepnutí, odhalení při rolování, počítání čísel,
_(bez globálních jmen)_

## `sw.js` (62 ř.)

CACHE:4 SHELL:5 cacheable:12

## `js/app/01-core-konstanty-ciselniky-utility.js` (229 ř.)
01 · CORE — konstanty, číselníky, utility
LOGO_SRC:7 Logo:8 uid:9 clone:10 num:11 round:12 fmtNum:13 clamp:14 byKey:15 CZ_COLL:16 czSort:17 initials:18 cls:19 plural:20 safeUrl:21 pad:24 toISO:25 fromISO:26 today:27 addDays:28 diffDays:29 weekStart:30 isoWeek:31 DAYS:32 DAYS_LONG:33 MONTHS:34 MONTHS_GEN:35 wdIdx:36 fmtDate:37 fmtShort:44 relDay:45 fmtTs:51 DEFAULT_CATEGORIES:54 SESSION_TYPES:64 SESSION_STATUS:74 ITEM_MODES:76 ROLES:80 roles:90 roleDef:97 staffRoles:99 hasStaffRole:100 rolesLabel:101 rolesPatch:102 POSITIONS:104 AVAIL:106 ATTENDANCE:112 WELLNESS_Q:121 BODY_AREAS:128 RPE_SCALE:131 RTP_STAGES:137 INJURY_TYPES:145 MOVE_RANGE:148 MOVE_SENS:149 MOVE_LABEL:150 JOINTS:157 moveKeys:168 ALL_MOVE_KEYS:169 GOAL_STATUS_VALUES:171 POINT_B:173 DEFAULT_TESTS:188 STRENGTH_LIFTS:198 REL_BANDS:199 relBand:200 EQUIPMENT:203 DRAW_TOOLS:214 acwrTone:225 readinessTone:226 e1rm:227 roundPlate:228

## `js/app/02-store-sdilena-databaze-claude.js` (693 ř.)
02 · STORE — sdílená databáze (claude db), lokální režim, zápisy
COLS:5 LOCAL_KEY:6 S:8 DB:23 listeners:24 notifyQueued:25 notify:26 memoGen:33 memoCheck:34 memo:39 resultsOf:41 resultsIdx:42 pxIdx:43 memoPid:45 useStore:51 pref:58 isObj:64 deepMerge:65 stableStr:73 jsonClean:74 pending:77 OUTBOX_KEY:78 NET_CODES:79 isNetErr:80 mergeOps:81 outboxTimer:86 outboxPaths:87 saveOutbox:88 restoreOutbox:97 retryTimer:113 scheduleRetry:114 flushQueue:118 enqueue:121 runQueue:128 execOp:154 handleWriteError:177 CACHE_COLS:189 CACHE_KEY:190 cacheTimer:191 saveCache:192 writeCache:196 loadCache:198 put:203 patch:213 del:224 putMine:232 delMine:238 bulkPut:244 pubTimers:255 afterWrite:256 isPublic:272 syncPub:273 pubName:283 syncRoster:287 pubView:296 boot:330 staleTimer:366 subscribeAll:367 startPortal:400 startLocal:412 localTimer:422 saveLocal:423 cfg:429 categories:430 catById:431 UNMEASURED_TESTS:433 testDefs:434 myStaff:435 myRole:436 myRoles:442 canManage:448 canMed:449 MED_CATS:452 medOnly:453 myCats:454 painRecent:461 medExtra:465 scopeCats:466 inScope:467 playersList:469 playersInScope:473 playerName:474 sessionPlayers:475 sessionsList:479 staffName:481 profTimer:488 resolveProfiles:489 loadEntries:503 loadSummary:513 dailyLoads:522 wellnessFor:528 wellBaseline:537 readinessFlag:545 zTxt:554 wellScore:555 latestWellness:556 wellnessHistory:560 attIdxS:566 attIdx:567 attendanceStats:573 best1RM:581 activeInjuries:602 availability:605 itemBoard:609 seedDemo:612 demoBoard:674 hasStrength:684 defaultCat:685 YOUNG_CATS:687 isYoung:688 YOUNG_TYPES:689 typesFor:690 olderInScope:691

## `js/app/03-ui-sdilene-komponenty.js` (281 ř.)
03 · UI — sdílené komponenty
ICONS:5 Icon:53 Btn:57 TF:64 Field:77 Sel:80 TimeSel:87 Seg:94 Pill:97 TypeTag:100 Avatar:104 Empty:107 Card:110 PageHead:117 Tabs:120 Modal:128 ErrorGuard:144 ConfirmBtn:158 toasts:167 toast:168 Toasts:174 Spark:181 Bars:199 Meter:208 Stat:212 PlayerPicker:217 AvailDot:237 TodayBar:244 CatSwitch:249 CatSelect:257 offerDownload:263

## `js/app/04-takticka-tabule-florbalove-hriste.js` (468 ř.)
04 · TAKTICKÁ TABULE — florbalové hřiště 40 × 20 m (1000 × 500)
M:5 emptyBoard:6 smoothPath:11 simplify:24 r1:31 VERT_MQ:35 useVertBoard:36 TOUCH_MQ:43 isTouchBoard:44 useBoardFs:45 upright:52 Rink:54 Equip:73 Token:93 Drawing:106 Trails:126 BoardSVG:139 BoardView:160 BoardEditor:226

## `js/app/05-kalendar-a-treninky-florbal.js` (846 ř.)
05 · KALENDÁŘ A TRÉNINKY (florbal, gym, pohybovka, zápas…)
POHYB_TEMPLATE:5 GYM_SKELETON:13 skelEx:20 GYM_TEMPLATE:21 newSession:23 duplicateSession:38 WED_SLOTS:50 repeatWednesday:51 sessionTitle:66 icsText:68 icsDownload:78 sessionMinutes:83 RUN_SRC:87 runningSids:88 SessionChip:89 CalendarView:97 planLook:165 PlanHead:166 SessHead:202 SessionView:228 clockAdd:286 txtLines:292 itemFromDrill:294 ITEM_NOTES:297 itemNotes:307 PlanEditor:309 drillFromItem:381 PlanItem:384 PlanViewer:434 ItemsEditor:459 GymProgram:538 BlocksEditor:541 parseQuick:574 MOD_MODES:582 exMod:583 NM_BUSY:586 needsMethod:587 altEx:588 effectiveEx:594 modSummary:608 ModsEditor:609 sessionRiskFor:625 MVT:634 mvtFor:635 lvPoints:636 lvProfile:649 VbtCard:659 LibPick:694 GymExRow:701 GymResults:769 AttendancePanel:785 RpePanel:806 FeedbackPanel:831

## `js/app/06-hraci-soupiska-profil-kondicni.js` (256 ř.)
06 · HRÁČI — soupiska, profil, kondiční karta, testy
addPlayer:5 pxStatus:11 RosterView:12 PlayerView:54 PlayerOverview:101 useCard:137 ConditionCard:142 MovementScreen:155 MoveCell:177 testEntries:199 saveTestEntry:200 removeTestEntry:205 latestTest:206 bestTest:207 TestForm:212 PlayerDev:239

## `js/app/07-monitoring-pripravenost-zatez-dochazka.js` (337 ř.)
07 · MONITORING (připravenost, zátěž, docházka, testy) + FYZIO
DayStrip:6 ReadinessBoard:18 LoadTable:47 LoadForm:82 AttendanceTable:98 TeamTests:108 BulkTestForm:135 stageAvail:153 saveCase:154 PhysioCases:175 CaseCard:201 RTP_CRITERIA:211 INJ_CONTEXT:218 INJ_CONTACT:219 INJ_ONSET:220 INJ_REC:221 critList:222 critMet:223 stageProgress:229 caseDaysLost:233 CritRow:235 CaseForm:248 PlayerPhysio:326

## `js/app/08-knihovna-zasobnik-cviceni-gym.js` (101 ř.)
08 · KNIHOVNA — zásobník cvičení, gym cviky, materiály
LibraryView:5 GymLibrary:15 MAT_FOLDERS:63 Materials:64

## `js/app/09-rozvoj-obdobi-hraci-den.js` (223 ř.)
09 · ROZVOJ (období), HRACÍ DEN (sestavy), ŠATNA, KARTY TRENÉRŮ
EVAL_SCALE:5 PeriodsView:8 PeriodEditor:24 LINE_SLOTS:56 LineupsView:57 LineupEditor:68 COACH_SPEC:118 COACH_FIELDS:119 coachCard:123 filledVal:124 coachCardFill:125 saveMyCard:126 CoachInfoForm:134 CoachCardView:156 CoachCardNudge:168 CoachCardsView:176 PrivateCoachNotes:192 CoachList:216

## `js/app/10-zapis-hrace-hracska-aplikace.js` (36 ř.)
10 · ZÁPIS HRÁČE (hráčská aplikace) — wellness, gym, RPE
KioskWellness:5

## `js/app/11-hracsky-pohled-jen-cteni.js` (55 ř.)
11 · HRÁČSKÝ POHLED (jen čtení přes odkaz) — kalendář a plány
PortalApp:5

## `js/app/12-nastaveni-tym-a-role.js` (216 ř.)
12 · NASTAVENÍ — tým a role, klub, oznámení, import/export
SETTAB_ALIAS:5 SettingsView:6 PeopleAdmin:18 InviteHelp:28 Announcements:42 StaffAdmin:54 MyProfile:69 ClubSettings:80 DataTools:113 rb:152 buildImport:157

## `js/app/13-prehled-aplikacni-ram-navigace.js` (159 ř.)
13 · PŘEHLED + APLIKAČNÍ RÁM (navigace, router, onboarding)
go:5 NAV_GROUPS:8 YOUNG_NAV:15 NAV:20 MOBILE_NAV:21 MOBILE_LABEL:22 useRoute:24 routeView:29 navActive:60 SyncBadge:62 Onboarding:72 App:101

## `js/app/14-silove-kondicni-priprava-hub.js` (352 ř.)
14 · SILOVĚ-KONDIČNÍ PŘÍPRAVA — hub, programy, tréninky, maxima, karty
SC_TYPES:5 KEY_LIFTS:6 KONDICE_GROUPS:9 KONDICE_SUB:10 KondiceView:11 scSessions:42 compliance:43 recentPRs:49 onePerProgram:68 ScSessions:69 moveLabel:85 ProgramsView:94 MD_SEQ:118 MD_WEEKS:119 DE_WAVE:121 mdSeq:122 mdRot:123 mdEx:124 deSets:125 meEx:126 MD_LEG:128 mdCfg:129 mdSessions:133 mdMain:176 mdExTxt:177 ExSlot:179 RotPick:185 MD_KIND:195 MD_PARTS:196 MD_LIGHT:197 MD_SEC:199 MD_SECK:200 mdSecKinds:203 mdKindLabels:204 secEx:205 wdOrd:206 mdSlots:207 ACC_OPT:208 CK_LABEL:209 MdBlockCard:210 ProgramEditor:271

## `js/app/15-taktika-playbook-zasobnik-cviceni.js` (155 ř.)
15 · TAKTIKA (playbook) + ZÁSOBNÍK CVIČENÍ ve stylu XPS
TACTIC_CATS:5 DRILL_PHASES:16 INTENSITY:17 favs:18 toggleFav:19 syncTacticPub:22 TacticsView:33 TacticModal:57 DrillEditor:103

## `js/app/16-profil-hrace-silne-slabe.js` (333 ř.)
16 · PROFIL HRÁČE (silné/slabé stránky), TĚLESNÁ HMOTNOST,
playerBW:9 setTargetKg:18 jointStatus:25 JSTATUS:32 goalOptimal:33 goalTone:34 autoProfile:37 StrengthsCard:64 BulkStrengthForm:86 S3:121 S4:122 EX:123 EXERCISE_SEED:124 SeedLibraryBtn:200 gymexBy:208 seedOrLib:209 limitationPlan:212 createLimitationSession:251 createLimitationProgram:257 DiagnosticsView:268 seasonStart:312 exposureHours:313

## `js/app/17-balik-a-b-opakovani.js` (238 ř.)
17 · BALÍK A+B — opakování, chybějící data, šablony týdne,
cloneSessionTo:8 RepeatBox:16 WEEK_TEMPLATES:50 WeekTemplateBtn:62 EX_JOINTS:90 exerciseJoints:100 sessionRisks:107 RiskWarnings:131 LineChart:155 ProgressCharts:174 RANGE_RANK:214 mvScore:215 Reassessment:216

## `js/app/18-zjednoduseni-sestava-v-zapase.js` (72 ř.)
18 · ZJEDNODUŠENÍ — sestava v zápase, dnes udělat, tlačítko +,
MatchLineup:8 repeatLast:17 SearchModal:27 Fab:47 applyTheme:62 ThemeSwitch:67

## `js/app/19-zasobnik-cviceni-po-kartach.js` (160 ř.)
19 · ZÁSOBNÍK CVIČENÍ PO KARTÁCH
DRILL_SECTIONS:8 POHYB_SECTIONS:20 sectionsFor:25 drillDomain:26 drillSection:27 drillTopic:37 DrillCard:39 DrillLibrary:51 DrillSectionFields:126 DrillPicker:140

## `js/app/20-rust-a-biologicke-dospivani.js` (90 ř.)
20 · RŮST A BIOLOGICKÉ DOSPÍVÁNÍ (PHV)
sexOf:6 ageAt:7 growthEntries:8 maturityOffset:9 growthVelocity:19 MAT_STATUS:28 maturity:29 PHV_ADVICE:41 PlayerGrowth:50

## `js/app/21-upozorneni-udalosti-zvonek-odbery.js` (174 ř.)
21 · UPOZORNĚNÍ — události, zvonek, odběry, e-mailové předvolby
TOPICS:5 muteDepth:15 quiet:16 recentEv:17 logEvent:18 EV_COLS:32 autoEvent:45 notifyPrefs:69 saveNotifyPrefs:75 canSeeEvent:81 myEvents:87 unreadCount:91 markSeen:92 seenEventIds:94 onEventsSnapshot:95 pruneEvents:107 NotifyBell:113 NotifyPanel:119 NotifySettings:135

## `js/app/22-pdf-zpravy-hrac-rodice.js` (171 ř.)
22 · PDF ZPRÁVY — hráč (rodiče / lékař / trenér), případ, fyzio
loadedScripts:5 loadScript:6 htmlToPdf:10 PDF_STATE:41 openPdf:42 exportPlayerPdf:43 exportCasePdf:44 exportPhysioPdf:45 exportSeasonPdf:46 exportTrainingsPdf:47 PdfHost:48 PdfPreview:54 PdfHead:75 PSec:78 PlayerReport:79 CaseReport:127 PhysioReport:141

## `js/app/23-hracske-ucty-px-uid.js` (268 ř.)
23 · HRÁČSKÉ ÚČTY (px/<uid>) — hráč zapisuje do svého dokumentu,
normTxt:6 myPx:7 portalWrite:11 hydratePortal:31 startPx:70 pxTimer:89 schedulePx:90 buildCard:91 syncPx:110 PlayerCardView:148 POS_OPTS:168 cleanProfile:169 pxRequest:172 PlayerProfileForm:173 PxLink:191 PlayerAccounts:232

## `js/app/24-rychly-zapis-jeden-radek.js` (56 ř.)
24 · RYCHLÝ ZÁPIS — jeden řádek = test do karty, grafu i maxim
LIFT_ALIAS:5 quickParse:6 QuickLog:33

## `js/app/25-chat-treneru-kanaly-po.js` (42 ř.)
25 · CHAT TRENÉRŮ — kanály po kategoriích, @zmínky hráčů a trenérů
ChatView:5 chatUnread:36 PlayerChatMentions:37

## `js/app/26-upozorneni-tymova-nastenka-sablony.js` (83 ř.)
26 · UPOZORNĚNÍ, TÝMOVÁ NÁSTĚNKA, ŠABLONY, ÚLOŽIŠTĚ
SX:8 PS:9 BL:10 PROGRAM_PRESETS:11 PresetBtn:23 DeployedList:37 backupRunning:48 autoBackup:49 StorageCard:64 VideoUpload:78

## `js/app/27-propojeni-zdravi-zraneni-pohybove.js` (58 ř.)
27 · PROPOJENÍ ZDRAVÍ — zranění ↔ pohybové vyšetření ↔ hlášená bolest
AREA_JOINT:5 JOINT_AREA:6 casesForJoint:7 painHistory:8 newCaseFrom:11 CaseJointScreen:17 HealthLinks:37

## `js/app/28-historie-cviku-hrace-vse.js` (82 ř.)
28 · HISTORIE CVIKŮ HRÁČE — vše, co kdy odcvičil (gym + testy)
exerciseHistory:5 HIST_RANGES:29 histFrom:30 ExerciseHistory:31 ExerciseDetail:48

## `js/app/29-cast-tela-upper-lower.js` (102 ř.)
29 · ČÁST TĚLA (upper / lower / trup) + METODY DÁVKOVÁNÍ
BODY_LBL:5 RE_LOWER:6 RE_UPPER:7 RE_CORE:8 gymexByName:10 exBody:11 BodyChips:31 BodyTag:34 sx:40 ACCOM:41 repsLoHi:43 METHODS:44 guessMethod:55 methodOf:64 MethodPicker:65 methodLabel:81 METHOD_SHORT:84 MethodTag:85 MethodChip:101

## `js/app/30-hrac-vlastni-profil-a.js` (374 ř.)
30 · HRÁČ — vlastní profil a statistiky, vlastní tréninky,
pxInWrite:7 selfProfile:14 lastOf:15 pxMessages:18 playerUnread:23 coachPlayerUnread:24 allPlayerUnread:25 ChatThread:27 PlayerChat:40 CoachPlayerChat:50 PlayerChats:59 syncTplPub:74 playerTemplates:83 PlayerTemplates:84 tplToExs:97 SelfWorkout:102 PlayerTraining:173 PlayerProfile:193 TodayFull:239 PlayerApp:248 pxOf:327 overloadList:328 syncPxSelf:333

## `js/app/31-evidence-cviku-vysvetlivky-gymy.js` (514 ř.)
31 · EVIDENCE CVIKU, VYSVĚTLIVKY, GYMY A VYBAVENÍ, VARIANTY, VIDEA
GLOSSARY:7 INFO:43 openInfo:44 Info:45 InfoHost:49 TRACK:57 METHOD_TRACK:67 trackOf:68 isEffort:81 e1rmLog:83 TrackChips:90 planTxt:96 MsReps:103 SetLog:110 initLog:130 logSummary:139 LIB_IX:149 libEx:150 videoFor:155 linksFor:163 ytSearch:167 addExLink:168 VideoBtn:175 syncLib:185 EQUIP:198 EQ_RULES:226 guessEquip:261 equipFor:262 EquipChips:271 gymSupply:279 blockCheck:280 assignStations:289 BlockGymCheck:297 GymSelect:310 GS:317 GymPlan:318 dims:338 GymMap:339 GymEditor:340 GymsView:378 VARIANT_MODS:395 UNIT_TXT:402 variantLabel:403 rootOf:406 ensureVariant:407 VariantPicker:417 libSorted:509

## `js/app/32-progrese-hrace-odpocet-pauzy.js` (224 ř.)
32 · PROGRESE HRÁČE, ODPOČET PAUZY, UPOZORNĚNÍ NA PŘETÍŽENÍ, VIDEO
compactSet:7 isDoneSet:8 perfHistory:9 perfCard:26 sessBest:40 bestTxt:48 improveStreak:49 setsTxt:54 repRange:67 normRange:69 repRangeTxt:70 repRangeOf:71 rirTarget:72 actualRir:73 kgStep:74 roundKg:75 progressTarget:76 cmpSet:101 ProgressHint:111 setFeedback:122 applyFeedback:137 REST:150 REST_DEF:151 restFor:152 startRest:153 stopRest:154 BEEP_CTX:156 beepCtx:157 restBeep:159 RestTimer:160 summaryItems:177 WorkoutSummary:186 SessionSummary:198 ProgressList:204 ytId:215 VideoModal:216

## `js/app/33-tydenni-vyzva-zlepseni-vuci.js` (202 ř.)
33 · TÝDENNÍ VÝZVA (zlepšení vůči sobě) + NÁVRH LEHČÍHO TÝDNE
computeBoard:9 syncBoard:33 BoardRows:39 TeamChallenge:44 perfSessions:58 deloadCheck:75 applyDeload:84 deloadActive:98 DeloadRow:99 syncDeloadEvents:104 CODE_ABC:117 genCode:118 normCode:119 normName:120 accessPendingCount:121 ApproveModal:123 RolesEditor:171 startApp:193

## `js/app/34-registrace-schvalovani.js` (181 ř.)
34 · REGISTRACE — žádosti o přístup, schválení / zamítnutí v aplikaci
ACCESS_ROLES:6 AccessRequests:8 PasswordCard:61 ApproveRow:83 PendingBanner:113 cardOptions:127 CardSelect:131 LinkCardBtn:140 unlinkPx:161 pxEntriesFor:166 AccountLinkCard:167

## `js/app/35-vlastni-trenink-rekordy.js` (549 ř.)
35 · VLASTNÍ TRÉNINK, ZÁPIS SÉRIÍ, REKORDY A ŽEBŘÍČEK, MŮJ TRÉNINK (trenér)
gymAdj:7 ownLib:8 ownSend:9 LOGF:10 FOCUS_FIELDS:12 focusFieldsOf:13 fieldsOf:18 trackForFbc:25 fieldsPatch:26 fieldsTxt:27 FieldPicker:28 pubEx:35 pubBlocks:36 cleanOwnBlocks:37 ownEx:45 OwnWorkout:46 TrainingLog:91 LF_HEAD:112 fmtDur:113 prevSetsFor:114 prevTxt:124 BODY_CZ:125 FOCUS_MAIN:126 liftEvents:127 exBests:142 prOf:147 prTimeline:154 shortPerson:159 WB_CACHE:160 weekBoard:161 MEDAL:188 WeekBoard:189 ProgressPanel:201 clubPrs:219 ClubPrs:224 KG_FLUSH:232 KioskGym:233 selfPidOf:410 ensureSelf:411 ensureSelfFor:413 CoachPick:415 CoachPlans:421 MyTrainingView:444 KioskRpe:459 adjKg:490 inSessionAdj:491 OFF_ICE:497 buzz:498 EX_FOCUS:499 maxRefOf:500 LF_ORDER:503 focusOf:504 MePrGoal:518 IDLE_END_MS:531 autoCloseIdle:532

## `js/app/36-oblibene-sdileni-spolecne.js` (126 ř.)
36 · OBLÍBENÉ TRÉNINKY, SDÍLENÍ KAMARÁDŮM, SPOLEČNÝ TRÉNINK (2+ lidí)
SOC_ABC:12 socCode:13 normCodeIn:14 socialOk:15 myDisplayName:16 cleanTrack:19 planFromW:26 planToW:29 dbGet:32 dbSet:33 shareText:34 useFavs:42 SocialStart:53 SocialBar:77 GroupPanel:99

## `js/app/37-role-trener-chat-kategorie.js` (71 ř.)
37 · ROLE, PŘIŘAZENÍ TRENÉRA HRÁČI, TÝMOVÝ CHAT KATEGORIE (trenéři + hráči)
RoleChecks:9 coachOptions:16 CoachPicker:19 CatChat:27 myPlayerCat:57 PlayerChatTabs:62

## `js/app/38-vyber-fitko-soubory-odkazy-zamereni.js` (246 ř.)
38 · CHYTRÝ VÝBĚR CVIKŮ (podle bloku A/B/C/D), FITKO A VYBAVENÍ,
rawEx:8 exText:9 BLOCK_PRESETS:12 clubGyms:20 MY_GYM_KEY:24 gymChoice:25 gymTypes:26 missingEquip:31 MyGymEditor:36 GymBar:45 ExPickSheet:61 blocksToPlan:99 planExsFlat:103 planText:104 sharePlanFile:111 readPlanFile:120 PlanFileOpen:123 LINK_CATS:128 CoachLinksView:129 FOCUS_BUCKETS:163 bucketOf:170 sessionFocus:181 SEASON_START:192 focusRange:193 FocusBar:201 FocusCard:205 QualityDonut:220 QualityLegend:234 QualityPie:239

## `js/app/39-napady-chyby.js` (92 ř.)
39 · NÁPADY A CHYBY — vlákna jako na Discordu
FB_TYPES:8 FB_STATUS:9 fbIsCoach:10 fbMyName:11 fbId:12 useFbData:14 fbSeenKey:26 FeedbackBoard:28 FbThread:69

## `js/app/40-karta-hrace-cela.js` (115 ř.)
40 · CELÁ KARTA PRO HRÁČE — pohybové vyšetření, všechny testy, všechny tréninky
__buildCardBase:7 PlayerScreenView:29 PlayerTestsView:38 ATT_TXT:51 PlayerHistoryView:52 __buildCardFull:66 PlayerHealthView:77 __PlayerProfileBase:102 PlayerProfile:103

## `js/app/41-hrac-vlastni-trenink.js` (56 ř.)
41 · HRÁČ: VLASTNÍ TRÉNINK STEJNĚ JAKO TRENÉR
pselfCreate:7 pselfExport:13 PlayerOwnFlow:25 RunBar:53

## `js/app/42-obsah-treninku-graf.js` (109 ř.)
42 · OBSAH TRÉNINKŮ — co se trénuje (v % času) za trénink / týden / měsíc / sezonu
CONTENT_BUCKETS:8 ITEM_TO_BUCKET:22 GYM_TO_BUCKET:23 TYPE_TO_BUCKET:24 sessionContent:27 itemBoardSafe:48 contentRange:50 pctOf:59 ContentBar:60 ContentDonut:64 ContentLegend:77 ContentCard:84 ContentPie:102

## `js/app/43-katalog-cviku.js` (119 ř.)
43 · VELKÝ KATALOG CVIKŮ — Max Effort, Dynamic Effort, doplňky / hypertrofie
KAT_FIELDS:10 KAT_SETS:15 KAT_NOTES:20 katEx:25 KATALOG:27 katAdd:28

## `js/app/44-trenink-ve-dvou.js` (146 ř.)
44 · TRÉNINK VE DVOU (a víc) — pozvánka přímo v aplikaci, společné cviky,
PAIR_TTL:11 pairOk:12 hhmm:13 pairSetTxt:14 pairPlanEx:15 pairRegister:19 pairStart:26 pairAddEx:31 pairInvite:36 pairEvent:40 PairInvites:46 PairInviteSheet:79 PairPanel:107 PairMateSets:138

## `js/app/45-rekordy-hlavni-cviky.js` (128 ř.)
45 · REKORDY — Lower body a Upper body
REC_SKIP:9 REC_LIFTS:10 recLiftOf:15 recBests:18 recTables:40 recRank:51 REC_TIMER:59 scheduleRecSync:60 syncRec:61 recFromPub:70 LiftRecords:76 RecordsTab:116 DashRecords:121

## `js/app/46-databaze-cviku.js` (948 ř.)
46 · DATABÁZE CVIKŮ — 876 cviků z free-exercise-db (github.com/yuhonas/free-exercise-db, licence Unlicense = volné dílo)
EX_MODS:9 canonEx:10 DB_MUS:22 DB_EX:24

## `js/app/47-oznameni-do-telefonu.js` (174 ř.)
47 · OZNÁMENÍ DO TELEFONU (Web Push)
LIN_PUSH:7 PUSH_TYPES:8 pushSb:15 pushOk:16 pushIOS:17 pushStandalone:18 pushKeyBytes:19 pushB64:20 pushReg:22 pushSub:26 pushRpc:27 pushPublicKey:28 pushSave:36 pushDefaults:40 pushEnable:42 pushDisable:55 pushRefresh:62 pushGo:78 usePushGo:107 usePushState:117 PushCard:131

## `js/app/48-prehled-zapasy-liga.js` (170 ř.)
48 · PŘEHLED (nový) — logo, další zápas / MATCH WEEK, týden Po–Ne,
LIGA_DEMO:9 ligyDoc:18 ligaCat:20 ligaData:24 LeagueTable:33 statsData:49 LigaStatCard:62 weekReport:71 WeekReport:81 shortName:90 PlayerStats:91 MatchBanner:111 Dashboard:127

## `js/app/49-kalendar-gym-rezervace.js` (183 ř.)
49 · KALENDÁŘ — přidání (florbal, týmový gym, zápas), povinný gym každou středu,
OPEN_GYM:10 ogDay:14 OG_TXT:15 slotEnd:16 isOpenGymDay:17 teamGymBase:20 newTeamGym:23 seasonEnd:24 planWednesdays:25 NewSessionMenu:37 GR:63 grKey:64 grCloud:65 grMeName:66 grLocal:67 grLoad:68 useGymRes:77 grList:78 grState:80 grApprove:81 grMine:86 grPast:87 grReserve:88 grCancel:101 SlotRow:112 OpenGymSlots:127 OpenGymModal:132 openGym:142 OpenGymHost:143 OpenGymDay:145 OpenGymCard:157 syncMatchFeed:169

## `js/app/50-kondice-prehled-dnes.js` (141 ř.)
50 · KONDICE — Přehled = jen dlaždice se souhrnem (klik → detail),
kondiceStatus:12 kondiceData:27 surname:50 openGymCount:51 AttentionCard:54 GymWeekCard:62 MissingCard:74 cz:87 KTile:89 KondiceHome:97

## `js/app/51-bod-b.js` (94 ř.)
51 · BOD B — automatické vyhodnocení, jestli je hráč v cílovém stavu
BODB_STR:11 BODB_SPEED:12 BODB_PILLARS:13 BODB_ICON:14 CONNECTIVE:15 bodbPain:17 bodbMoves:22 bodbStrength:25 bodbJoint:32 bodbReactive:44 bodB:55 BodBView:66

## `js/app/52-nemoc-fyzio-karta.js` (151 ř.)
52 · ZDRAVÍ → NEMOC (čistě nemoci, ne zranění) + Fyzio v profilu
ILLNESSES:8 illList:9 activeIllness:10 illDays:11 syncIllAvail:14 saveIllness:22 IllnessForm:32 IllRow:55 IllnessView:65 _PlayerPhysio:93 PlayerPhysio:94 PlayerBodB:112 CardsOverview:120 GymLibraryPage:140

## `js/app/53-co-merime.js` (61 ř.)
53 · JEN TO, CO OPRAVDU MĚŘÍME
pxIllWrite:15 OwnIllnessCard:22 syncPxIllness:44

## `js/app/54-maxko-de-bulharska.js` (310 ř.)
54 · AKTUÁLNÍ MAXIMÁLKA A RYCHLOST, ME / DE, DOPORUČENÍ PODLE BODU B,
SB_WIN:15 SB_SPEED_WEEKS:16 BULG_GAP:17 BULG_DAY:18 sbBody:20 sbEx:21 SB_SKIP:25 SB_ISO:26 SB_COMP:27 isCompoundLift:28 meEvents:34 curMax:68 relStrength:80 deEvents:87 curSpeed:102 bodbSpeed:117 sbBlockers:127 lastMaxHit:135 ExSbExtras:142 surnameOf:177 hm:180 toH:181 sessionsFor:182 bulgProtocol:186 bulgTimes:196 bulgSets:205 BULG_DONE_KEY:206 useBulgDone:207 SbPlanCard:214 _PlayerBodB:227 PlayerBodB:228 PlayerTests:233 PDF_DAYS:264 pdfStats:265 PdfCondition:280

## `js/app/55-cyklus-kalendar-karta-trenera.js` (163 ř.)
55 · 28DENNÍ CYKLUS MAXKA A RYCHLOSTI, KALENDÁŘ HRÁČE (+ bulharská metoda),
CYCLE_DAYS:10 maxCycle:12 lastSpeedTest:17 speedCycle:22 inBodB:27 sbPlan:30 MaxCycleHint:46 BulgWeek:56 PlayerCalendar:66 BodyEntry:79 OwnSessions:104 CoachOwnCard:111 MyCardPage:128 coachWellOn:138 CoachWellness:139 CoachWellNudge:152

## `js/app/56-individualni-trenink.js` (51 ř.)
56 · INDIVIDUÁLNÍ TRÉNINKY V KALENDÁŘI
isIndiv:8 indivGroup:11 indivWho:18 openIndiv:20 IndivHost:21 CalChip:35

## `js/app/57-trener-objem-navrhy-porovnani.js` (104 ř.)

doneSets:2 volByWeek:4 weekVol:8 volWeeks:9 VolumeCard:10 ReadinessCard:18 CoachNotes:28 adjReasons:39 adjPct:47 AdjustSuggest:48 MissedToday:70 CompareCard:87

## `js/app/58-zapas-hodnoceni-rozcvicka.js` (56 ř.)

MATCH_TAGS:2 FEEL:3 sendPx:4 MatchPanel:6 WarmupPanel:27 MatchEvalCard:45

## `js/app/59-pdf-sezona-treninky.js` (30 ř.)

PDF_PERIODS:2 periodFrom:3 avgOf:4 SeasonReport:6 TrainingsReport:22

## `js/app/60-hrac-cile-zebricky-odznaky.js` (115 ř.)

goalsOf:4 GOAL_ST:5 GoalsCard:6 GoalsPending:23 PainBtn:33 rmGain:42 lbRows:47 monthBadges:54 _syncRec:76 LB_TABS:85 Leaderboards:86 BadgesCard:99 REST_LOCK:108 _startRest:109

## `js/app/61-zivy-kalendar-cas-pripominky.js` (44 ř.)

liveCalUrl:2 LiveCalBtn:9 WellTime:22 ACCENTS:30 _applyTheme:31 _ThemeSwitch:38 ThemeSwitch:39

## `js/app/62-novinky-log-zmen.js` (140 ř.)

CHANGELOG:3 newsList:116 newsUnseen:117 NewsPage:118 NewsNudge:131

## `js/app/63-stagnace-wellness-vaha-zraneni.js` (104 ř.)

stagnation:4 StagnationCard:14 WellTrendCard:25 bwHist:38 bwDrop:39 WeightCard:46 WeightAlerts:55 TeamHeat:64 caseSpans:74 InjurySeason:80 LOAD_LADDER:95 LoadLadder:96

## `js/app/64-uspesnost-treneru-pruvodce.js` (55 ř.)

coachPlayers:2 CoachSuccess:7 _CoachCardsView:21 CoachCardsView:22 ONB:25 PlayerTour:32 _PlayerApp:41 PlayerApp:42 AnonFeedback:45

## `js/app/65-kotouce-graf-cviku.js` (208 ř.)
[partie, cx, cy, rx, ry] – vlevo zepředu, vpravo zezadu
PLATES:4 PLATE_CLR:5 platesFor:7 PlateCalc:12 ExMaxSpark:34 LIVE:48 liveJoin:49 livePR:57 prNow:62 WeekRecap:70 altWords:88 altFor:89 MUSCLES:101 musclesOf:115 MM_SHAPES:117 MuscleMap:123 sharePR:145 HealthCard:164

## `js/app/66-sjednoceni-nazvu-cviku.js` (44 ř.)
66 · SJEDNOCENÍ NÁZVŮ CVIKŮ — „Bench Press (Close Grip)“, „DB Bench Press“ (pravidla: canonEx v 46).
unifyPlan:7 UnifyNamesBtn:28

## `js/app/67-vlastni-reporty.js` (111 ř.)

rAvg:3 rTable:4 rName:5 AcwrRisk:7 SquadAvail:15 ByPosition:24 MatchWeek:31 PainMap:43 DevPlan:50 REPORT_TEMPLATES:59 REPORT_WIDGETS:65 ReportsPage:83

## `js/app/68-florbal-silovka.js` (37 ř.)

SPORT_GYM:3 sportMin:4 sportAt:5 useSport:10 SportSwitch:24 GymAlerts:26 SportNav:30

## `js/app/69-povinne-rpe.js` (54 ř.)

RPE_FROM:3 RPE_TYPES:4 GRADES:5 sessionSpan:6 wasAbsent:7 rpeOwed:9 rpeDue:16 fbFlush:18 fbSend:26 RpeGate:27 activeNow:37 useActiveNow:48

## `js/app/70-trenink-z-papiru.js` (214 ř.)
70 · TRÉNINK Z PAPÍRU + ZÁSOBNÍK VEDLE PLÁNU
PAPER_MODES:10 paperMode:19 PAPER_TIME:20 RE_RANGE:21 RE_START:22 RE_MIN:23 RE_LEAD:25 RE_TAIL:26 RE_TAIL_NO:27 minOf:28 trimSep:29 isDetail:31 paperLine:34 PAPER_LABELS:63 paperLabel:73 paperXps:79 paperEnds:81 paperDrill:82 paperParse:88 paperItem:117 drillsFor:122 paperBase:123 QuickItem:126 PAPER_HINT:141 usePaperText:143 PaperModal:148 PaperItems:159 DrillSide:188

## `js/app/71-mladsi-kategorie.js` (192 ř.)
71 · MLADŠÍ KATEGORIE (Přípravka, Elévové, Mladší žáci a žákyně)
youngCat:10 YOUNG_GROUPS:15 hasGroups:17 YOUNG_POHYB:18 dmBlock:27 dmId:32 dmSave:33 DmFocus:38 hasPlan:57 attOf:58 YoungHome:59 YoungAttendance:94 YoungPlayer:107 WA_HEAD:119 WA_META:120 RE_WDAY:121 RE_TYPEW:122 waDate:123 waParse:133 YOUNG_HINT:158 YoungPaste:159 isReportCat:191

## `js/app/72-schuzky-a-rozbory.js` (219 ř.)
72 · SCHŮZKY S TRENÉRY (jen šéftrenér, soukromé) A ROZBORY VIDEÍ
isHead:7 MT_FIELDS:8 mtId:15 meetings:16 mtCoaches:18 mtNames:20 copyTxt:21 mtParse:24 mtPrompt:39 mtFacts:52 MtFacts:58 MtTasks:68 MT_DRAFT:70 MeetingEdit:71 mtText:105 MeetingCard:106 Meetings:118 mdInline:132 MdText:133 rzParse:146 RZ_PROMPT:157 rzList:168 matchFor:169 RozborEdit:170 RozborView:193 RozboryList:202 RozboryPage:211 MatchRozbory:218

## `js/app/73-akcni-plan-hrace.js` (121 ř.)
73 · AKČNÍ PLÁN HRÁČE (Starší žáci, Dorostenci): florbalové silné a slabé stránky, 1–3 body, na kterých pracuje
DEV_SKILLS:7 DEV_GK:12 DEV_ST:13 devSt:14 devLast:15 devOpen:16 devPublic:18 DevRate:23 DevGoal:45 DevCols:63 ActionPlan:67 DevSummary:92 DevTeam:99 PlayerDevView:113

## `js/app/74-slozky-cviceni.js` (173 ř.)
74 · SLOŽKY CVIČENÍ DOROSTU — strom složek nad zásobníkem (vytvořit, přejmenovat, přesunout), koš, videa u cvičení
FLD_DEFAULT:8 FLD_ICON:27 FLD_COLORS:28 fldNodes:29 fldGet:30 fldKids:31 fldTree:33 fldUnder:36 fldCrumbs:37 fldRootOf:38 fldOptions:39 fldSave:40 fldCreate:44 fldRemove:46 drillLive:52 drillDorost:53 hasDiagram:54 canPlay:56 drillVideo:57 trashDrill:58 DrillVideo:60 DrillThumb:68 FolderDialog:72 VideoDialog:79 MoveDialog:94 DrillFolders:100 DrillHome:169

## `js/app/75-rozestaveni-v-zapase.js` (174 ř.)
75 · ROZESTAVENÍ V ZÁPASE (dorost) — útok 1-3-1, obrana 1-2-2 (1. lajna) a W 2-1-2 (2. lajna): kdo kde hraje a co má dělat
FORM_SLOTS:10 FORM_DEF:11 FORM_ROLES:12 hasFormations:17 newLineNos:19 linesOf:20 formOf:21 defOfLine:22 formOver:23 formPlayers:24 formTask:25 saveFormTask:26 subsOf:30 subsSwap:32 slotLabel:33 formSurname:34 formBoard:35 FORM_VIDS:52 vidPath:53 FormVideo:54 FormVideoUpload:62 LineFormations:80

## `js/app/76-playbook-dorost.js` (32 ř.)
76 · PLAYBOOK DOROST A — data útoku a obrany pro rozestavení v zápase (75). Převzato z hráčského playbooku, čísla neupravuj ručně.
PLAYBOOK_DOR:8

## `js/app/77-rozestaveni-hraci.js` (167 ř.)
77 · ROZESTAVENÍ PRO HRÁČE — trenér ho u zápasu zpřístupní, hráčům přijde oznámení a mají ho na obrazovce Dnes,
linPub:10 lineupPids:12 lineupView:19 syncLineupPub:30 _afterWrite77:37 _buildCard77:47 myFocus:55 fmtSpent:56 LineupTasks:59 LineupShare:77 LineupPreview:101 myLineups:118 myPost:119 linWhen:127 FormationTiles:128 useFormTime:135 PlayerFormations:152 PlayerLineup:158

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

## `supabase/08-rezervace-gym.sql`
gym_res:5 gym_res: read:16 gym_reserve:19 gym_cancel:37

## `supabase/09-pripominka-rpe.sql`
push_rpe_reminder:5

## `supabase/10-liga-tabulka.sql`


## `supabase/11-wellness-trener.sql`
push_wellness_reminder:5

## `supabase/12-pripominky-rekordy-kalendar.sql`
push_well_has:8 push_wellness_reminder:15 rec_uids:74 docs_rec_push:80 docs_rec_push:119 ical_tokens:122 ical_token:125 ical_esc:144 ical:149

## `supabase/13-zpetna-vazba-tydenni-shrnuti.sql`
fb_anon:7 fb_anon_send:12 fb_anon_list:27 push_week_summary:39

## `supabase/14-zive-rekordy.sql`
live_pr_read:4 live_pr_send:7

## `supabase/15-vzkaz-hracum.sql`
docs_push_note:4 docs_push_note:18

## `supabase/16-apple-zdravi.sql`
health_tokens:5 health_token:9 health_push:22

## `supabase/17-whoop.sql`
whoop_links:5 whoop_states:8 health_put:13 health_push:23 whoop_status:38

## `supabase/18-pozvanky-lide.sql`
grp_people:3

## `supabase/19-gym-min-dva.sql`
gym_reserve:6 gym_approve:24

## `supabase/20-liga-vikend.sql`


## `supabase/21-zdravi-jen-role.sql`
is_med:7 can_read_doc:27

## `supabase/22-pripominky-trenink-rpe.sql`
push_start_reminder:5 push_rpe_reminder:41

## `supabase/23-soukrome-dokumenty.sql`
can_read_doc:6 can_write_doc:23

## `supabase/24-rozestaveni-hracum.sql`
docs_push_lineup:4 docs_push_lineup:33 docs_push_lineup_del:36

## `supabase/25-videa-soukroma.sql`
videa: read:9 videa: upload:11 videa: replace:13 videa: delete:15

## `supabase/schema.sql`
app_members:11 my_role:18 is_admin:23 members: admin read:29 members: owner write:31 docs:35 can_read_doc:53 can_write_doc:60 docs: read:71 docs: insert:72 docs: update:73 docs: delete:74 jsonb_deep_merge:77 doc_patch:94 docs_touch:102 docs_touch:105 profiles:108 profiles: read:115 profiles: own insert:117 profiles: own update:119 assets: upload:135 assets: admin delete:137

## `css/animace.css` (1004 ř.)
posuvník pod vybranou záložkou (nastavuje js/animace.js):8 · posuvný „palec“ u přepínačů (Seg):24 · odezva na stisk (telefon):37 · rekordy: grafický pruh síly + nástup řádků:60 · karty a statistiky: jemný lesk při nástupu:73 · načítání: pulzující logo:78 · obsah po přepnutí záložky jemně najede:82 · 52 · Nemoc + Bod B na kartách:308 · 54 · ME/DE, doporučení, bulharská metoda:326 · 55 · cyklus maxka, kalendář hráče, karta trenéra:339 · přechody: obsah záložek, karty, okna, dlaždice (telefon i PC):348 · telefon: konec stránky nezajíždí pod tlačítko + a spodní lištu; první čip v posuvném řádku není uříznutý:473 · přechody: obrazovky už animuje .route-anim, tady jen postupné karty:596 · dotyk a hover:606 · čísla a ukazatele:620 · horní lišta: stín až při posunu (scroll-driven, kde to prohlížeč umí):624 · rozbalovací náhled, detaily:630 · lišta běžícího vlastního tréninku:861

## `css/app.css` (1472 ř.)
eyebrow / headings:57 · buttons:65 · inputs:85 · seg / tabs / chips / pills:107 · shell:144 · cards & common:185 · menus / modal / toasts:242 · charts:262 · dashboard:278 · calendar:317 · session:360 · board:536 · roster / player:603 · monitoring:643 · physio:670 · periods / lineups / room:698 · kiosk:740 · portal:811 · boot / onboarding:825

## `css/btp-trenink.css` (280 ř.)
rekordy v hlavních cvicích (45):247

## `css/mobile.css` (711 ř.)
všude: dotyk bez probliknutí, plynulé posouvání:7 · okna = vysouvací panely zespodu (telefon):93 · přechody obrazovek a vstup obsahu:107 · přihlášení / registrace: celá obrazovka na telefonu:121 · zápis tréninku na telefonu: větší řádky, palcem dosažitelné:130 · PC: nic nepřetěžovat:136 · 36 · oblíbené, sdílení, společný trénink:152 · čistší telefon: filtry v jednom posuvném řádku, kratší popisky, zarovnané akce:184 · 38 · výběr cviků: doporučení, fitko:214 · 38 · návody a odkazy:230 · 38 · zaměření tréninků:242 · chat na telefonu: bubliny, psaní dole, celá výška:257 · 39 · nápady a chyby:335 · koláč kvalit:355 · 40 · celá karta hráče:394 · zdraví hráče:405 · kalendář na telefonu: všechny dny + pruh dnů:425 · zápis tréninku: přetažení = smazat, pauza, animace:447 · taktická tabule na telefonu:620 · spodní lišta: vždy dobře čitelná a vždy po ruce:649 · Max Effort cíl a guma:676 · trénink ve dvou:688
