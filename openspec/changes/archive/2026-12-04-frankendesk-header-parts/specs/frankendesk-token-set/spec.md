## ADDED Requirements

### Requirement: La Frankendesk header parts follow the Header board
With the `frankendesk` set active, the header's app name MUST be 17px semibold, the organisation 12px in
`--frankendesk-workplace-subtle`, the bell MUST have 4px corners and the text colour, and the user chip's
name MUST be weight 500 with the avatar's initials in `--frankendesk-workplace-link` on
`--frankendesk-workplace-active`. The rules MUST be in `css/token-overrides/frankendesk.css`.

#### Scenario: The header parts follow the board
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the header rules are read
- THEN they MUST declare the values above

#### Scenario: Other sets keep their header
@e2e exclude Static file check: the rules are only in the frankendesk override file
- GIVEN any set other than `frankendesk`
- WHEN a page loads
- THEN its header MUST look as before
