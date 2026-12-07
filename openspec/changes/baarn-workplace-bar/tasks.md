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
- [ ] 3.3 Measure: zuiddrecht demo with `STYLE=baarn` against the DqHeader, DqSidebar and NcLogin boards (coordinator).
  - blocked: the restricted baarn token set must be licence-confirmed by an administrator in Thematiq admin settings before a sandbox can apply it; a lane does not confirm a licence (BLOCKED-EXTERNAL.md, live-8 7 Dec 2026).
  Sandbox measure (live-1, 6 Dec 2026, compdiff --ds baarn): DqHeader 0 and DqSidebar 2 flagged parts after thematiq#3068; NcLogin card title weight 700 against the board's 300, line 28.8 against 36, radius 16 against 12, and the board's logo above the card and SSO button are absent on the sandbox (no logo uploaded, no identity provider). Open until the title weight and radius are fixed.
