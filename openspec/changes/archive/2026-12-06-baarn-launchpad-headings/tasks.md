# Tasks: Baarn's launchpad headings

## 1. Spec
- [x] 1.1 Proposal, design, the baarn-token-set delta.

## 2. Style
- [x] 2.1 `css/token-overrides/baarn.css` section 6.
- [x] 2.2 Section 8: the eight tile colours (`--sc-*`) in the Baarn palette (board LpDepartment).

## 3. Tests
- [x] 3.1 vitest `baarnTokenSet.spec.js`: the headings and the square cards.
- [x] 3.3 vitest: the tile colours, and no other set names them.
- [x] 3.2 Measure: zuiddrecht demo with `STYLE=baarn` against the five Lp boards. (live-1, 6 Dec 2026, compdiff --ds baarn: card and page title weight and colour equal on every paired heading, LpToday 30, LpDepartment 14, LpStart 8, LpIntranet 26, LpManagement 23; the one difference is the Filter chip bar label on LpManagement, 600 against 700, a launchpad filter label, not a heading)
