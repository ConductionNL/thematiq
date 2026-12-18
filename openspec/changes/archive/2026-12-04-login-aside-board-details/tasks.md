# Tasks: the sign-in board's details

- [x] 1.1 Proposal, design and spec delta.
- [x] 2.1 css/workplace-login.css: panel under the band with its own ground, watermark fallback
      centred, line heights, footer column with the device twin.
- [x] 2.2 js/login-copy.js: `rememberDefault`, the device twin, a footer link closing the line.
- [x] 2.3 LoginCopyService: `remember_default` (on/off only).
- [x] 2.4 kvk: token-overrides (panel, logo width, buttons) and token-sets.json (footer link,
      remember default).
- [x] 3.1 vitest (loginCopy.spec.js) and PHPUnit (LoginCopyServiceTest).
- [x] 3.2 compdiff kvk-SignIn on kvk-demo, zuiddrecht baseline unchanged. SignIn 0 flagged (done-thematiq cloud 4 Dec 2026 ~00:30Z, compdiff on a sandbox kvk stack: NC 34.0 + PostgreSQL 16, thematiq development eac098c (code = 0790076), launchpad 84e2474, dossiq 45ef7cf, pipelinq 32c37f1, OpenRegister main 0854c25, the kvk example set and the kvk-demo seed's thematiq/launchpad/notification lines; workspace-demo .github/compdiff/kvk.tsv rows; flagged components: Header 0, Sidebar 0, AppMenu 0, SignIn 0, CreateMenu 0, LpTeamLead 0, Dashboard 1 (Agenda gapBelowTitle +3 px: calendar data, no events seeded), LpStart 4 (3 deadline-pill structure = case data/dates, 1 team strip, see kvk-widget-strip-card). Missing on live only for apps/services the sandbox lacks: AppMenu Talk/Werkinstructies/Besluiten/Contacten tiles, CreateMenu 'Nieuw contact', SignIn KVK-account (Keycloak) button.) Zuiddrecht A/B on the same stack (set zuiddrecht, zuiddrecht.tsv chrome rows, development vs thematiq 9ad1fe8 of 30 Nov): flagged DqHeader 2/2, DqSidebar 9/9, AppMenu 5/6, NcLogin 1/1: unchanged or better.
