# Design

The grid item's content box bleeds to the window's sides (`calc(50vw - 50%)`) and 28px up under the
bar; its padding brings the text back into the column, and `overflow-x: clip` on the content stops a
sideways scroll. Tokens only: `--rijkshuisstijl-color-cool-grey-50` ground,
`--rijkshuisstijl-color-cool-grey-300` line, `--color-main-background` band.

Considered: a launchpad widget option for a full-bleed band. Not chosen now: La Frankendesk and this
set both do it in CSS; a launchpad option can replace both later.
