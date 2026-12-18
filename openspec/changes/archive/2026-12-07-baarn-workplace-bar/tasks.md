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
  - Measured 7 Dec 2026 by localhost-1 on the laptop demo host (NC 34.0.0 + PG 16, OR main db863cba, thematiq development + this PR, dossiq 84faed27, launchpad dd4cf484, opencatalogi 18491040, workspace-demo zuiddrecht seed 1559dd6 then the baarn style as `./demo style municipality baarn --confirm` does it; the baarn licence confirmed by admin through Thematiq admin on the local stack only, per coordinator DECISION 2026-12-07T08:18:11Z; compdiff --ds baarn --lang en, design-system main c057b15, boards fresh). DqHeader 12/13 paired, 0 flagged (the person block measures as the settings menu button). DqSidebar 18/18 paired, 3 flagged: counts follow the seed (7/5 vs 6/3); the count ink #333 on the gold #E0AD10 where the board writes white (white on #E0AD10 is about 2:1, below WCAG AA; the set's notes give the ink 6.11), and the current row on the set's gold light #FAF3DB where the board keeps Zuiddrecht's #fcedec under ds=baarn: both board-side, for design-system. NcLogin: this PR sets the card 12px and the title at the set's heading weight 300 on 36px (before 16px, 700 at 28.8); left: the board's SSO button and its gap (no identity provider on the laptop stack).
