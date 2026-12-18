# Tasks: page watermark

- [x] 1.1 Proposal, design, workplace-layout delta.
- [x] 2.1 `LayoutOptionValues::PAGE_WATERMARK_KEY` (values `1`/`0`, default `0`), `resolved()['pageWatermark']`.
- [x] 2.2 `LayoutStylesheets`: `page-watermark` while on, in either layout.
- [x] 2.3 `css/page-watermark.css`: the mark behind the content, dark and print rules.
- [x] 2.4 kvk: `layout.page_watermark` and the tokens in its override file.
- [x] 3.1 PHPUnit (layout option tests), goldens re-recorded; stylelint, eslint, vitest.
- [x] 3.2 compdiff on the KvK demo (kvk boards unchanged or better; zuiddrecht unchanged: it does not load the sheet). KVK watermark bottom right on LpStart and Dashboard, no flag (done-thematiq cloud 4 Dec 2026 ~00:30Z, compdiff on a sandbox kvk stack: NC 34.0 + PostgreSQL 16, thematiq development eac098c (code = 0790076), launchpad 84e2474, dossiq 45ef7cf, pipelinq 32c37f1, OpenRegister main 0854c25, the kvk example set and the kvk-demo seed's thematiq/launchpad/notification lines; workspace-demo .github/compdiff/kvk.tsv rows; flagged components: Header 0, Sidebar 0, AppMenu 0, SignIn 0, CreateMenu 0, LpTeamLead 0, Dashboard 1 (Agenda gapBelowTitle +3 px: calendar data, no events seeded), LpStart 4 (3 deadline-pill structure = case data/dates, 1 team strip, see kvk-widget-strip-card). Missing on live only for apps/services the sandbox lacks: AppMenu Talk/Werkinstructies/Besluiten/Contacten tiles, CreateMenu 'Nieuw contact', SignIn KVK-account (Keycloak) button.) Zuiddrecht A/B on the same stack (set zuiddrecht, zuiddrecht.tsv chrome rows, development vs thematiq 9ad1fe8 of 30 Nov): flagged DqHeader 2/2, DqSidebar 9/9, AppMenu 5/6, NcLogin 1/1: unchanged or better. (zuiddrecht does not load the sheet)
