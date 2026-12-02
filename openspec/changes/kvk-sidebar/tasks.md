# Tasks: KVK's sidebar as the board draws it

## 1. Spec
- [x] 1.1 Proposal, design (the board measurement) and the token-sets delta.

## 2. The set
- [x] 2.1 Measure kvk/Sidebar (ds=kvk).
- [x] 2.2 `css/token-overrides/kvk.css`: create button, rows, selected entry, count badges, section labels.
- [x] 2.3 `tests/vitest/kvkSidebar.spec.js`.

## 3. Verification
- [x] 3.1 vitest, stylelint.
- [ ] 3.2 compdiff on the KvK demo (lane PX's job) once a kvk-demo pin can carry this branch.

## 4. Board alignment (report kvk 20261202-1215)
- [x] 4.1 The column rule once (on the navigation box): entries 235px wide, not 234.
- [x] 4.2 Entry labels 42px into the row (gap 14px; the settings button 11px), as the board's label at x 57.
- [x] 4.3 App menu panel at x 150 (`--thematiq-app-menu-shift-x: -42px`).
