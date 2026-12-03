# Tasks: the Rijkshuisstijl on the source's values

## 1. Spec
- [x] 1.1 Proposal, design, the rijkshuisstijl-token-set capability and the css-architecture delta.

## 2. The layer
- [x] 2.1 `css/token-overrides/rijkshuisstijl.css`: the source's lint, greys, blues and dark ramps.
- [x] 2.3 The corners square (`border-radius-none` on all three radius tokens), per the brand decision of 2 December 2026.
- [x] 2.2 `docs/reference/token-set-notes/rijkshuisstijl.md`: the source token per role; the reference page regenerated.

## 3. Tests
- [x] 3.1 `tests/vitest/rijkshuisstijlTokenSet.spec.js` on the new values.
- [x] 3.2 Live check on a Nextcloud with the set active: the 48 by 96 lint, a text field, a dialog, dark mode on the black ground (coordinator). Done 3 Dec 2026 by live-thematiq-1 on a sandbox Nextcloud 34 (sqlite, php -S, set confirmed and active, core theming not synced), Playwright at 1440x900 in light and prefers-color-scheme dark: the login lint 48 x 96 px in lintblauw 500 with the map in wit; text fields edged lintblauw 500 (rgb 21,66,115; dark 129,175,226); the dialog (Files, New folder) square with a square field and primary button; the header black (rgb 0,0,0) in the dark. RED FOUND AND FIXED in this PR: the login fields, the login button and the dialog's field and button drew 4px corners, because the generated file rounds the Utrecht components and the utrecht bridge reads those first; the layer now squares them, all measured 0px after the fix.
