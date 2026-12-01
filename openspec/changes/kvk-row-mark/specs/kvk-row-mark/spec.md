## ADDED Requirements

### Requirement: A row mark sits at the card body edge in the kvk set
In the kvk set a widget table cell holding a row mark MUST have no inline padding, and the cell after it MUST start
12px in.

#### Scenario: a kvk list card with a mark column
- GIVEN the kvk set and an object list whose first column is `widget: "mark"`
- WHEN the card renders
- THEN the bar starts at the body's left edge and the row's text 16px after that edge

#### Scenario: a table without a mark
- GIVEN a widget table with no mark column (kvk/LpTeamLead "Termijnen in gevaar")
- THEN its cells keep 14px inline padding
