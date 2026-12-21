# rijkshuisstijl-case-page-ground-and-card-rules Specification

## Purpose
TBD - created by archiving change rijkshuisstijl-case-page-ground-and-card-rules. Update Purpose after archive.

## Requirements

### Requirement: The set draws the case page's ground, side column and card rules as the source
The `rijkshuisstijl` override layer MUST draw a board-look detail page on the cool-grey 50 ground,
its side column 360px wide, and a 1px cool-grey 300 line under each catalogue card's title, as
board `rijkshuisstijl/DqNota`. Other sets MUST NOT change.

#### Scenario: The ground, side column and card rule
@e2e exclude covered by tests/vitest/rijkshuisstijlTokenSet.spec.js::draws the case page on the cool-grey 50 ground, a 360px side column and a hairline under each card title (vitest)
- GIVEN the set's override layer
- THEN `#app-content-vue` holding a board-look detail page MUST have the cool-grey 50 background
- AND `.cn-detail-page--with-side > .cn-detail-page__side` MUST be `flex: 0 0 360px`
- AND `.cn-detail-page__catalog-card > .cn-widget-wrapper__header` MUST have a 1px cool-grey 300 bottom border
- AND none of the rules MUST write a colour literal
