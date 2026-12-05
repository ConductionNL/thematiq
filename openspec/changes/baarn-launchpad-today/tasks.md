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
- [ ] 3.2 Measure: zuiddrecht demo with `STYLE=baarn` against LpToday.
