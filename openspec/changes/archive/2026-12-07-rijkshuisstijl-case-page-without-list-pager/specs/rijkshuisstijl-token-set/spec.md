## ADDED Requirements

### Requirement: The set draws the case page head without the list pager
The `rijkshuisstijl` override layer MUST NOT draw nextcloud-vue's list pager
(`.cn-detail-page__list-nav`) on a detail page, as board `rijkshuisstijl/DqNota` draws none. Other
sets MUST NOT change.

#### Scenario: The pager rule
@e2e exclude Static file check: Vitest tests/vitest/rijkshuisstijlTokenSet.spec.js
- GIVEN the set's override layer
- THEN a rule for `.cn-detail-page__list-nav` MUST set `display: none`
- AND the rule MUST be scoped to the content area
