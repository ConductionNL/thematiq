## ADDED Requirements

### Requirement: La Frankendesk's header rules outrank the shared header sheets
With the `frankendesk` set active, the bar's start padding MUST be `24px !important` (the La Suite element sheet pads
it `18px !important`), and the pinned-app rules MUST carry `#header:not(#x)` so they outrank
`css/header-hairline.css`, which loads later with the same selectors.

#### Scenario: The bar's start and the pins
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the bar's media rule and the pin rules are read
- THEN `padding-inline-start` MUST be `24px` and important, and the pin rules MUST end in
  `#header:not(#x) .thematiq-app-pins__pin[data-thematiq-pin]`

### Requirement: La Frankendesk's user chip and apps menu titles follow boards Header and AppMenu
With the `frankendesk` set active, the user's name MUST be in `--frankendesk-workplace-ink`, the avatar's initials
700, the apps menu's "Apps" title and section headings 700, and an external entry's name in the ink.

#### Scenario: The chip and the titles
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the user chip, title and external label rules are read
- THEN they MUST carry those values
