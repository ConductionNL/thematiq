# kvk-hidden-table-head Specification

## Purpose

TBD - created by archiving change kvk-hidden-table-head. Update Purpose after archive.

## Requirements

### Requirement: A hidden table head draws nothing in the kvk set
In the kvk set a widget table whose head is hidden for screen readers (`hideHeader`) MUST draw no head strip and its
card MUST rule its first row like any list card.

#### Scenario: an object list with hideHeader in a kvk card
@e2e exclude covered by tests/vitest/kvkWidgetTable.spec.js::kvk widget table leaves a head hidden for a screen reader (hideHeader) unstyled and tests/vitest/kvkWidgetTable.spec.js::kvk table card rules the first row of a card without a drawn head, so a hidden head gets the rule and a drawn head none (vitest)
- GIVEN the kvk set and an object-list widget with `hideHeader: true`
- WHEN the card renders
- THEN the hidden head keeps zero height and no border
- AND a 1px rule in the ground colour runs above the first row

#### Scenario: a table with a drawn head
@e2e exclude covered by tests/vitest/kvkWidgetTable.spec.js::kvk widget table draws a white head in 13px 500 muted text and tests/vitest/kvkWidgetTable.spec.js::kvk table card rules the first row of a card without a drawn head, so a hidden head gets the rule and a drawn head none (vitest)
- GIVEN a widget table with a visible head (kvk/LpTeamLead "Termijnen in gevaar")
- THEN its head keeps the white 13px muted look and the card draws no extra first-row rule
