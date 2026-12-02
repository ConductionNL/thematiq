## ADDED Requirements

### Requirement: La Frankendesk's top bar shows the emblem and the workplace name
With the `frankendesk` set active, the brand block at the start of the top bar (thematiq's own and the apps'
brand bar) MUST draw the set's emblem without the wordmark, 30px high, and the line above the app's name MUST
be the theming name. The rules MUST be in `css/token-overrides/frankendesk.css`.

#### Scenario: The logo is the emblem alone
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the brand block logo rules are read
- THEN both `::before` rules MUST draw `--nldesign-emblem-url` 33px wide and 30px high

#### Scenario: The caption is the theming name
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the sheet is read
- THEN it MUST NOT set `--thematiq-brand-caption: slogan`

#### Scenario: Other sets keep their brand block
@e2e exclude Static file check: the rules are only in the frankendesk override file
- GIVEN any set other than `frankendesk`
- WHEN a page with the top bar loads
- THEN its logo and caption MUST look as before
