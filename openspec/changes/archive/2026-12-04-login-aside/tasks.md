# Tasks: a panel beside the login form

- [x] 1.1 Proposal, design, workplace-layout delta.
- [x] 2.1 `LoginAside` and `LoginCopyService::resolveCopy`.
- [x] 2.2 `js/login-copy.js`: draw the aside, mark the page.
- [x] 2.3 `css/workplace-login.css` two columns; `css/brand-stripe.css` band at the window top.
- [x] 2.4 kvk: `login.aside` in token-sets.json, the accent in its override file.
- [x] 3.1 PHPUnit (`LoginAsideTest`, `LoginCopyServiceTest`), goldens re-recorded; vitest `loginAside.spec.js`; harness.
- [x] 3.2 compdiff on the KvK demo (lane PX's job), and a live check of the form chrome inside the column. SignIn 0 flagged; the form chrome inside the column checked live (fields, checkbox, button and links in the left column as drawn) (done-thematiq cloud 4 Dec 2026 ~00:30Z, compdiff on a sandbox kvk stack: NC 34.0 + PostgreSQL 16, thematiq development eac098c (code = 0790076), launchpad 84e2474, dossiq 45ef7cf, pipelinq 32c37f1, OpenRegister main 0854c25, the kvk example set and the kvk-demo seed's thematiq/launchpad/notification lines; workspace-demo .github/compdiff/kvk.tsv rows; flagged components: Header 0, Sidebar 0, AppMenu 0, SignIn 0, CreateMenu 0, LpTeamLead 0, Dashboard 1 (Agenda gapBelowTitle +3 px: calendar data, no events seeded), LpStart 4 (3 deadline-pill structure = case data/dates, 1 team strip, see kvk-widget-strip-card). Missing on live only for apps/services the sandbox lacks: AppMenu Talk/Werkinstructies/Besluiten/Contacten tiles, CreateMenu 'Nieuw contact', SignIn KVK-account (Keycloak) button.)
