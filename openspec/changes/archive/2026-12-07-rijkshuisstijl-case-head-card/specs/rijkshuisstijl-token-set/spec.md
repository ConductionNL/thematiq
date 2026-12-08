## ADDED Requirements

### Requirement: The set draws the case head as the source card
The `rijkshuisstijl` override layer MUST draw a detail page's board head as a white square card with
the cool-grey hairline and its title 30px bold lintblauw, as board `rijkshuisstijl/DqNota`. Other
sets MUST NOT change.

#### Scenario: The head card rules
@e2e exclude Static file check: Vitest tests/vitest/rijkshuisstijlTokenSet.spec.js
- GIVEN the set's override layer
- THEN `.cn-detail-page__header--board` MUST have a 1px cool-grey 300 border and radius 0
- AND its title MUST be 30px in `--nldesign-color-primary`
- AND neither rule MUST write a colour literal
