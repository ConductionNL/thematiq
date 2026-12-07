## ADDED Requirements

### Requirement: The set wears the one-bar workplace header
The `rijkshuisstijl` entry of token-sets.json MUST name `header_style: workplace` in its `layout`.
Its override layer MUST draw the bar of board `rijkshuisstijl/Header` with tokens only: a 2px
lintblauw 300 rule along the bar's foot, square corners on every control, the organisation and the
app name in the primary colour, the create button written and filled with the primary, and the
bell's count on the primary.

#### Scenario: One bar
@e2e exclude Static file check: Vitest tests/vitest/rijkshuisstijlTokenSet.spec.js
- GIVEN the set's entry and its override layer
- THEN the layout MUST be `{workplace_layout: light, header_style: workplace}`
- AND the header rules MUST write no colour literal and no rounded corner

#### Scenario: The ministry's header
- GIVEN the ministry demo with the rijkshuisstijl set
- WHEN Dossiq's case list renders
- THEN one bar MUST show the map with "Ministerie van Voorbeeldzaken" over "Dossiq", the apps button, the search with "Nieuwe nota" right of it, the bell, contacts and the person

#### Scenario: The pinned apps run the bar's height on one line
- GIVEN the workplace header with five pinned apps at 1440px
- WHEN the bar renders
- THEN the row of pins MUST be 72px high, its words centred in the bar
- AND all five pins MUST show on one line, none folded
