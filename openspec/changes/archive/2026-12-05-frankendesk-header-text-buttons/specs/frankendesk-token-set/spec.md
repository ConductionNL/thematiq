## ADDED Requirements

### Requirement: La Frankendesk's list page text buttons follow board DqCases
With the `frankendesk` set active, a tertiary header button of a board-look index page MUST be `40px` high, padded
`0 16px`, without border and radius, on `--frankendesk-ground`, with words and icon in `--frankendesk-workplace-link`
at `15px` weight `500`.

#### Scenario: Kolommen and Exporteren on My cases
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the rule for `.cn-index-page__header-buttons .button-vue--tertiary` is read
- THEN its `height` MUST be `40px`, `padding` `0 16px`, `border` `0`, `border-radius` `0`, `background`
  `var(--frankendesk-ground)`, `color` `var(--frankendesk-workplace-link)` and `font-size` `15px`
