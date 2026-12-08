## ADDED Requirements

### Requirement: La Frankendesk's header search follows board Header
With the `frankendesk` set active, the header search field MUST have the `--frankendesk-workplace-field` fill, no
border but a 2px underline in `--frankendesk-workplace-field-edge`, square corners and a 40px height, with a selector
that outranks `css/header-hairline.css`'s field rule, and the search menu MUST be at most 394px wide.

#### Scenario: The search field
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the header search rules are read
- THEN the field rule's selector MUST contain `#header:not(#x)` and set `background-color`
  `var(--frankendesk-workplace-field) !important` and `border-bottom`
  `2px solid var(--frankendesk-workplace-field-edge) !important`, and the search menu's `max-width` MUST be `394px`
