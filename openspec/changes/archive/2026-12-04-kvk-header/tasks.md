# Tasks: KVK's top bar (first part)

## 1. Spec
- [x] 1.1 Proposal, design and the token-sets delta.

## 2. Build
- [x] 2.1 `css/header-bar-logo-wordmark.css`: the logo without its own divider.
- [x] 2.2 `css/token-overrides/kvk.css`: pinned apps as text tabs, the open app marked as the board.
- [x] 2.3 `tests/vitest/kvkHeader.spec.js`.

## 3. Verification
- [x] 3.1 compdiff on the KvK demo (lane PX's job) once a kvk-demo pin can carry this branch. (done-thematiq cloud 4 Dec 2026 ~00:30Z, compdiff on a sandbox kvk stack: NC 34.0 + PostgreSQL 16, thematiq development eac098c (code = 0790076), launchpad 84e2474, dossiq 45ef7cf, pipelinq 32c37f1, OpenRegister main 0854c25, the kvk example set and the kvk-demo seed's thematiq/launchpad/notification lines; workspace-demo .github/compdiff/kvk.tsv rows; flagged components: Header 0, Sidebar 0, AppMenu 0, SignIn 0, CreateMenu 0, LpTeamLead 0, Dashboard 1 (Agenda gapBelowTitle +3 px: calendar data, no events seeded), LpStart 4 (3 deadline-pill structure = case data/dates, 1 team strip, see kvk-widget-strip-card). Missing on live only for apps/services the sandbox lacks: AppMenu Talk/Werkinstructies/Besluiten/Contacten tiles, CreateMenu 'Nieuw contact', SignIn KVK-account (Keycloak) button.)
