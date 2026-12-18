# Design

Built as the frankendesk layer's navigation section (same selectors, `:root` prefix to outrank the
light workplace layout's `!important` rows). The emblem is drawn as a `::before` of the brand
block from the set's logo variable instead of shipping `img/logos/rijkshuisstijl-emblem.svg`,
because an emblem file also sets `--nldesign-emblem-url`, which nextcloud-vue draws at the top of
an app's navigation; the Sidebar board has no mark there. The board's avatar is round (a person,
not a control); the header test exempts the `__avatar` rule from the square-corner check.
