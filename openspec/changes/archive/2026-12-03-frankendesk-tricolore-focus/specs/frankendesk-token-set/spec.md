## ADDED Requirements

### Requirement: La Frankendesk focuses with one ring
With the `frankendesk` set active, every focused link, button and field MUST show no outline and one 2px ring in
`--nldesign-focus-ring-color` (`#0a76f6` in light and dark) outside a 2px gap in the card colour.

#### Scenario: The ring
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the `:focus-visible` rule is read
- THEN its box-shadow MUST be `0 0 0 2px var(--frankendesk-workplace-card), 0 0 0 4px var(--nldesign-focus-ring-color, #0a76f6)`
