# Tasks: the login page as a widget grid

## 9a Layout
- [x] 1.1 Proposal, design, login-widget-grid spec.
- [x] 1.2 `LoginGrid` (resolve `grid`, derive from `aside`), `LoginCopyService` passes it as initial state and loads the bundle only with a grid.
- [x] 1.3 `src/loginGrid.js` + webpack config: mount `CnWidgetGrid` `host="public"` in the panel; `login-figures` and `login-feature` widgets; login-copy.js no longer draws the aside when a grid is there.
- [x] 1.4 kvk: its `login.aside` resolves to the grid of kvk/SignIn (figures across the panel, feature under them, same markup and pixels); PHPUnit `LoginGridTest`, `LoginCopyServiceTest`, vitest `loginGrid.spec.js`. An explicit kvk `login.grid` comes with 9d.

## 9b Widgets
- [x] 2.1 `login-text` (markdown to DOM, expiry), `login-notice` (window), `login-links`, `login-image`, `login-contact`.
- [x] 2.2 Server validation per type (schemes, lengths, language maps); tests for script, `javascript:` and HTML in every field.

- [x] 2.3 Below 1024px the panel follows the form when it holds a 9b widget; figures and the feature block stay desktop only.

## 9c Admin editor
- [x] 3.1 `LoginGridController` (`#[AuthorizedAdminSetting]`), GET/PUT/DELETE `/settings/login-grid/{id}`, `LoginGridValidator` names refused fields; override `login_grid_<set>` replaces the set's grid, an empty one removes the panel.
- [x] 3.2 Admin card (layout panel): `CnWidgetGrid` editable, add/configure/remove widgets, texts in nl and en, save and reset; strings in en and nl, other locales backfilled.

## 9d Defaults per set
- [x] 4.1 kvk default grid (`login.grid` in token-sets.json: figures row 0, feature row 1, both full width, form at the start); its `aside` stays as the fallback when the grid bundle is not built. No other set ships a grid or an aside (login unchanged). PHPUnit `LoginGridTest`: the shipped kvk grid equals the aside's grid in nl and en; every other set resolves no grid.
- [x] 4.2 kvk-demo `THEMATIQ_REF` on the merged commit; compdiff kvk/SignIn (lane PX job) and zuiddrecht baseline. SignIn 0 flagged at thematiq development (done-thematiq cloud 4 Dec 2026 ~00:30Z, compdiff on a sandbox kvk stack: NC 34.0 + PostgreSQL 16, thematiq development eac098c (code = 0790076), launchpad 84e2474, dossiq 45ef7cf, pipelinq 32c37f1, OpenRegister main 0854c25, the kvk example set and the kvk-demo seed's thematiq/launchpad/notification lines; workspace-demo .github/compdiff/kvk.tsv rows; flagged components: Header 0, Sidebar 0, AppMenu 0, SignIn 0, CreateMenu 0, LpTeamLead 0, Dashboard 1 (Agenda gapBelowTitle +3 px: calendar data, no events seeded), LpStart 4 (3 deadline-pill structure = case data/dates, 1 team strip, see kvk-widget-strip-card). Missing on live only for apps/services the sandbox lacks: AppMenu Talk/Werkinstructies/Besluiten/Contacten tiles, CreateMenu 'Nieuw contact', SignIn KVK-account (Keycloak) button.) Zuiddrecht A/B on the same stack (set zuiddrecht, zuiddrecht.tsv chrome rows, development vs thematiq 9ad1fe8 of 30 Nov): flagged DqHeader 2/2, DqSidebar 9/9, AppMenu 5/6, NcLogin 1/1: unchanged or better.
