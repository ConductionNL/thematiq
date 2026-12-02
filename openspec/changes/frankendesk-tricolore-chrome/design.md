## Decisions

- Rail as a generic `navigation_active_style` value (named by what it draws), the set opts in. Old default kept.
- Band in the set layer as `#header::after` (the slot the brand stripe uses; the set does not turn the stripe on),
  4px, pointer-events none; `--header-height: 68px` and a 4px block-start padding centre the row in the 64px under it,
  as the kvk set does for its 6px band.
- Dark emblem: thematiq ships no dark emblem slot; the v2 emblem's white faces carry it on the dark bar. Left as is.
