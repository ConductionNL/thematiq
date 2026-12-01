# Tasks: the login page as a widget grid

## 9a Layout
- [x] 1.1 Proposal, design, login-widget-grid spec.
- [ ] 1.2 `LoginGrid` (resolve `grid`, derive from `aside`), `LoginCopyService` passes it as initial state and loads the bundle only with a grid.
- [ ] 1.3 `src/loginGrid.js` + webpack config: mount `CnWidgetGrid` `host="public"` in the panel; `login-figures` and `login-feature` widgets; login-copy.js no longer draws the aside when a grid is there.
- [ ] 1.4 kvk: `login.grid` in token-sets.json reproducing kvk/SignIn; unit + vitest; harness against the board.

## 9b Widgets
- [ ] 2.1 `login-text` (markdown to DOM, expiry), `login-notice` (window), `login-links`, `login-image`, `login-contact`.
- [ ] 2.2 Server validation per type (schemes, lengths, language maps); tests for script, `javascript:` and HTML in every field.

## 9c Admin editor
- [ ] 3.1 `LoginGridController` (`#[AuthorizedAdminSetting]`), GET/PUT/DELETE per set, validation errors.
- [ ] 3.2 Admin card: `CnWidgetGrid` editable, add/configure/remove widgets, save and reset.

## 9d Defaults per set
- [ ] 4.1 kvk default grid; zuiddrecht and baarn none (login unchanged).
- [ ] 4.2 kvk-demo `THEMATIQ_REF` on the merged commit; compdiff kvk/SignIn (lane PX job) and zuiddrecht baseline.
