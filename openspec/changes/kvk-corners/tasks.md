# Tasks: KVK's corners as the boards draw them

## 1. Spec
- [x] 1.1 Proposal, design (the board measurement) and the token-sets delta.

## 2. The set
- [x] 2.1 Measure every radius on the fourteen kvk boards (ds=kvk).
- [x] 2.2 `css/token-overrides/kvk.css`: container radii, dialog, navigation, content area, board look, detail header, KPI, dashboard widgets.
- [x] 2.3 `tests/vitest/kvkCorners.spec.js`: the values, and no other set's override file touched.
- [x] 2.4 Notes on the set's reference page.

## 3. Verification
- [x] 3.1 Harness: the library's CSS with the set's sheets in Chromium, every kind measured against the board.
- [ ] 3.2 compdiff on the KvK demo (lane PX's job) once a kvk-demo pin can carry this branch.
