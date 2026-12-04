# Tasks: KVK's corners as the boards draw them

## 1. Spec
- [x] 1.1 Proposal, design (the board measurement) and the token-sets delta.

## 2. The set
- [x] 2.1 Measure every radius on the fourteen kvk boards (ds=kvk).
- [x] 2.2 `css/token-overrides/kvk.css`: container radii, dialog, navigation, content area, board look, detail header, KPI, dashboard widgets.
- [x] 2.3 `tests/vitest/kvkCorners.spec.js`: the values, and no other set's override file touched.
- [x] 2.4 Notes on the set's reference page.

## 3. Verification
- [x] 3.1 Harness: the library's CSS with the set's sheets in Chromium, every kind measured against the board.
- [x] 3.2 compdiff on the KvK demo (lane PX's job) once a kvk-demo pin can carry this branch. no radius flag on any kvk board (done-thematiq cloud 4 Dec 2026 ~00:30Z, compdiff on a sandbox kvk stack: NC 34.0 + PostgreSQL 16, thematiq development eac098c (code = 0790076), launchpad 84e2474, dossiq 45ef7cf, pipelinq 32c37f1, OpenRegister main 0854c25, the kvk example set and the kvk-demo seed's thematiq/launchpad/notification lines; workspace-demo .github/compdiff/kvk.tsv rows; flagged components: Header 0, Sidebar 0, AppMenu 0, SignIn 0, CreateMenu 0, LpTeamLead 0, Dashboard 1 (Agenda gapBelowTitle +3 px: calendar data, no events seeded), LpStart 4 (3 deadline-pill structure = case data/dates, 1 team strip, see kvk-widget-strip-card). Missing on live only for apps/services the sandbox lacks: AppMenu Talk/Werkinstructies/Besluiten/Contacten tiles, CreateMenu 'Nieuw contact', SignIn KVK-account (Keycloak) button.)
