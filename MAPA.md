# MAPA projektu (generováno: node tools/mapa.mjs — needitovat ručně)

Formát: `soubor` — popis z hlavičky; pod tím `název:řádek` globálních funkcí, komponent a konstant.

## `index.html` (101 ř.)

_(bez globálních jmen)_

## `js/backend.js` (424 ř.)
BACKEND — náhrada za window.claude nad Supabase
_(bez globálních jmen)_

## `js/mobile.js` (285 ř.)
MOBILNÍ CHOVÁNÍ — haptika, stažení panelu dolů, skrývání navigace
_(bez globálních jmen)_

## `js/animace.js` (111 ř.)
ANIMACE — vlna po klepnutí, odhalení při rolování, počítání čísel,
_(bez globálních jmen)_

## `sw.js` (60 ř.)

CACHE:4 SHELL:5 cacheable:12

## `js/app/01-core-konstanty-ciselniky-utility.js` (228 ř.)
01 · CORE — konstanty, číselníky, utility
LOGO_SRC:7 Logo:8 uid:9 clone:10 num:11 round:12 fmtNum:13 clamp:14 byKey:15 CZ_COLL:16 czSort:17 initials:18 cls:19 plural:20 safeUrl:21 pad:24 toISO:25 fromISO:26 today:27 addDays:28 diffDays:29 weekStart:30 isoWeek:31 DAYS:32 DAYS_LONG:33 MONTHS:34 MONTHS_GEN:35 wdIdx:36 fmtDate:37 fmtShort:44 relDay:45 fmtTs:51 DEFAULT_CATEGORIES:54 SESSION_TYPES:63 SESSION_STATUS:73 ITEM_MODES:75 ROLES:79 roles:89 roleDef:96 staffRoles:98 hasStaffRole:99 rolesLabel:100 rolesPatch:101 POSITIONS:103 AVAIL:105 ATTENDANCE:111 WELLNESS_Q:120 BODY_AREAS:127 RPE_SCALE:130 RTP_STAGES:136 INJURY_TYPES:144 MOVE_RANGE:147 MOVE_SENS:148 MOVE_LABEL:149 JOINTS:156 moveKeys:167 ALL_MOVE_KEYS:168 GOAL_STATUS_VALUES:170 POINT_B:172 DEFAULT_TESTS:187 STRENGTH_LIFTS:197 REL_BANDS:198 relBand:199 EQUIPMENT:202 DRAW_TOOLS:213 acwrTone:224 readinessTone:225 e1rm:226 roundPlate:227

## `js/app/02-store-sdilena-databaze-claude.js` (674 ř.)
02 · STORE — sdílená databáze (claude db), lokální režim, zápisy
COLS:5 LOCAL_KEY:6 S:8 DB:23 listeners:24 notifyQueued:25 notify:26 memoGen:33 memoCheck:34 memo:39 resultsOf:41 resultsIdx:42 pxIdx:43 memoPid:45 useStore:51 pref:58 isObj:64 deepMerge:65 stableStr:73 jsonClean:74 pending:77 OUTBOX_KEY:78 NET_CODES:79 isNetErr:80 mergeOps:81 outboxTimer:86 outboxPaths:87 saveOutbox:88 restoreOutbox:97 retryTimer:113 scheduleRetry:114 flushQueue:118 enqueue:121 runQueue:128 execOp:154 handleWriteError:177 CACHE_COLS:189 CACHE_KEY:190 cacheTimer:191 saveCache:192 writeCache:196 loadCache:198 put:203 patch:213 del:224 putMine:232 delMine:238 bulkPut:244 pubTimers:255 afterWrite:256 syncPub:270 pubName:280 syncRoster:284 pubView:293 boot:327 staleTimer:363 subscribeAll:364 startPortal:397 startLocal:406 localTimer:416 saveLocal:417 cfg:423 categories:424 catById:425 UNMEASURED_TESTS:427 testDefs:428 myStaff:429 myRole:430 myRoles:436 canManage:442 canMed:443 MED_CATS:446 medOnly:447 myCats:448 painRecent:455 medExtra:459 scopeCats:460 inScope:461 playersList:463 playersInScope:467 playerName:468 sessionPlayers:469 sessionsList:473 staffName:475 profTimer:482 resolveProfiles:483 loadEntries:497 loadSummary:507 dailyLoads:516 wellnessFor:522 wellBaseline:531 readinessFlag:539 zTxt:548 wellScore:549 latestWellness:550 wellnessHistory:554 attIdxS:560 attIdx:561 attendanceStats:567 best1RM:575 activeInjuries:596 availability:599 itemBoard:603 seedDemo:606 demoBoard:655 hasStrength:665 defaultCat:666 YOUNG_CATS:668 isYoung:669 YOUNG_TYPES:670 typesFor:671 olderInScope:672

## `js/app/03-ui-sdilene-komponenty.js` (269 ř.)
03 · UI — sdílené komponenty
ICONS:5 Icon:52 Btn:56 TF:63 Field:76 Sel:79 TimeSel:86 Seg:93 Pill:96 TypeTag:99 Avatar:103 Empty:106 Card:109 PageHead:115 Tabs:118 Modal:126 ErrorGuard:142 ConfirmBtn:156 toasts:165 toast:166 Toasts:172 Spark:179 Bars:197 Meter:206 Stat:210 PlayerPicker:215 AvailDot:235 TodayBar:242 CatSwitch:247 CatSelect:255 offerDownload:261

## `js/app/04-takticka-tabule-florbalove-hriste.js` (392 ř.)
04 · TAKTICKÁ TABULE — florbalové hřiště 40 × 20 m (1000 × 500)
M:5 emptyBoard:6 smoothPath:11 simplify:24 r1:31 VERT_MQ:35 useVertBoard:36 upright:43 Rink:45 Equip:64 Token:84 Drawing:97 Trails:117 BoardSVG:130 BoardView:150 BoardEditor:211

## `js/app/05-kalendar-a-treninky-florbal.js` (593 ř.)
05 · KALENDÁŘ A TRÉNINKY (florbal, gym, pohybovka, zápas…)
POHYB_TEMPLATE:5 GYM_SKELETON:13 skelEx:20 GYM_TEMPLATE:21 newSession:23 duplicateSession:34 sessionTitle:45 icsText:47 icsDownload:57 sessionMinutes:62 SessionChip:65 CalendarView:73 SessionView:137 ItemsEditor:210 GymProgram:289 BlocksEditor:292 parseQuick:322 MOD_MODES:330 exMod:331 NM_BUSY:334 needsMethod:335 altEx:336 effectiveEx:342 modSummary:356 ModsEditor:357 sessionRiskFor:373 MVT:382 mvtFor:383 lvPoints:384 lvProfile:397 VbtCard:407 LibPick:442 GymExRow:449 GymResults:516 AttendancePanel:532 RpePanel:553 FeedbackPanel:578

## `js/app/06-hraci-soupiska-profil-kondicni.js` (252 ř.)
06 · HRÁČI — soupiska, profil, kondiční karta, testy
addPlayer:5 pxStatus:11 RosterView:12 PlayerView:50 PlayerOverview:97 useCard:133 ConditionCard:138 MovementScreen:151 MoveCell:173 testEntries:195 saveTestEntry:196 removeTestEntry:201 latestTest:202 bestTest:203 TestForm:208 PlayerDev:235

## `js/app/07-monitoring-pripravenost-zatez-dochazka.js` (337 ř.)
07 · MONITORING (připravenost, zátěž, docházka, testy) + FYZIO
DayStrip:6 ReadinessBoard:18 LoadTable:47 LoadForm:82 AttendanceTable:98 TeamTests:108 BulkTestForm:135 stageAvail:153 saveCase:154 PhysioCases:175 CaseCard:201 RTP_CRITERIA:211 INJ_CONTEXT:218 INJ_CONTACT:219 INJ_ONSET:220 INJ_REC:221 critList:222 critMet:223 stageProgress:229 caseDaysLost:233 CritRow:235 CaseForm:248 PlayerPhysio:326

## `js/app/08-knihovna-zasobnik-cviceni-gym.js` (101 ř.)
08 · KNIHOVNA — zásobník cvičení, gym cviky, materiály
LibraryView:5 GymLibrary:15 MAT_FOLDERS:63 Materials:64

## `js/app/09-rozvoj-obdobi-hraci-den.js` (217 ř.)
09 · ROZVOJ (období), HRACÍ DEN (sestavy), ŠATNA, KARTY TRENÉRŮ
EVAL_SCALE:5 PeriodsView:8 PeriodEditor:24 LINE_SLOTS:56 LineupsView:57 LineupEditor:68 COACH_SPEC:114 COACH_FIELDS:115 coachCard:119 filledVal:120 coachCardFill:121 saveMyCard:122 CoachInfoForm:130 CoachCardView:152 CoachCardNudge:164 CoachCardsView:172 PrivateCoachNotes:187 CoachList:210

## `js/app/10-zapis-hrace-hracska-aplikace.js` (36 ř.)
10 · ZÁPIS HRÁČE (hráčská aplikace) — wellness, gym, RPE
KioskWellness:5

## `js/app/11-hracsky-pohled-jen-cteni.js` (55 ř.)
11 · HRÁČSKÝ POHLED (jen čtení přes odkaz) — kalendář a plány
PortalApp:5

## `js/app/12-nastaveni-tym-a-role.js` (216 ř.)
12 · NASTAVENÍ — tým a role, klub, oznámení, import/export
SETTAB_ALIAS:5 SettingsView:6 PeopleAdmin:18 InviteHelp:28 Announcements:42 StaffAdmin:54 MyProfile:69 ClubSettings:80 DataTools:113 rb:152 buildImport:157

## `js/app/13-prehled-aplikacni-ram-navigace.js` (150 ř.)
13 · PŘEHLED + APLIKAČNÍ RÁM (navigace, router, onboarding)
go:5 NAV_GROUPS:8 NAV:14 MOBILE_NAV:15 MOBILE_LABEL:16 useRoute:18 routeView:23 navActive:51 SyncBadge:53 Onboarding:63 App:92

## `js/app/14-silove-kondicni-priprava-hub.js` (349 ř.)
14 · SILOVĚ-KONDIČNÍ PŘÍPRAVA — hub, programy, tréninky, maxima, karty
SC_TYPES:5 KEY_LIFTS:6 KONDICE_GROUPS:9 KONDICE_SUB:10 KondiceView:11 scSessions:42 compliance:43 recentPRs:49 ScSessions:67 moveLabel:82 ProgramsView:91 MD_SEQ:115 MD_WEEKS:116 DE_WAVE:118 mdSeq:119 mdRot:120 mdEx:121 deSets:122 meEx:123 MD_LEG:125 mdCfg:126 mdSessions:130 mdMain:173 mdExTxt:174 ExSlot:176 RotPick:182 MD_KIND:192 MD_PARTS:193 MD_LIGHT:194 MD_SEC:196 MD_SECK:197 mdSecKinds:200 mdKindLabels:201 secEx:202 wdOrd:203 mdSlots:204 ACC_OPT:205 CK_LABEL:206 MdBlockCard:207 ProgramEditor:268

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

## `js/app/19-zasobnik-cviceni-po-kartach.js` (157 ř.)
19 · ZÁSOBNÍK CVIČENÍ PO KARTÁCH
DRILL_SECTIONS:8 POHYB_SECTIONS:20 sectionsFor:25 drillDomain:26 drillSection:27 drillTopic:37 DrillCard:39 DrillLibrary:51 DrillSectionFields:126 DrillPicker:139

## `js/app/20-rust-a-biologicke-dospivani.js` (90 ř.)
20 · RŮST A BIOLOGICKÉ DOSPÍVÁNÍ (PHV)
sexOf:6 ageAt:7 growthEntries:8 maturityOffset:9 growthVelocity:19 MAT_STATUS:28 maturity:29 PHV_ADVICE:41 PlayerGrowth:50

## `js/app/21-upozorneni-udalosti-zvonek-odbery.js` (174 ř.)
21 · UPOZORNĚNÍ — události, zvonek, odběry, e-mailové předvolby
TOPICS:5 muteDepth:15 quiet:16 recentEv:17 logEvent:18 EV_COLS:32 autoEvent:45 notifyPrefs:69 saveNotifyPrefs:75 canSeeEvent:81 myEvents:87 unreadCount:91 markSeen:92 seenEventIds:94 onEventsSnapshot:95 pruneEvents:107 NotifyBell:113 NotifyPanel:119 NotifySettings:135

## `js/app/22-pdf-zpravy-hrac-rodice.js` (171 ř.)
22 · PDF ZPRÁVY — hráč (rodiče / lékař / trenér), případ, fyzio
loadedScripts:5 loadScript:6 htmlToPdf:10 PDF_STATE:41 openPdf:42 exportPlayerPdf:43 exportCasePdf:44 exportPhysioPdf:45 exportSeasonPdf:46 exportTrainingsPdf:47 PdfHost:48 PdfPreview:54 PdfHead:75 PSec:78 PlayerReport:79 CaseReport:127 PhysioReport:141

## `js/app/23-hracske-ucty-px-uid.js` (264 ř.)
23 · HRÁČSKÉ ÚČTY (px/<uid>) — hráč zapisuje do svého dokumentu,
normTxt:6 myPx:7 portalWrite:11 hydratePortal:30 startPx:69 pxTimer:85 schedulePx:86 buildCard:87 syncPx:106 PlayerCardView:144 POS_OPTS:164 cleanProfile:165 pxRequest:168 PlayerProfileForm:169 PxLink:187 PlayerAccounts:228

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

## `js/app/29-cast-tela-upper-lower.js` (100 ř.)
29 · ČÁST TĚLA (upper / lower / trup) + METODY DÁVKOVÁNÍ
BODY_LBL:5 RE_LOWER:6 RE_UPPER:7 RE_CORE:8 gymexByName:10 exBody:11 BodyChips:31 BodyTag:34 sx:40 ACCOM:41 METHODS:42 guessMethod:53 methodOf:62 MethodPicker:63 methodLabel:79 METHOD_SHORT:82 MethodTag:83 MethodChip:99

## `js/app/30-hrac-vlastni-profil-a.js` (344 ř.)
30 · HRÁČ — vlastní profil a statistiky, vlastní tréninky,
pxInWrite:7 selfProfile:14 lastOf:15 pxMessages:18 playerUnread:23 coachPlayerUnread:24 allPlayerUnread:25 ChatThread:27 PlayerChat:40 CoachPlayerChat:50 PlayerChats:59 syncTplPub:74 playerTemplates:83 PlayerTemplates:84 tplToExs:97 SelfWorkout:102 PlayerTraining:173 PlayerProfile:193 PlayerApp:238 pxOf:297 overloadList:298 syncPxSelf:303

## `js/app/31-evidence-cviku-vysvetlivky-gymy.js` (483 ř.)
31 · EVIDENCE CVIKU, VYSVĚTLIVKY, GYMY A VYBAVENÍ, VARIANTY, VIDEA
GLOSSARY:7 INFO:43 openInfo:44 Info:45 InfoHost:49 TRACK:57 METHOD_TRACK:67 trackOf:68 isEffort:81 e1rmLog:83 TrackChips:90 planTxt:96 msIn:102 msVal:103 SetLog:104 initLog:123 logSummary:132 libEx:141 videoFor:142 VideoBtn:149 syncLib:155 EQUIP:167 EQ_RULES:195 guessEquip:230 equipFor:231 EquipChips:240 gymSupply:248 blockCheck:249 assignStations:258 BlockGymCheck:266 GymSelect:279 GS:286 GymPlan:287 dims:307 GymMap:308 GymEditor:309 GymsView:347 VARIANT_MODS:364 UNIT_TXT:371 variantLabel:372 rootOf:375 ensureVariant:376 VariantPicker:386 libSorted:478

## `js/app/32-progrese-hrace-odpocet-pauzy.js` (224 ř.)
32 · PROGRESE HRÁČE, ODPOČET PAUZY, UPOZORNĚNÍ NA PŘETÍŽENÍ, VIDEO
compactSet:7 isDoneSet:8 perfHistory:9 perfCard:26 sessBest:40 bestTxt:48 improveStreak:49 setsTxt:54 repRange:67 normRange:69 repRangeTxt:70 repRangeOf:71 rirTarget:72 actualRir:73 kgStep:74 roundKg:75 progressTarget:76 cmpSet:101 ProgressHint:111 setFeedback:122 applyFeedback:137 REST:150 REST_DEF:151 restFor:152 startRest:153 stopRest:154 BEEP_CTX:156 beepCtx:157 restBeep:159 RestTimer:160 summaryItems:177 WorkoutSummary:186 SessionSummary:198 ProgressList:204 ytId:215 VideoModal:216

## `js/app/33-tydenni-vyzva-zlepseni-vuci.js` (202 ř.)
33 · TÝDENNÍ VÝZVA (zlepšení vůči sobě) + NÁVRH LEHČÍHO TÝDNE
computeBoard:9 syncBoard:33 BoardRows:39 TeamChallenge:44 perfSessions:58 deloadCheck:75 applyDeload:84 deloadActive:98 DeloadRow:99 syncDeloadEvents:104 CODE_ABC:117 genCode:118 normCode:119 normName:120 accessPendingCount:121 ApproveModal:123 RolesEditor:171 startApp:193

## `js/app/34-registrace-schvalovani.js` (181 ř.)
34 · REGISTRACE — žádosti o přístup, schválení / zamítnutí v aplikaci
ACCESS_ROLES:6 AccessRequests:8 PasswordCard:61 ApproveRow:83 PendingBanner:113 cardOptions:127 CardSelect:131 LinkCardBtn:140 unlinkPx:161 pxEntriesFor:166 AccountLinkCard:167

## `js/app/35-vlastni-trenink-rekordy.js` (481 ř.)
35 · VLASTNÍ TRÉNINK, ZÁPIS SÉRIÍ, REKORDY A ŽEBŘÍČEK, MŮJ TRÉNINK (trenér)
gymAdj:7 ownLib:8 ownSend:9 LOGF:10 FOCUS_FIELDS:12 focusFieldsOf:13 fieldsOf:18 trackForFbc:25 fieldsPatch:26 fieldsTxt:27 FieldPicker:28 pubEx:35 pubBlocks:36 cleanOwnBlocks:37 ownEx:45 OwnWorkout:46 TrainingLog:91 LF_HEAD:104 fmtDur:105 prevSetsFor:106 prevTxt:116 BODY_CZ:117 FOCUS_MAIN:118 liftEvents:119 exBests:134 prOf:139 prTimeline:146 shortPerson:151 WB_CACHE:152 weekBoard:153 MEDAL:180 WeekBoard:181 ProgressPanel:193 clubPrs:211 ClubPrs:216 KioskGym:224 selfPidOf:367 ensureSelf:368 ensureSelfFor:370 CoachPick:372 CoachPlans:378 MyTrainingView:399 KioskRpe:414 adjKg:442 inSessionAdj:443 OFF_ICE:449 buzz:450 EX_FOCUS:451 maxRefOf:452 LF_ORDER:455 focusOf:456 MePrGoal:470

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

## `js/app/41-hrac-vlastni-trenink.js` (52 ř.)
41 · HRÁČ: VLASTNÍ TRÉNINK STEJNĚ JAKO TRENÉR
pselfCreate:7 PlayerOwnFlow:12 RunBar:49

## `js/app/42-obsah-treninku-graf.js` (109 ř.)
42 · OBSAH TRÉNINKŮ — co se trénuje (v % času) za trénink / týden / měsíc / sezonu
CONTENT_BUCKETS:8 ITEM_TO_BUCKET:22 GYM_TO_BUCKET:23 TYPE_TO_BUCKET:24 sessionContent:27 itemBoardSafe:48 contentRange:50 pctOf:59 ContentBar:60 ContentDonut:64 ContentLegend:77 ContentCard:84 ContentPie:102

## `js/app/43-katalog-cviku.js` (119 ř.)
43 · VELKÝ KATALOG CVIKŮ — Max Effort, Dynamic Effort, doplňky / hypertrofie
KAT_FIELDS:10 KAT_SETS:15 KAT_NOTES:20 katEx:25 KATALOG:27 katAdd:28

## `js/app/44-trenink-ve-dvou.js` (146 ř.)
44 · TRÉNINK VE DVOU (a víc) — pozvánka přímo v aplikaci, společné cviky,
PAIR_TTL:11 pairOk:12 hhmm:13 pairSetTxt:14 pairPlanEx:15 pairRegister:19 pairStart:26 pairAddEx:31 pairInvite:36 pairEvent:40 PairInvites:46 PairInviteSheet:79 PairPanel:107 PairMateSets:138

## `js/app/45-rekordy-hlavni-cviky.js` (126 ř.)
45 · REKORDY — Lower body a Upper body
REC_SKIP:9 REC_LIFTS:10 recLiftOf:15 recBests:18 recTables:40 recRank:51 REC_TIMER:59 scheduleRecSync:60 syncRec:61 recFromPub:70 LiftRecords:76 RecordsTab:116 DashRecords:121

## `js/app/46-databaze-cviku.js` (933 ř.)
46 · DATABÁZE CVIKŮ — 876 cviků z free-exercise-db (github.com/yuhonas/free-exercise-db, licence Unlicense = volné dílo)
DB_MUS:8 DB_EX:10

## `js/app/47-oznameni-do-telefonu.js` (172 ř.)
47 · OZNÁMENÍ DO TELEFONU (Web Push)
PUSH_TYPES:7 pushSb:13 pushOk:14 pushIOS:15 pushStandalone:16 pushKeyBytes:17 pushB64:18 pushReg:20 pushSub:24 pushRpc:25 pushPublicKey:26 pushSave:34 pushDefaults:38 pushEnable:40 pushDisable:53 pushRefresh:60 pushGo:76 usePushGo:105 usePushState:115 PushCard:129

## `js/app/48-prehled-zapasy-liga.js` (171 ř.)
48 · PŘEHLED (nový) — logo, další zápas / MATCH WEEK, týden Po–Ne,
LIGA_DEMO:9 ligyDoc:18 ligaCat:20 ligaData:24 LeagueTable:33 statsData:49 LigaStatCard:62 weekReport:71 WeekReport:81 shortName:89 PlayerStats:90 MatchBanner:110 Dashboard:126

## `js/app/49-kalendar-gym-rezervace.js` (182 ř.)
49 · KALENDÁŘ — přidání (florbal, týmový gym, zápas), povinný gym každou středu,
OPEN_GYM:10 ogDay:14 OG_TXT:15 slotEnd:16 isOpenGymDay:17 teamGymBase:20 newTeamGym:23 seasonEnd:24 planWednesdays:25 NewSessionMenu:37 GR:62 grKey:63 grCloud:64 grMeName:65 grLocal:66 grLoad:67 useGymRes:76 grList:77 grState:79 grApprove:80 grMine:85 grPast:86 grReserve:87 grCancel:100 SlotRow:111 OpenGymSlots:126 OpenGymModal:131 openGym:141 OpenGymHost:142 OpenGymDay:144 OpenGymCard:156 syncMatchFeed:168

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

## `js/app/58-zapas-hodnoceni-rozcvicka.js` (55 ř.)

MATCH_TAGS:2 FEEL:3 sendPx:4 MatchPanel:6 WarmupPanel:26 MatchEvalCard:44

## `js/app/59-pdf-sezona-treninky.js` (30 ř.)

PDF_PERIODS:2 periodFrom:3 avgOf:4 SeasonReport:6 TrainingsReport:22

## `js/app/60-hrac-cile-zebricky-odznaky.js` (115 ř.)

goalsOf:4 GOAL_ST:5 GoalsCard:6 GoalsPending:23 PainBtn:33 rmGain:42 lbRows:47 monthBadges:54 _syncRec:76 LB_TABS:85 Leaderboards:86 BadgesCard:99 REST_LOCK:108 _startRest:109

## `js/app/61-zivy-kalendar-cas-pripominky.js` (44 ř.)

liveCalUrl:2 LiveCalBtn:9 WellTime:22 ACCENTS:30 _applyTheme:31 _ThemeSwitch:38 ThemeSwitch:39

## `js/app/62-novinky-log-zmen.js` (84 ř.)

CHANGELOG:3 newsList:60 newsUnseen:61 NewsPage:62 NewsNudge:75

## `js/app/63-stagnace-wellness-vaha-zraneni.js` (104 ř.)

stagnation:4 StagnationCard:14 WellTrendCard:25 bwHist:38 bwDrop:39 WeightCard:46 WeightAlerts:55 TeamHeat:64 caseSpans:74 InjurySeason:80 LOAD_LADDER:95 LoadLadder:96

## `js/app/64-uspesnost-treneru-pruvodce.js` (55 ř.)

coachPlayers:2 CoachSuccess:7 _CoachCardsView:21 CoachCardsView:22 ONB:25 Onboarding:32 _PlayerApp:41 PlayerApp:42 AnonFeedback:45

## `js/app/65-kotouce-graf-cviku.js` (207 ř.)
[partie, cx, cy, rx, ry] – vlevo zepředu, vpravo zezadu
PLATES:4 PLATE_CLR:5 platesFor:7 PlateCalc:12 ExMaxSpark:34 LIVE:48 liveJoin:49 livePR:57 prNow:62 WeekRecap:70 altWords:87 altFor:88 MUSCLES:100 musclesOf:114 MM_SHAPES:116 MuscleMap:122 sharePR:144 HealthCard:163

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

## `supabase/schema.sql`
app_members:11 my_role:18 is_admin:23 members: admin read:29 members: owner write:31 docs:35 can_read_doc:53 can_write_doc:60 docs: read:71 docs: insert:72 docs: update:73 docs: delete:74 jsonb_deep_merge:77 doc_patch:94 docs_touch:102 docs_touch:105 profiles:108 profiles: read:115 profiles: own insert:117 profiles: own update:119 assets: upload:135 assets: admin delete:137

## `css/animace.css` (878 ř.)
posuvník pod vybranou záložkou (nastavuje js/animace.js):8 · posuvný „palec“ u přepínačů (Seg):24 · odezva na stisk (telefon):37 · rekordy: grafický pruh síly + nástup řádků:60 · karty a statistiky: jemný lesk při nástupu:73 · načítání: pulzující logo:78 · obsah po přepnutí záložky jemně najede:82 · 52 · Nemoc + Bod B na kartách:307 · 54 · ME/DE, doporučení, bulharská metoda:325 · 55 · cyklus maxka, kalendář hráče, karta trenéra:338 · přechody: obsah záložek, karty, okna, dlaždice (telefon i PC):347 · telefon: konec stránky nezajíždí pod tlačítko + a spodní lištu; první čip v posuvném řádku není uříznutý:472 · přechody: obrazovky už animuje .route-anim, tady jen postupné karty:595 · dotyk a hover:605 · čísla a ukazatele:619 · horní lišta: stín až při posunu (scroll-driven, kde to prohlížeč umí):623 · rozbalovací náhled, detaily:629 · lišta běžícího vlastního tréninku:860

## `css/app.css` (1252 ř.)
eyebrow / headings:57 · buttons:65 · inputs:85 · seg / tabs / chips / pills:107 · shell:144 · cards & common:185 · menus / modal / toasts:242 · charts:262 · dashboard:278 · calendar:317 · session:360 · board:433 · roster / player:500 · monitoring:540 · physio:567 · periods / lineups / room:595 · kiosk:637 · portal:708 · boot / onboarding:722

## `css/btp-trenink.css` (269 ř.)
rekordy v hlavních cvicích (45):247

## `css/mobile.css` (711 ř.)
všude: dotyk bez probliknutí, plynulé posouvání:7 · okna = vysouvací panely zespodu (telefon):93 · přechody obrazovek a vstup obsahu:107 · přihlášení / registrace: celá obrazovka na telefonu:121 · zápis tréninku na telefonu: větší řádky, palcem dosažitelné:130 · PC: nic nepřetěžovat:136 · 36 · oblíbené, sdílení, společný trénink:152 · čistší telefon: filtry v jednom posuvném řádku, kratší popisky, zarovnané akce:184 · 38 · výběr cviků: doporučení, fitko:214 · 38 · návody a odkazy:230 · 38 · zaměření tréninků:242 · chat na telefonu: bubliny, psaní dole, celá výška:257 · 39 · nápady a chyby:335 · koláč kvalit:355 · 40 · celá karta hráče:394 · zdraví hráče:405 · kalendář na telefonu: všechny dny + pruh dnů:425 · zápis tréninku: přetažení = smazat, pauza, animace:447 · taktická tabule na telefonu:620 · spodní lišta: vždy dobře čitelná a vždy po ruce:649 · Max Effort cíl a guma:676 · trénink ve dvou:688
