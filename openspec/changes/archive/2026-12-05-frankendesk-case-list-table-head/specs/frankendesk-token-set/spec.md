## ADDED Requirements

### Requirement: La Frankendesk's case list table head follows board DqCases
With the `frankendesk` set active, on a board-look page the selection column of a board table MUST be `44px` wide with
`padding-inline: 14px 0`, and a column head's sort chevron (`.cn-table-header__chevron`) MUST NOT be displayed.

#### Scenario: The table head of My cases
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the table rules are read
- THEN the selection column's `width` and `min-width` MUST be `44px` and its `padding-inline` `14px 0`
- AND `.cn-data-table .cn-table-header__chevron` MUST have `display: none`
