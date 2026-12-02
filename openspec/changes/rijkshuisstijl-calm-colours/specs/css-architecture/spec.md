## MODIFIED Requirements

#### Scenario: Rijkshuisstijl lint tokens
- GIVEN the active token set is `rijkshuisstijl`
- AND its override layer defines `--nldesign-color-logo-background: var(--rijkshuisstijl-color-lintblauw-500)`, `--nldesign-size-lint: 40px`, `--nldesign-size-lint-height: 80px`
- WHEN the header renders
- THEN a coloured lint/ribbon MUST appear behind the logo, 40px wide and 80px high, the 1:2 ribbon rijksoverheid.nl draws in its header
