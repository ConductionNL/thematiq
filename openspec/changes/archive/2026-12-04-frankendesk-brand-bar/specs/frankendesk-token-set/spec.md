## ADDED Requirements

### Requirement: La Frankendesk draws board Header's brand block on a board-look app
With the `frankendesk` set active, a CnBrandBar in the top bar MUST hide its emblem and draw the set logo 151 by 30px, the caption 12px in `--frankendesk-workplace-subtle` and the name 17px semibold.

#### Scenario: The brand bar follows the board
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the brand bar rules are read
- THEN the emblem MUST be hidden, the wordmark 151 by 30px, the name 17px

#### Scenario: Other sets keep their brand bar
@e2e exclude Static file check: the rules are only in the frankendesk override file
- GIVEN any set other than `frankendesk`
- WHEN a board-look app loads
- THEN its brand bar MUST look as before
