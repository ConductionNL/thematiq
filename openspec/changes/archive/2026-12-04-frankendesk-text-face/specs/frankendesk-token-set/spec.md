## ADDED Requirements

### Requirement: La Frankendesk sets every La Suite text in Inter
With the `frankendesk` set active, `--lasuite-font-family`, which the La Suite body, heading and
form rules read directly, MUST start with `Inter` and MUST NOT name Marianne. It MUST be declared
in `css/token-overrides/frankendesk.css`, so no other set's font stack changes.

#### Scenario: The La Suite font variable is Inter first
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN its `:root` block is read
- THEN `--lasuite-font-family` MUST start with `Inter`
- AND it MUST NOT contain `Marianne`

#### Scenario: Other sets keep their stack
@e2e exclude Static file check: the declaration is only in the frankendesk override file
- GIVEN any set other than `frankendesk`
- WHEN its pages load
- THEN `--lasuite-font-family` MUST resolve to the value in `css/systems/lasuite/fonts.css`
