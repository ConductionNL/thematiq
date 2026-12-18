## ADDED Requirements

### Requirement: The set draws the Sidebar board
The `rijkshuisstijl` override layer MUST draw the navigation of board `rijkshuisstijl/Sidebar`
with tokens only: a 264px panel, a square 48px create button in the primary, 54px rows whose idle
words and icons are the set's link colour, the open row bold in the text colour without a fill,
and the counts on the primary. Other sets MUST NOT change.

#### Scenario: The navigation rules
@e2e exclude Static file check: Vitest tests/vitest/rijkshuisstijlTokenSet.spec.js
- GIVEN the set's override layer
- THEN every `#app-navigation-vue` rule MUST write no colour literal
- AND the rows MUST be 54px with square corners and the create button 48px and square

#### Scenario: The ministry's navigation
- GIVEN the ministry demo with the rijkshuisstijl set
- WHEN Dossiq renders
- THEN the navigation MUST be 264px wide, its rows 20px link-blue words, the open row bold without a fill
