# Tasks: Baarn's app navigation

## 1. Spec
- [x] 1.1 Proposal, design, the baarn-token-set delta.

## 2. Styles
- [x] 2.1 `css/token-overrides/baarn.css` section 4: the column, button, captions, entries,
  selected entry, counts, footer and settings rows.

## 3. Tests
- [x] 3.1 vitest `baarnTokenSet.spec.js`: the column inset and rule, the square corners, the
  type, the selected label and its contrast in both schemes, the counts' contrast.
- [x] 3.2 Measure: zuiddrecht demo with `STYLE=baarn` against the DqSidebar board. (live-1, 6 Dec 2026, NC 34.0.6 + PostgreSQL 16, dossiq development 60a4f900, compdiff from design-system main --ds baarn --chrome nav: 8 flagged parts before, 2 after this PR (rows 34px/14px, caption rgb(111, 111, 111) at :root strength); left: Dashboard not marked current on /apps/dossiq/ (dossiq route state) and the Queue count (data))

## 4. Apps menu
- [x] 4.1 `css/token-overrides/baarn.css` section 5: square panel, tiles, icons, Create chips and
  settings button; light blue title; `--thematiq-app-menu-shift-x: -34px`.
- [x] 4.2 vitest `baarnTokenSet.spec.js`: the square menu, the title and the shift.
- [x] 4.3 Measure against the AppMenu board. (live-1, 6 Dec 2026, NC 34.0.6 + PostgreSQL 16, dossiq development 60a4f900, compdiff from design-system main --ds baarn --chrome appmenu from /apps/dossiq/: panel, tiles and Create chips square, one flagged part, the selected tile's wash: the board's #FCEDEC literal this change's design keeps as #FAF3DB; the tiles of apps not installed on the sandbox pair as missing)

## 5. Rows at the board's height (run 47306100264)
- [x] 5.1 The library's 34px row outranked `min-height: 42px`: rows take `height`/`min-height`
  42px (footer 40px) with `:root` strength, as rijkshuisstijl.css does; the wrapper and label
  carry the medium weight.
- [x] 5.2 Captions in the board's grey `--baarn-navigation-caption-color` (#6F6F6F, 5.0:1),
  the muted text in both dark scopes.
- [x] 5.3 vitest `baarnTokenSet.spec.js`: the row heights and the caption grey.

## 6. Shell canon rows (live-1, 6 Dec 2026)
- [x] 6.1 Rows 34px in 14px medium, footer rows 40px in 15px, as decided 5 Dec 11:10Z and the redrawn DqSidebar board; the caption grey at `:root` strength so the shell layout's muted text no longer outranks it.
- [x] 6.2 vitest `baarnTokenSet.spec.js`: 68 green.
