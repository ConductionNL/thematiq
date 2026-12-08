## MODIFIED Requirements

#### Scenario: Rijkshuisstijl lint tokens
- GIVEN the active token set is `rijkshuisstijl`
- AND its override layer defines `--nldesign-color-logo-background: var(--rijkshuisstijl-color-lintblauw-500)`, `--nldesign-size-lint: 48px`, `--nldesign-size-lint-height: 96px`
- WHEN the header renders
- THEN a coloured lint/ribbon MUST appear behind the logo, 48px wide and 96px high, the source's `rhc.size.lint` by `rhc.size.2-lint`, the 1:2 of the official mark
