# Tasks: the calm Rijkshuisstijl

## 1. Spec
- [x] 1.1 Proposal, design, the rijkshuisstijl-token-set capability and the css-architecture delta.

## 2. The layer
- [x] 2.1 `css/token-overrides/rijkshuisstijl.css`: the greys, the error colour, the corners, the lint, the dark block.
- [x] 2.2 `docs/reference/token-set-notes/rijkshuisstijl.md`: the mapping and its evidence.

## 3. Tests
- [x] 3.1 `tests/vitest/rijkshuisstijlTokenSet.spec.js`.
- [x] 3.2 Live check on a Nextcloud with the set active: the header ribbon, a settings page, a dialog, dark mode (coordinator). Done 3 Dec 2026 by live-thematiq-1 on a sandbox Nextcloud 34 (sqlite, php -S, set confirmed and active, core theming not synced), Playwright at 1440x900 in light and prefers-color-scheme dark: no ribbon in the header (lint tokens 0px, transparent), the settings page fields edged lintblauw 500 and square, secondary text cool-grey 700, the dialog square, the dark header black. The square controls needed the Utrecht component radii (fixed in the same PR).
