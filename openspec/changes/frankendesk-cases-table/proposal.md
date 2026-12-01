---
kind: code
---

## Why

compdiff on the La Frankendesk demo (ConductionNL/frankendesk main run 46635832827, board
frankendesk-DqCases) flags the cases table and the page title: the head 14px 600 in #5d5d70 on a
near-white row without a line (board 13px 500 #75758a on white under a 1px #e2e2ea line), cells 16px 14px
without a rule (board 12px 14px under a 1px #f0f0f3 rule), the row title 600 (board 500) and the page
title 700 (board 600, -0.01em).

## What changes

- **`css/token-overrides/frankendesk.css`**: a list page section restating those values through the set's
  workplace tokens.
- A vitest pins the rules.

Generic: nothing changes in shared CSS. Only the `frankendesk` set loads this override.
