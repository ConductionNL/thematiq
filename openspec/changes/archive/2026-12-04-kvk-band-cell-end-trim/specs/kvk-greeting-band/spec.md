## ADDED Requirements

### Requirement: The kvk band starts at the header bar and can end before its cell

The kvk set's greeting band SHALL rise 11px above its grid item and SHALL end `--lp-cell-end-trim` (0 when unset)
before the grid item's end.

#### Scenario: A title with a trim
- **GIVEN** the kvk set and a title with figures whose grid item carries `--lp-cell-end-trim: 19.4px` over four rows
- **WHEN** the page renders
- **THEN** the band is 272 + 11 - 19.4 = 263.6px high

#### Scenario: Another set
- **GIVEN** the zuiddrecht or frankendesk set
- **WHEN** the page renders
- **THEN** nothing reads `--lp-cell-end-trim`
