# Tasks: the create button stands directly right of the search

## 1. Spec
- [x] 1.1 Proposal, design, the workplace-quick-add delta.

## 2. Code
- [x] 2.1 `js/header-create.js`: the button directly after the search, in its column; back there after a re-render or a late mount.
- [x] 2.2 `css/header-workplace.css`: the field in the flow beside the button, the pair centred, the bar on one row; `css/header-hairline.css` keeps its end rhythm.

## 3. Tests
- [x] 3.1 `tests/vitest/headerCreate.spec.js`: beside the search in the end column (34), in the centre column (35), and after a late mount.
- [x] 3.2 `tests/vitest/headerWorkplace.spec.js`: one row; the pair's rules; the hairline reset. `layoutBudget.spec.js` under the cap.
- [ ] 3.3 Live check on the demos (coordinator): zuiddrecht, kvk, frankendesk, zuidwaard and a set with an administrator-chosen workplace header (rijkshuisstijl): brand at the left, the create button directly right of the search, one row, on NC 34 and 35.
