# Design

The rule follows section 9 (launchpad's widget cards): the set's override layer may restyle an
app's own classes, scoped to `#content`/`#content-vue`, with `!important` because Dossiq's scoped
styles and the theme's heading colour rule carry it too. Tokens only: the hairline is
`--rijkshuisstijl-color-cool-grey-300`, the title colour `--nldesign-color-primary`.

Considered: CSS variables in Dossiq (`--dossiq-section-card-radius`). Not chosen now: one more
release cycle for a styling difference that only this set wants; can move there later.
