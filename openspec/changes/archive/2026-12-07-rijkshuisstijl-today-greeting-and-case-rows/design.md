# Design

Same pattern as sections 9 and 10: the set's override layer restyles an app's own classes, scoped
to `#launchpad-app`, with `!important` against the components' scoped styles. Tokens only: the
hairline is `--rijkshuisstijl-color-cool-grey-300`.

The row rule is scoped to `.assigned-cases-widget` so other `CnStatusList` uses keep their look.

Considered: a `CnStatusList` prop for top separators. Not chosen now: a styling difference that
only this set wants; it can move into nextcloud-vue when a second set asks for it.
