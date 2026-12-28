# Tasks

## 1. Set defaults
- [x] 1.1 `AppMenuSetDefaults` reads the active set's `menu` block and checks each value with `AppMenuValueRules`
- [x] 1.2 `AppMenuSettings::base()` = shipped values + set block; `effective()` and `saveOverrides()` build on it
- [x] 1.3 Admin payload and Reset to default use `base()`
- [x] 1.4 `officeeu` and `conduction-new` carry their menu blocks
- [x] 1.5 Unit tests: set applies, administrator wins, wrong entry falls back, no block changes nothing, person still wins, shipped pins

## 2. Follow-up
- [ ] 2.1 workspace-demo: drop the `menu.pinned` / `menu.hidden` / `menu.topBarTitles` occ lines of the officeeu and conduction seeds after a thematiq release carries this (smoke checks stay) (follow-up in another repo, left open when the change was archived)
