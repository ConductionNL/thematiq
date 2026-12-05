# Tasks: Baarn's apps menu as the AppMenu board draws it

## 1. Spec
- [x] 1.1 Proposal, design, the baarn-token-set delta.

## 2. Configuration
- [x] 2.1 `token-sets.json`: an `app_menu` block on the `baarn` entry.

## 3. Tests
- [x] 3.1 vitest `baarnTokenSet.spec.js`: the board's order and Baarn's texts.
- [x] 3.2 Measure: zuiddrecht demo with `STYLE=baarn` against the AppMenu board.
  - MEASURED 5 Dec (live-launchpad-1): NC 34.0.6 + PG16, php -S, thematiq development 1983da6, launchpad, dossiq, pipelinq, decidiq, learniq, portaliq and opencatalogi development, OR main; `launchpad:demo:load --seed zuiddrecht-boards`, baarn applied as workspace-demo's apply_style; compdiff (design-system main, workspace-demo zuiddrecht-baarn.tsv row, --chrome) as pieter. AppMenu 14/0 (24/0 before the fleet apps were installed). The first group opens in the board's order: Launchpad, Dossiq, Pipelinq, Decidiq, Learniq, Portaliq, Opencatalogi tiles pair by label at the board's places, 0 flags each except Dossiq's wash colour (board #FCEDEC, set #FAF3DB: the designer question queued with baarn-sidebar); panel, titles and both hint lines 0 flags. Thematiq has no navigation entry (an admin-settings app), so no menu can show its tile: OpenRegister ('Register') follows in its place as the block lists it. Sandbox, not this block: the Create group's office tiles (no office apps), the person chip (no job title), and the three pinned apps the AppMenu board draws in the bar while styles/baarn/menu.json pins none (DqHeader agrees with no pins).
