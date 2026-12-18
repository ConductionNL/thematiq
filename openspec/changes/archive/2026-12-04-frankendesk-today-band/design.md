# Design: La Frankendesk greeting band

- **The kvk band mechanism, this set's tokens.** The grid item's content box is the band; it bleeds to
  the window sides and 28px up under the bar; `#app-content-vue` clips the overhang.
- **Figures through variables.** CnHeaderWidget exposes `--cn-header-figure-*`; only the tile's line
  and ground need a rule.
- **Out of scope.** The board's four figures (appointments, documents waiting, unread chat) have no
  count source; the seed shows the two that do (cases in my name, deadlines this week).
