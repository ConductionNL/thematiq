## ADDED Requirements

### Requirement: La Frankendesk widget cards follow the board geometry
With the `frankendesk` set active, a widget card's header MUST be padded 18px 20px 8px, its title MUST
be `--frankendesk-card-title-size` (17px), and a list card's body MUST be inset 20px by margin under a
1px rule in `--frankendesk-workplace-hover`. The rules MUST be in `css/token-overrides/frankendesk.css`.

#### Scenario: The header and title follow the board
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the widget header and title rules are read
- THEN the header padding MUST be `18px 20px 8px` and the title size MUST read `--frankendesk-card-title-size`

#### Scenario: A list body is ruled under the title
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the widget body rule is read
- THEN it MUST set `margin-inline: 20px`, `padding-inline: 0` and a 1px top rule in the hover grey

#### Scenario: Other sets keep their widget cards
@e2e exclude Static file check: the rules are only in the frankendesk override file
- GIVEN any set other than `frankendesk`
- WHEN a dashboard loads
- THEN its widget cards MUST look as before
