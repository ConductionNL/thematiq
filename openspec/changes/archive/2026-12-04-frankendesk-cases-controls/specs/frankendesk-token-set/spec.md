## ADDED Requirements

### Requirement: La Frankendesk draws the list views as the joined group of board DqCases
With the `frankendesk` set active and the board look on, quick-filter tabs and saved-view chips MUST be 36px buttons
joined in one row under a 1px `--frankendesk-workplace-control-edge`, the outer corners 4px, 14px medium; the chosen
one MUST be `--frankendesk-workplace-active` with `--frankendesk-workplace-link` words and edge; their counts MUST NOT
show; the index page's primary header button MUST be 40px with 4px corners and 15px medium words.

#### Scenario: The views follow the board
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the list page rules are read
- THEN the views MUST be 36px, the chosen one violet on the light violet, the create button 40px with 4px corners

#### Scenario: Other sets keep the board look's chips
@e2e exclude Static file check: the rules are only in the frankendesk override file
- GIVEN any set other than `frankendesk`
- WHEN a list page loads
- THEN its chips MUST look as before
