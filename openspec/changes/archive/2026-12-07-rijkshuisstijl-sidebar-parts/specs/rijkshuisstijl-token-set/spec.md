## ADDED Requirements

### Requirement: The set sizes the navigation box and draws its counts and Advanced row
The `rijkshuisstijl` override layer MUST give the `.app-navigation` box that holds
`#app-navigation-vue` the board's 264px width and cool-grey hairline, MUST draw navigation counts as
24px pills on the primary (the attention count donkergeel with ink figures) and MUST draw the
settings foldout as a 54px entry with link-blue words. Other sets MUST NOT change.

#### Scenario: The ministry's navigation box
- GIVEN the ministry demo with the rijkshuisstijl set
- WHEN Dossiq renders
- THEN the navigation box MUST be 264px wide with a 1px rule at its end
- AND the Advanced row MUST be 54px with 20px link-blue words

#### Scenario: Counts
- GIVEN a navigation entry with a count
- THEN the count MUST be a 24px pill on the primary
- AND a count that asks for attention MUST be donkergeel 500 with ink figures
