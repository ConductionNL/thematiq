# Tasks: Baarn's Today page

## 1. Spec
- [x] 1.1 Proposal, design, the baarn-token-set delta.

## 2. Style
- [x] 2.1 `css/token-overrides/baarn.css` section 7.
- [x] 2.2 Square the welcome banner (was 12px) and the icon-only brand tiles (were 8px), run 47326751156.
- [x] 2.3 The arms beside the Today and Start page title: `css/tokens/baarn.css` names the uploaded header logo in `--nldesign-emblem-url` (`var(--image-logoheader, none)`); launchpad's Today/Start header widget already asks for the emblem (`emblem: true`).
- [x] 2.4 The banner's placement and wrapper square (bottom corners still round); "More" at the set's button weight 400 (was 600); the announcement card's title light blue at 300 (launchpad#3508 `frame: "announcement"`).

## 3. Tests
- [x] 3.1 vitest `baarnTokenSet.spec.js`: the flat banner and the attention heading.
- [x] 3.2 Measure: zuiddrecht demo with `STYLE=baarn` against LpToday.
  - MEASURED 5 Dec (live-launchpad-1): NC 34.0.6 + PG16, php -S, thematiq development 1983da6 + this PR, launchpad development c54077bb, OR main; `launchpad:demo:load --seed zuiddrecht-boards`, baarn applied as workspace-demo's apply_style (set confirmed on the sandbox, logo, logoheader, name, rename Zuiddrecht=Baarn, menu pinned []); compdiff (design-system main, workspace-demo zuiddrecht-baarn.tsv row) as pieter at 1920. Banner and brand tiles radius 0 as the board; title row titleX 96/96 (arms drawn), titleY 118.9/116.7; announcement title 300 in rgb(26,122,191) as the board. FIXED here: "More" was 600 (NcButton's label span reads --font-weight-element, bold when unset); the trigger now sets it to 400: LpToday 19/3 -> 19/2, LpStart 10/1 -> 10/0, no More flag left.
