# Tasks: the Rijkshuisstijl on the source's values

## 1. Spec
- [x] 1.1 Proposal, design, the rijkshuisstijl-token-set capability and the css-architecture delta.

## 2. The layer
- [x] 2.1 `css/token-overrides/rijkshuisstijl.css`: the source's lint, greys, blues and dark ramps.
- [x] 2.3 The corners square (`border-radius-none` on all three radius tokens), per the brand decision of 2 December 2026.
- [x] 2.2 `docs/reference/token-set-notes/rijkshuisstijl.md`: the source token per role; the reference page regenerated.

## 3. Tests
- [x] 3.1 `tests/vitest/rijkshuisstijlTokenSet.spec.js` on the new values.
- [x] 3.2 Live check on a Nextcloud with the set active: the 48 by 96 lint, a text field, a dialog, dark mode on the black ground (coordinator). (done-thematiq cloud 3 Dec 2026 ~22:00Z, NC 34.0.6 + PostgreSQL 16, set rijkshuisstijl active with --sync-core, 1920x1080, Playwright computed styles + screenshots: lint 48x96 #154273; text field edge #154273 light / #81afe2 dark; RED found and fixed in this PR: fields, the dialog input and buttons stayed at 4px because utrecht-bridge reads --utrecht-{button,textbox,textarea,select}-border-radius (generated 4px) before --nldesign-border-radius; the layer now sets them to none, live 0px on the login fields, a settings field, the dialog input and its primary button, light and dark. Dark ground: header and --nldesign-color-background #000000; the content keeps Nextcloud's --color-main-background #171717 (thematiq never overrides it, overrides.css) and the login page ground follows core's background_color, which --sync-core sets to the light #F5F6F7, noted in COORDINATOR-QUEUE)
