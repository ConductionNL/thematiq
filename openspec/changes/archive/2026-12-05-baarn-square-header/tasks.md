# Tasks: Baarn's square top bar

## 1. Spec
- [x] 1.1 Proposal, design, the baarn-token-set delta.

## 2. Styles
- [x] 2.1 `css/token-overrides/baarn.css` section 3: the square bar and the gold unread mark.

## 3. Tests
- [x] 3.1 vitest `baarnTokenSet.spec.js`: the bar's radius token, the gold mark, the square search
  field and initials.
- [x] 3.2 Measure: zuiddrecht demo with `STYLE=baarn` against the DqHeader board.
  - MEASURED 5 Dec (live-launchpad-1): NC 34.0.6 + PG16, php -S, thematiq development 1983da6 + this PR, dossiq development, launchpad development, OR main; `launchpad:demo:load --seed zuiddrecht-boards`, baarn applied as workspace-demo's apply_style; compdiff (design-system main, workspace-demo zuiddrecht-baarn.tsv row, --chrome) as pieter. Bar, band, logo, organisation, app name, search, separators, bell, apps button, contacts: 0 flags. FIXED here: the [+] plus still drew rgb(51,51,51): theme.css colours `#header *` with !important, so the svg's path kept the grey and its currentColor stroke drew it; the rule now reaches `svg *` too: plus rgb(21,98,153) as the board, DqHeader 3/0 -> 2/0. Left: the person chip pairs as missing/extra because the sandbox user has no job title ('Woo coordinator' comes from the demo's Keycloak profile): sandbox.

## 4. The [+] colours (run 47306100264)
- [x] 4.1 `baarn.css` section 3: the quick-add button on `--nldesign-color-primary-light` with the
  plus in `--nldesign-color-primary-light-text` (5.71:1; dark #66B3EA on #0F2432).
- [x] 4.2 vitest `baarnTokenSet.spec.js`: the pair and its contrast.
- [x] 4.3 Run 47320450888 still measured the plus in rgb(51, 51, 51): the colour now goes on at
  `:root body:not(#x):not(#y)` strength on the button and its svg, as rijkshuisstijl.css and kvk.css do.
