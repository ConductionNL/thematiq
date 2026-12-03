# Tasks: the calm Rijkshuisstijl

## 1. Spec
- [x] 1.1 Proposal, design, the rijkshuisstijl-token-set capability and the css-architecture delta.

## 2. The layer
- [x] 2.1 `css/token-overrides/rijkshuisstijl.css`: the greys, the error colour, the corners, the lint, the dark block.
- [x] 2.2 `docs/reference/token-set-notes/rijkshuisstijl.md`: the mapping and its evidence.

## 3. Tests
- [x] 3.1 `tests/vitest/rijkshuisstijlTokenSet.spec.js`.
- [x] 3.2 Live check on a Nextcloud with the set active: the header ribbon, a settings page, a dialog, dark mode (coordinator). (done-thematiq cloud 3 Dec 2026 ~22:00Z, NC 34.0.6 + PostgreSQL 16, set rijkshuisstijl active with --sync-core, 1920x1080, Playwright computed styles + screenshots: the header ribbon is gone as rijkshuisstijl-no-lint/-login-lint later decided (lint 0px, logo at x 2); personal settings field edge #154273, Files New folder dialog primary #154273; dark: header #000000, primary #6492c9, text #d2def9, error #f34c3b, border #272f38 on body; corners 0px after the Utrecht radius fix in this PR)
