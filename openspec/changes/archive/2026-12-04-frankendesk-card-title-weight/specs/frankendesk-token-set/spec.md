## ADDED Requirements

### Requirement: La Frankendesk widget titles are semibold
With the `frankendesk` set active, the title of a widget card MUST take its weight from
`--frankendesk-card-heading-weight` (600) and MUST be tracked at -0.01em. The rule MUST be in
`css/token-overrides/frankendesk.css`, so no other set's widget titles change.

#### Scenario: The widget title reads the card heading weight
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the rule for `.cn-widget-wrapper__title` is read
- THEN its `font-weight` MUST read `--frankendesk-card-heading-weight`

#### Scenario: Other sets keep their widget titles
@e2e exclude Static file check: the rule is only in the frankendesk override file
- GIVEN any set other than `frankendesk`
- WHEN a dashboard loads
- THEN the widget title weight MUST be the one the shared wrapper or that set declares
