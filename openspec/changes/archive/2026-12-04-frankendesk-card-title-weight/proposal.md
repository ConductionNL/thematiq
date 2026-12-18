---
kind: code
---

## Why

compdiff on the La Frankendesk demo (ConductionNL/frankendesk, Image run 46632862946, board
frankendesk-LpToday) flags the weight of every widget title: the boards draw them semibold (600) with
-0.01em tracking, the live page renders them bold (700), the shared widget wrapper's weight. The set
already declares `--frankendesk-card-heading-weight: 600`, but nothing reads it.

## What changes

- **`css/token-overrides/frankendesk.css`** sets the widget title weight from
  `--frankendesk-card-heading-weight` and the board's -0.01em tracking.
- A vitest pins the rule.

Generic: nothing changes in shared CSS or in nextcloud-vue. Only the `frankendesk` set loads this
override file, so KvK, Zuiddrecht and every other set keep their widget titles.
