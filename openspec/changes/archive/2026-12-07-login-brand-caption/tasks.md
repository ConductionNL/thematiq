# Tasks: login brand caption

## 1. Spec
- [x] 1.1 Proposal, design, the workplace-layout delta.

## 2. Build
- [x] 2.1 `LoginCopyService::KEYS`: `brand_name`, `brand_tagline`.
- [x] 2.2 `js/login-copy.js`: `placeBrand()`, text only, once, `data-thematiq-login-brand`.
- [x] 2.3 `css/workplace-login.css`: the caption row, centred and in the aside column.
- [x] 2.4 `token-sets.json`: rijkshuisstijl `layout` light and the Rijk's login words.
- [x] 2.5 `css/token-overrides/rijkshuisstijl.css`: the SignIn board on the light workplace.

## 3. Tests
- [x] 3.1 vitest `loginCopy.spec.js` (caption drawn once as text, one line, none) and
  `rijkshuisstijlTokenSet.spec.js` (the board rules, no colour of their own).
- [x] 3.2 PHPUnit `LoginCopyServiceTest`: the set's words, the override's brand.
- [x] 3.3 Measure `rijkshuisstijl-SignIn` and `-SignInDark` on the ministry demo (coordinator).
  - Measured 7 Dec 2026 by localhost-1 (laptop demo host: NC 34.0.0 + PG 16, OR main db863cba, thematiq development d9c33fd1 + this PR, workspace-demo ministry seed, rijkshuisstijl licence confirmed by admin in Thematiq admin on the local stack only, per coordinator DECISION 08:18:11Z). compdiff rijkshuisstijl-SignIn (design-system main c057b15): before 1 flag (heading 25px high: the 60px lint-to-heading rule tied with the workplace layout's 36px and lost; a second 85px rule never applied), after 0 flags, 5 of 6 paired; the one missing is the Rijksaccount button, which needs user_oidc and the demo's Keycloak (not on the laptop stack). Caption in lintblauw now (it took the shared `#header *` header text). SignInDark (compdiff has no dark scheme; Playwright screenshots at 1440 with prefers-color-scheme dark against the board): the panel was transparent over a light page (the dark file's `--nldesign-color-background-dark` is #ebebeb00) and the feature card filled lintblauw; now panel #090b0e with its hairline, page and cards in the dark wit #000000 with a #272f38 hairline, figures and the feature title in dark lintblauw #6492c9, caption #6492c9, as the board.
