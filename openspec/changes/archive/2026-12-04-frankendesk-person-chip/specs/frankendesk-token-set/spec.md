## ADDED Requirements

### Requirement: La Frankendesk draws the person chip of board DqCases
With the `frankendesk` set active, the initials chip in a board-look table that is not neutral MUST be 11px semibold in `--frankendesk-workplace-link` on `--frankendesk-workplace-active`.

#### Scenario: The chip follows the board
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the chip rule is read
- THEN its initials MUST be 11px, weight 600, violet

#### Scenario: Other sets keep the board look chip
@e2e exclude Static file check: the rule is only in the frankendesk override file
- GIVEN any set other than `frankendesk`
- WHEN a list with people loads
- THEN the chip MUST look as before
