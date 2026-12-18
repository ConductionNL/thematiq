## ADDED Requirements

### Requirement: The set draws the top bar's rule, bell, contacts and search as board Header
The `rijkshuisstijl` override layer MUST draw the bar's 2px lintblauw 300 rule as a line under
the bar rather than as its border, the bell and contacts as 48px tall buttons with a 24px icon in
the primary, and from 1280px the search field 247px wide, with tokens only. Other sets MUST NOT
change.

#### Scenario: The bar parts
@e2e exclude Static file check: Vitest tests/vitest/rijkshuisstijlTokenSet.spec.js
- GIVEN the set's override layer
- THEN the bar MUST have no bottom border and a 2px lintblauw 300 band at the foot of its background
- AND the bell and contacts triggers MUST be 48px tall in the primary with a 24px icon
- AND from 1280px the search field MUST keep 247px
- AND no rule MUST write a colour literal
