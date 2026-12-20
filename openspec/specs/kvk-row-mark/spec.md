# kvk-row-mark Specification

## Purpose

TBD - created by archiving change kvk-row-mark. Update Purpose after archive.

## Requirements

### Requirement: A row mark sits at the card body edge in the kvk set
In the kvk set a marked first cell MUST keep its row mark clear: the text MUST start
12px after the 4px bar.

#### Scenario: a kvk list card with a row mark
- GIVEN the kvk set and an object list with `content.rowMark`
- WHEN the card renders
- THEN the bar starts at the body's left edge and the row's text 16px after that edge

#### Scenario: a table without a mark
@e2e exclude covered by tests/vitest/kvkWidgetTable.spec.js::kvk widget table keeps a marked first cell clear of its row mark (vitest)
- GIVEN a widget table without a row mark (kvk/LpTeamLead "Termijnen in gevaar")
- THEN its cells keep 14px inline padding
