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
- [ ] 4.1 kvk default grid; zuiddrecht and baarn none (login unchanged).
- [ ] 4.2 kvk-demo `THEMATIQ_REF` on the merged commit; compdiff kvk/SignIn (lane PX job) and zuiddrecht baseline.
