# Tasks: Baarn wears the workplace bar of its boards

## 1. Spec
- [x] 1.1 Proposal, design, the baarn-token-set delta.

## 2. Code
- [x] 2.1 `token-sets.json`: the baarn layout block names the workplace header, the wordmark bar logo and the 264px navigation.
- [x] 2.2 `css/tokens/baarn.css`: the 34px bar logo with no extra gap, the uploaded header logo as the login watermark.
- [x] 2.3 `css/header-bar-logo-wordmark.css`: the logo's trailing gap is a token, 4px by default.

## 3. Tests
- [x] 3.1 vitest `baarnTokenSet.spec.js`, `layoutOptions.spec.js`, `workplaceLayout.spec.js`.
- [x] 3.2 PHPUnit `LayoutOptionsServiceTest::testBaarnWearsTheLightLayoutAndTheSoftEntry`.
- [x] 3.3 Measure: zuiddrecht demo with `STYLE=baarn` against the DqHeader, DqSidebar and NcLogin boards (coordinator).
  - MEASURED 5 Dec (live-launchpad-1): NC 34.0.6 + PG16, php -S, thematiq development 1983da6 + this PR, launchpad/dossiq/fleet apps development, OR main; `launchpad:demo:load --seed zuiddrecht-boards`, baarn applied as workspace-demo's apply_style (logo, logoheader, name); compdiff (design-system main, workspace-demo zuiddrecht-baarn.tsv rows). DqHeader 2/0 with thematiq#2988 (bar, band, wordmark logo, organisation, app name, search, buttons 0 flags; person chip = sandbox user without job title). DqSidebar 6/0 with thematiq#2990 (264px column, panel 0 flags). NcLogin: the uploaded header logo is the watermark, as this change says. FIXED here, as board NcLogin draws it: the watermark in grey (new token --nldesign-login-watermark-filter, baarn grayscale(1); live drew the coloured arms as a pale blue block), the login card at 12px (--nldesign-component-login-box-border-radius; was the set's 16px), the login title light at 300 on a 1.5 line (was 700 on normal): card flags 7 -> 3. Left: the card's content insets and the ghost 'Sign in' follow from the municipal sign-in button the sandbox has no OIDC for; the logo above the card is the arms (logoheader) where the board draws the arms with the 'gemeente Baarn' wordmark (logo): LogoLayerService prefers --image-logoheader on every page (REQ-TPLAT-001), queued as a question.
