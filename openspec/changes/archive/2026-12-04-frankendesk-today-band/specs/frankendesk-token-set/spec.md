## ADDED Requirements

### Requirement: La Frankendesk draws the greeting band of board LpToday
With the `frankendesk` set active, a launchpad title widget with figures MUST sit on a band in
`--frankendesk-workplace-card` across the window under a 1px `--frankendesk-workplace-line`; its greeting
MUST be 32px semibold, and its figure tiles MUST have 4px corners, a 26px value in
`--frankendesk-workplace-link` and a `--frankendesk-workplace-ground` background. The rules MUST be in
`css/token-overrides/frankendesk.css`.

#### Scenario: The band and tiles follow the board
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the title widget rules are read
- THEN the band MUST be the card white under a 1px line, the greeting size 32px, the tile corners 4px

#### Scenario: Other sets keep their title widget
@e2e exclude Static file check: the rules are only in the frankendesk override file
- GIVEN any set other than `frankendesk`
- WHEN a dashboard with a title widget loads
- THEN it MUST look as before
