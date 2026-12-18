# Tasks: KVK's sidebar as the board draws it

## 1. Spec
- [x] 1.1 Proposal, design (the board measurement) and the token-sets delta.

## 2. The set
- [x] 2.1 Measure kvk/Sidebar (ds=kvk).
- [x] 2.2 `css/token-overrides/kvk.css`: create button, rows, selected entry, count badges, section labels.
- [x] 2.3 `tests/vitest/kvkSidebar.spec.js`.

## 3. Verification
- [x] 3.1 vitest, stylelint.
- [x] 3.2 compdiff on the KvK demo (lane PX's job) once a kvk-demo pin can carry this branch. (done-thematiq cloud 4 Dec 2026 ~00:30Z, compdiff on a sandbox kvk stack: NC 34.0 + PostgreSQL 16, thematiq development eac098c (code = 0790076), launchpad 84e2474, dossiq 45ef7cf, pipelinq 32c37f1, OpenRegister main 0854c25, the kvk example set and the kvk-demo seed's thematiq/launchpad/notification lines; workspace-demo .github/compdiff/kvk.tsv rows; flagged components: Header 0, Sidebar 0, AppMenu 0, SignIn 0, CreateMenu 0, LpTeamLead 0, Dashboard 1 (Agenda gapBelowTitle +3 px: calendar data, no events seeded), LpStart 4 (3 deadline-pill structure = case data/dates, 1 team strip, see kvk-widget-strip-card). Missing on live only for apps/services the sandbox lacks: AppMenu Talk/Werkinstructies/Besluiten/Contacten tiles, CreateMenu 'Nieuw contact', SignIn KVK-account (Keycloak) button.)

## 4. Board alignment (report kvk 20261202-1215)
- [x] 4.1 The column rule once (on the navigation box): entries 235px wide, not 234.
- [x] 4.2 Entry labels 42px into the row (gap 14px; the settings button 11px), as the board's label at x 57.
- [x] 4.3 App menu panel at x 150 (`--thematiq-app-menu-shift-x: -42px`).
