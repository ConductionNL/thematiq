## ADDED Requirements

### Requirement: The set draws the AppMenu board
The `rijkshuisstijl` override layer MUST draw the apps menu as board `rijkshuisstijl/AppMenu` does,
with tokens only: an 800px square panel, six square bordered tiles to a row with the icon over the
name over the purpose, the title 24px bold in the primary, the systems' heading in capitals with a
rule. Other sets MUST NOT change.

#### Scenario: The menu rules
@e2e exclude Static file check: Vitest tests/vitest/rijkshuisstijlTokenSet.spec.js and appMenuShift.spec.js
- GIVEN the set's override layer
- THEN no rule MUST write a colour literal
- AND only the rijkshuisstijl and kvk sets MUST move the panel sideways
