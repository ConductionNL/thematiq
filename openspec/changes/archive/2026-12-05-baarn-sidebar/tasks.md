# Tasks: Baarn's app navigation

## 1. Spec
- [x] 1.1 Proposal, design, the baarn-token-set delta.

## 2. Styles
- [x] 2.1 `css/token-overrides/baarn.css` section 4: the column, button, captions, entries,
  selected entry, counts, footer and settings rows.

## 3. Tests
- [x] 3.1 vitest `baarnTokenSet.spec.js`: the column inset and rule, the square corners, the
  type, the selected label and its contrast in both schemes, the counts' contrast.
- [x] 3.2 Measure: zuiddrecht demo with `STYLE=baarn` against the DqSidebar board.
  - MEASURED (live-launchpad-1, 5 Dec): NC 34.0.6 + PG16, php -S, thematiq development 1983da6 + this PR, dossiq development, launchpad development, OR main; `launchpad:demo:load --seed zuiddrecht-boards`, baarn applied as workspace-demo's apply_style; compdiff (design-system main with DqSidebar.html rebuilt locally from screens-src: main's flattened copy is stale and compdiff refuses it) as pieter. DqSidebar 15/0 -> 6/0 with this PR: entries were 42px/15px where the board (redrawn to the shell canon, decision 5 Dec 11:10Z, design-system#1378) draws 34px/14px; captions rgb(89,89,89) where the board draws #6F6F6F (the shared shell's caption colour loaded later at equal strength). Footer labels kept at 15px as the board. Left: the selected entry's wash (board #FCEDEC, spec and live the gold wash #FAF3DB: a board/spec question for the designer), counts and two saved views that the sandbox's data does not have.

## 4. Apps menu
- [x] 4.1 `css/token-overrides/baarn.css` section 5: square panel, tiles, icons, Create chips and
  settings button; light blue title; `--thematiq-app-menu-shift-x: -34px`.
- [x] 4.2 vitest `baarnTokenSet.spec.js`: the square menu, the title and the shift.
- [x] 4.3 Measure against the AppMenu board.
  - MEASURED (live-launchpad-1, 5 Dec): NC 34.0.6 + PG16, php -S, thematiq development 1983da6 + this PR, dossiq development, launchpad development, OR main; `launchpad:demo:load --seed zuiddrecht-boards`, baarn applied as workspace-demo's apply_style; compdiff (design-system main) as pieter. AppMenu 24/0: panel, Launchpad tile, the Apps and Create titles and both hint lines 0 flags (square, light blue title). The rest is the sandbox: tiles of apps it does not have (Pipelinq, Decidiq, Learniq, Portaliq, Opencatalogi, the office tiles) missing and core apps in their place; the Dossiq tile differs only in the same wash colour (board #FCEDEC, set #FAF3DB).

## 5. Rows at the board's height (run 47306100264)
- [x] 5.1 The library's 34px row outranked `min-height: 42px`: rows take `height`/`min-height`
  42px (footer 40px) with `:root` strength, as rijkshuisstijl.css does; the wrapper and label
  carry the medium weight.
- [x] 5.2 Captions in the board's grey `--baarn-navigation-caption-color` (#6F6F6F, 5.0:1),
  the muted text in both dark scopes.
- [x] 5.3 vitest `baarnTokenSet.spec.js`: the row heights and the caption grey.
