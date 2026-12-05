# Tasks: Baarn's launchpad headings

## 1. Spec
- [x] 1.1 Proposal, design, the baarn-token-set delta.

## 2. Style
- [x] 2.1 `css/token-overrides/baarn.css` section 6.
- [x] 2.2 Section 8: the eight tile colours (`--sc-*`) in the Baarn palette (board LpDepartment).

## 3. Tests
- [x] 3.1 vitest `baarnTokenSet.spec.js`: the headings and the square cards.
- [x] 3.3 vitest: the tile colours, and no other set names them.
- [x] 3.2 Measure: zuiddrecht demo with `STYLE=baarn` against the five Lp boards.
  - MEASURED 5 Dec (live-launchpad-1): NC 34.0.6 + PG16, php -S, thematiq development 1983da6, launchpad development c54077bb, OR main; `launchpad:demo:load --seed zuiddrecht-boards`, baarn applied as workspace-demo's apply_style; compdiff (design-system main, workspace-demo zuiddrecht-baarn.tsv rows). LpStart 10/1, LpToday 19/3, LpDepartment 4/7, LpManagement1440 10/7, LpIntranet1440 13/7. Every card title is 300 in rgb(26,122,191) on a 24px line, as this change sets (LpStart's board draws its three cards at 18px on 27; that is the Start layout, not the heading). Every launchpad card has radius 0 except the active-filters card on LpManagement, whose 12px was hard-coded in launchpad: fixed in launchpad#3547 (reads --cn-widget-radius; live 12 -> 0, LpManagement1440 10/7 -> 10/6). The 'More' weight on LpStart/LpToday is fixed in thematiq#2983.
