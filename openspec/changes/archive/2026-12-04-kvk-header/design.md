# Design: KVK's top bar (first part)

## The divider
The workplace brand block (thematiq's `js/header-brand.js` and the library's CnBrandBar) already ends in a 1px
divider 28px high. The wordmark option added a second one as a background layer of the logo's `::before`. Dropping
that layer leaves: logo, 14px (4px padding plus the block's 10px gap), the label, the block's divider, as the board.

## Pins as text tabs
`js/app-menu.js` gives every pin `data-thematiq-name`; a name span only exists with top bar titles on. The set's
override hides the icon tile and, without titles, writes the name with `::after { content: attr(data-thematiq-name) }`,
so the tabs show whatever the person pinned without a new setting. The open app (`aria-current="page"`) takes
`--kvk-basis-color-accent-1-bg-subtle` (#e6f2f5), `--kvk-basis-color-accent-1-color-default` (#00526e), weight 500
and `inset 0 -3px 0 --kvk-basis-color-action-1-bg-default` (#aa418c), as the board's tab style.

Selectors start with `:root` and carry `[data-thematiq-pin]` so they outrank the shared pin rules (including the
titled and narrow-window variants) whatever the load order.

The pin fold (`bar.fold()`) measures `offsetWidth`, so wider text tabs still fold correctly on a narrow bar.
