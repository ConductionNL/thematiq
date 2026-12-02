# Tasks: the Rijkshuisstijl set hangs no lint

## 1. Spec
- [x] 1.1 Proposal, design, the rijkshuisstijl-token-set and css-architecture deltas.

## 2. The layer
- [x] 2.1 `css/token-overrides/rijkshuisstijl.css`: the three lint tokens removed from the light block and from both dark scopes; the header comment says why.
- [x] 2.2 `docs/reference/token-set-notes/rijkshuisstijl.md` and the generated page `docs/reference/token-sets/rijkshuisstijl.md`: the logo row says no lint.

## 3. Tests
- [x] 3.1 `tests/vitest/rijkshuisstijlTokenSet.spec.js`: the three tokens absent in both blocks.
- [ ] 3.2 Live check on a Nextcloud with the set active: the logo at the left on white, no ribbon, light and dark (coordinator).
