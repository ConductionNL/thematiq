# Design: La Frankendesk cases table

- **Tokens only.** #e2e2ea is `--frankendesk-workplace-line`, #f0f0f3 `--frankendesk-workplace-hover`,
  #75758a `--frankendesk-workplace-subtle`, #303040 `--frankendesk-workplace-text`, white
  `--frankendesk-workplace-card`; each has its dark value already.
- **Strength.** Two ids and `!important`, as the set's other content rules, since the La Suite element
  sheet styles the same cells.
- **Out of scope.** The checkbox column width (live 60px, board 44px) and the selection bar that compdiff
  pairs with the board's table card (a pairing note for lane PX).
