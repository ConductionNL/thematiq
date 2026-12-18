## ADDED Requirements

### Requirement: The set paints the bell and contacts icons in lintblauw
The `rijkshuisstijl` override layer MUST give the top bar's bell and contacts icon elements the
primary colour, as board `rijkshuisstijl/Header`. Other sets MUST NOT change.

#### Scenario: The icon colour rule
@e2e exclude Static file check: Vitest tests/vitest/rijkshuisstijlTokenSet.spec.js
- GIVEN the set's override layer
- THEN the rule for `.notifications-button__icon` and `.contactsmenu__trigger-icon` MUST set
  `color: var(--nldesign-color-primary)`
