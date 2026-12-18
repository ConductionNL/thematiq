# Tasks: Baarn's apps menu as the AppMenu board draws it

## 1. Spec
- [x] 1.1 Proposal, design, the baarn-token-set delta.

## 2. Configuration
- [x] 2.1 `token-sets.json`: an `app_menu` block on the `baarn` entry.

## 3. Tests
- [x] 3.1 vitest `baarnTokenSet.spec.js`: the board's order and Baarn's texts.
- [x] 3.2 Measure: zuiddrecht demo with `STYLE=baarn` against the AppMenu board.
  - Measured 7 Dec 2026 by localhost-1 on the laptop demo host (NC 34.0.0 + PG 16, OR main db863cba, thematiq development + this PR, dossiq 84faed27, launchpad dd4cf484, opencatalogi 18491040, workspace-demo zuiddrecht seed 1559dd6 then the baarn style as `./demo style municipality baarn --confirm` does it; the baarn licence confirmed by admin through Thematiq admin on the local stack only, per coordinator DECISION 2026-12-07T08:18:11Z; compdiff --ds baarn --lang en, design-system main c057b15, boards fresh). AppMenu 22/34 paired, 4 flagged: every paired tile 0 flags except Dossiq's current ground (#FAF3DB vs the board's Zuiddrecht #fcedec, board-side as on DqSidebar); the bar's icon buttons 44 vs 40 tall without the board's tint. Missing: Decidiq, Learniq, Portaliq and Thematiq tiles (not apps of the municipality setup), the create row's office tiles (no Euro-Office on the laptop stack), Create and Contacts in the bar (the style hides them).
