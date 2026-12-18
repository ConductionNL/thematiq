## ADDED Requirements

### Requirement: La Frankendesk list tables follow the board
With the `frankendesk` set active, a data table's head MUST be 13px medium in
`--frankendesk-workplace-subtle` on `--frankendesk-workplace-card` under a 1px
`--frankendesk-workplace-line`, padded 10px 14px; its cells MUST be padded 12px 14px under a 1px
`--frankendesk-workplace-hover` rule; the row title MUST be medium; and the page title MUST be semibold.
The rules MUST be in `css/token-overrides/frankendesk.css`.

#### Scenario: The table head and cells follow the board
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the data table rules are read
- THEN the head MUST be 13px, weight 500, the subtle grey, and the cells MUST be padded `12px 14px`

#### Scenario: Other sets keep their tables
@e2e exclude Static file check: the rules are only in the frankendesk override file
- GIVEN any set other than `frankendesk`
- WHEN a list page loads
- THEN its table MUST look as before
