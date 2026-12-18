# Tasks: the create button stands directly right of the search

## 1. Spec
- [x] 1.1 Proposal, design, the workplace-quick-add delta.

## 2. Code
- [x] 2.1 `js/header-create.js`: the button directly after the search, in its column; back there after a re-render or a late mount.
- [x] 2.2 `css/header-workplace.css`: the field in the flow beside the button, the pair centred, the bar on one row; `css/header-hairline.css` keeps its end rhythm.

## 3. Tests
- [x] 3.1 `tests/vitest/headerCreate.spec.js`: beside the search in the end column (34), in the centre column (35), and after a late mount.
- [x] 3.2 `tests/vitest/headerWorkplace.spec.js`: one row; the pair's rules; the hairline reset. `layoutBudget.spec.js` under the cap.
- [x] 3.3 Live check on the demos (coordinator): zuiddrecht, kvk, frankendesk, zuidwaard and a set with an administrator-chosen workplace header (rijkshuisstijl): brand at the left, the create button directly right of the search, one row, on NC 34 and 35. (done-thematiq 4 Dec ~08:10Z, two sandboxes, NC 34.0.6 and NC 35.0.3 on PostgreSQL 16, thematiq development + dossiq development for the create button, each set active with --sync-core, /apps/dossiq/ at 1440px: in all five sets on both versions the button is the search's next sibling in the same column (`.header-end` on 34, `.header-center` on 35), 8-16px after the field, same vertical centre, brand block at the start. NC 35 put the pair at the bar's start with the field at 160px, because `.header-center` only grew to its content: fixed here (`.header-center` takes the room), the pair now within 8px of its NC 34 place in kvk/zuiddrecht/frankendesk and 33-35px in zuidwaard/rijkshuisstijl, where the English 'New case' label is narrower. Sandbox data, not app: no demo logos (kvk ships none in its theming) and no pinned apps. Found, outside this change: on NC 35 the field itself is unstyled by the sets (their rules target 34's `.unified-search-input__button`; 35 draws `.unified-search-input__field` with a resting label and a Ctrl K hint), queued for the builder.)
