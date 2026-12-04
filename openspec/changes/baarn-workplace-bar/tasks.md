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
