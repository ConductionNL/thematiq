## ADDED Requirements

### Requirement: The set draws the case page's section cards
The `rijkshuisstijl` override layer MUST draw Dossiq's case overview sections as board
`rijkshuisstijl/DqNota` does, with tokens only: square, a cool-grey hairline, the title 24px bold
in the primary. Other sets MUST NOT change.

#### Scenario: The section card rules
@e2e exclude Static file check: Vitest tests/vitest/rijkshuisstijlTokenSet.spec.js
- GIVEN the set's override layer
- THEN a case overview section card MUST have no rounded corner and the set's hairline
- AND its title MUST be 24px bold in the primary
- AND neither rule MUST write a colour literal
