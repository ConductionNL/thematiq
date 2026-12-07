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
- [ ] 3.3 Measure `rijkshuisstijl-SignIn` and `-SignInDark` on the ministry demo (coordinator).
  - blocked: the restricted rijkshuisstijl token set must be licence-confirmed by an administrator in Thematiq admin settings before a sandbox can apply it; a lane does not confirm a licence (BLOCKED-EXTERNAL.md, live-8 7 Dec 2026).
