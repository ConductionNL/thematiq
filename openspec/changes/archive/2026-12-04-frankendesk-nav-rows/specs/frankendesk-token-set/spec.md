## ADDED Requirements

### Requirement: La Frankendesk navigation rows follow the Sidebar board
With the `frankendesk` set active, an app navigation entry MUST be at least 40px high, padded 10px, with a
20px icon 12px from a 15px label; an entry that is not current MUST be in `--frankendesk-workplace-text`;
a group caption MUST be 12px, weight 500, in `--frankendesk-workplace-subtle`. The rules MUST be in
`css/token-overrides/frankendesk.css`.

#### Scenario: An entry follows the board
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the navigation entry rules are read
- THEN the link MUST be 40px high, padded 10px inline, 15px, with a 12px gap and a 20px icon

#### Scenario: A caption follows the board
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the caption rule is read
- THEN it MUST be 12px, weight 500, in `--frankendesk-workplace-subtle`

#### Scenario: Other sets keep their navigation
@e2e exclude Static file check: the rules are only in the frankendesk override file
- GIVEN any set other than `frankendesk`
- WHEN an app with a navigation loads
- THEN its entries MUST look as before
