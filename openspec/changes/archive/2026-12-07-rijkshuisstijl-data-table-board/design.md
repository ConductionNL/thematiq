# Design

Same pattern as sections 9 to 10: the set's override layer restyles nextcloud-vue's own table
classes with `!important` against `table.css`. Tokens only: the rules are
`--rijkshuisstijl-color-cool-grey-300`, the ink is `--color-main-text`. The hidden head of a
`hideHeader` table is excluded, so it stays drawn as nothing.

Considered: CnDataTable theme hooks (CSS variables for head size, fill and rule). Not chosen now: a
styling difference that only this set asks for; it can move into nextcloud-vue when a second set does.
