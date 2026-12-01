---
kind: code
---

## Why

compdiff on the La Frankendesk demo (ConductionNL/frankendesk, Image run 46632862946, board
frankendesk-LpToday) flags the geometry of every widget card: the title sits 16px under the card's top
line and 25px in (board 19 and 21), it is 16px (board 17px), there is no rule between the title and the
first row (the board's rows each carry a 1px top rule, the first one too) and the body is 25px in
(board 21).

## What changes

- **`css/token-overrides/frankendesk.css`**: the widget header padding 18px 20px 8px, the title at
  `--frankendesk-card-title-size` (17px), a list body inset 20px by margin under a 1px rule in the
  set's hover grey.
- A vitest pins the rules.

Generic: nothing changes in shared CSS or in nextcloud-vue. Only the `frankendesk` set loads this
override file, so KvK, Zuiddrecht and every other set keep their widget cards.
