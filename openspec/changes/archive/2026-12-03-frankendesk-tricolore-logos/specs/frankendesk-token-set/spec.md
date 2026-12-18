## ADDED Requirements

### Requirement: La Frankendesk's emblem reads in both schemes
The header MUST draw the set's emblem in the light scheme and its white variant (`img/logos/frankendesk-emblem-white.svg`)
in both dark scopes, 34 by 30px. The shipped dark logo and dark emblem MUST draw no ink under 3:1 on the dark bar or
page, other than the stitch drawn on the frames.

#### Scenario: The dark bar draws the white emblem
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN the system dark preference scope of `css/token-overrides/frankendesk.css`
- WHEN `--frankendesk-workplace-emblem` is read
- THEN it MUST name `frankendesk-emblem-white.svg`
- AND both brand rules MUST draw it before `--nldesign-emblem-url`

#### Scenario: The dark logo reads on dark
@e2e exclude Static file check: tests/Unit/Service/ShippedDarkLogoTest.php and tests/vitest/frankendeskTokenSet.spec.js
- GIVEN `img/logos/frankendesk-dark.svg`
- WHEN its fills are measured on `#141414`, `#1e1e1e` and `#161616`
- THEN each MUST reach 3:1
