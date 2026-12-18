# Tasks: Baarn token set

## 1. Spec
- [x] 1.1 Proposal, design and the `baarn-token-set` spec delta.

## 2. Token set
- [x] 2.1 `css/tokens/baarn.css`, one flat `:root` block on the nldesign vocabulary, radius 0.
- [x] 2.2 `token-sets.json` entry with `theming`, `layout`, `login`, `font` and a restricted `licence`.
- [x] 2.3 Generated dark variant and `css/token-overrides/baarn.css`.
- [x] 2.4 Carlito self-hosted with its licence.
- [x] 2.5 Generated token reference, contrast report and shell catalogue.

## 3. Tests
- [x] 3.1 `tests/vitest/baarnTokenSet.spec.js`: AA pairs light and dark, square corners, the font.
- [x] 3.2 `ShippedSetLicencesTest` lists `baarn` as restricted; `LayoutOptionsServiceTest` names it as a set with layout.
- [x] 3.3 Goldens re-recorded with the set in the seeded corpus.
