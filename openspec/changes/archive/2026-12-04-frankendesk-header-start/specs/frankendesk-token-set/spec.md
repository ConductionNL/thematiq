## ADDED Requirements

### Requirement: La Frankendesk header starts 24px in
With the `frankendesk` set active on a screen wider than 512px, the header's logo MUST stand 24px from the
window's start edge, as board Header pads it. A phone MUST keep the workplace header's own start padding.

#### Scenario: The bar pads 20px at its start
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the header rule is read
- THEN `#header` MUST have `padding-inline-start: 20px` inside `@media (min-width: 513px)`

#### Scenario: Other sets keep their bar
@e2e exclude Static file check: the rule is only in the frankendesk override file
- GIVEN any set other than `frankendesk`
- WHEN a signed-in page loads
- THEN the header's start padding MUST be as before
