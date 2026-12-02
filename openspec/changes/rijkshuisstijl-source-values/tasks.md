# Tasks: the Rijkshuisstijl on the source's values

## 1. Spec
- [x] 1.1 Proposal, design, the rijkshuisstijl-token-set capability and the css-architecture delta.

## 2. The layer
- [x] 2.1 `css/token-overrides/rijkshuisstijl.css`: the source's lint, greys, blues and dark ramps.
- [x] 2.3 The corners square (`border-radius-none` on all three radius tokens), per the brand decision of 2 December 2026.
- [x] 2.2 `docs/reference/token-set-notes/rijkshuisstijl.md`: the source token per role; the reference page regenerated.

## 3. Tests
- [x] 3.1 `tests/vitest/rijkshuisstijlTokenSet.spec.js` on the new values.
- [ ] 3.2 Live check on a Nextcloud with the set active: the 48 by 96 lint, a text field, a dialog, dark mode on the black ground (coordinator).
