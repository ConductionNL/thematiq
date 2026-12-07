## ADDED Requirements

### Requirement: The set draws the list pages' head and table card as the source
The `rijkshuisstijl` override layer MUST draw an app's list page title, description and table card
as board `rijkshuisstijl/DqKamervragen` does, with tokens only. Other sets MUST NOT change.

#### Scenario: The page title and table card rules
@e2e exclude Static file check: Vitest tests/vitest/rijkshuisstijlTokenSet.spec.js
- GIVEN the set's override layer
- THEN the page title MUST be 30px bold in lintblauw
- AND the list page's table card MUST be square
- AND neither rule MUST write a colour literal
