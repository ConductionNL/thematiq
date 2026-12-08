# Tasks: the number on the bell

- [x] 1.1 Proposal, design and spec delta.
- [x] 2.1 js/header-bell.js, loaded by HeaderUserService with the workplace header's scripts.
- [x] 2.2 kvk.css: `--thematiq-bell-count: 1` and the numbered badge.
- [x] 3.1 vitest (script and kvk rule, other sets untouched), PHPUnit HeaderUserServiceTest.
- [x] 3.2 compdiff kvk-Header on a local kvk-demo stack: badge count 3. Header: count.text 3 = board, 0 flagged (done-thematiq cloud 4 Dec 2026 ~00:30Z, compdiff on a sandbox kvk stack: NC 34.0 + PostgreSQL 16, thematiq development eac098c (code = 0790076), launchpad 84e2474, dossiq 45ef7cf, pipelinq 32c37f1, OpenRegister main 0854c25, the kvk example set and the kvk-demo seed's thematiq/launchpad/notification lines; workspace-demo .github/compdiff/kvk.tsv rows; flagged components: Header 0, Sidebar 0, AppMenu 0, SignIn 0, CreateMenu 0, LpTeamLead 0, Dashboard 1 (Agenda gapBelowTitle +3 px: calendar data, no events seeded), LpStart 4 (3 deadline-pill structure = case data/dates, 1 team strip, see kvk-widget-strip-card). Missing on live only for apps/services the sandbox lacks: AppMenu Talk/Werkinstructies/Besluiten/Contacten tiles, CreateMenu 'Nieuw contact', SignIn KVK-account (Keycloak) button.)
