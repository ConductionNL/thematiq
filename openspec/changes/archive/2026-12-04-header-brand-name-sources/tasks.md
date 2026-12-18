# Tasks: where the brand's name comes from

- [x] 1.1 Proposal, design and spec delta.
- [x] 2.1 js/header-brand.js: page name, menu title behind `--thematiq-brand-name: menu`, navigation name.
- [x] 2.2 kvk.css: `--thematiq-brand-name: menu`.
- [x] 3.1 vitest headerBrand (each source, the order, a route change, other sets untouched).
- [x] 3.2 launchpad: a dashboard may name the brand (`data-page-name`), kvk seed "Dashboard". Launchpad development publishes data-page-name (src/utils/pageName.js); live /apps/launchpad/demo-kcc sets data-page-name "Dashboard" and the top bar reads "Kamer van Koophandel | Dashboard", /apps/launchpad/start "Intranet".
- [x] 3.3 compdiff kvk-LpStart / kvk-Dashboard on the coordinator's stack: no app-name flag on either (done-thematiq cloud 4 Dec 2026 ~00:30Z, compdiff on a sandbox kvk stack: NC 34.0 + PostgreSQL 16, thematiq development eac098c (code = 0790076), launchpad 84e2474, dossiq 45ef7cf, pipelinq 32c37f1, OpenRegister main 0854c25, the kvk example set and the kvk-demo seed's thematiq/launchpad/notification lines; workspace-demo .github/compdiff/kvk.tsv rows; flagged components: Header 0, Sidebar 0, AppMenu 0, SignIn 0, CreateMenu 0, LpTeamLead 0, Dashboard 1 (Agenda gapBelowTitle +3 px: calendar data, no events seeded), LpStart 4 (3 deadline-pill structure = case data/dates, 1 team strip, see kvk-widget-strip-card). Missing on live only for apps/services the sandbox lacks: AppMenu Talk/Werkinstructies/Besluiten/Contacten tiles, CreateMenu 'Nieuw contact', SignIn KVK-account (Keycloak) button.)
