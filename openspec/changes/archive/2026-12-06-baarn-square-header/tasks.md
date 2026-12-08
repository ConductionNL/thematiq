# Tasks: Baarn's square top bar

## 1. Spec
- [x] 1.1 Proposal, design, the baarn-token-set delta.

## 2. Styles
- [x] 2.1 `css/token-overrides/baarn.css` section 3: the square bar and the gold unread mark.

## 3. Tests
- [x] 3.1 vitest `baarnTokenSet.spec.js`: the bar's radius token, the gold mark, the square search
  field and initials.
- [x] 3.2 Measure: zuiddrecht demo with `STYLE=baarn` against the DqHeader board. (live-1, 6 Dec 2026, NC 34.0.6 + PostgreSQL 16, dossiq development 60a4f900, compdiff from design-system main --ds baarn --chrome header: 0 flagged parts after this PR draws the plus's path in the deep blue; the logo, organisation and app name pair as missing because the set ships no logo, an administrator uploads it)

## 4. The [+] colours (run 47306100264)
- [x] 4.1 `baarn.css` section 3: the quick-add button on `--nldesign-color-primary-light` with the
  plus in `--nldesign-color-primary-light-text` (5.71:1; dark #66B3EA on #0F2432).
- [x] 4.2 vitest `baarnTokenSet.spec.js`: the pair and its contrast.
- [x] 4.3 Run 47320450888 still measured the plus in rgb(51, 51, 51): the colour now goes on at
  `:root body:not(#x):not(#y)` strength on the button and its svg, as rijkshuisstijl.css and kvk.css do.
