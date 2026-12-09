## ADDED Requirements

### Requirement: La Frankendesk's workplace layer wears the tricolore
`css/token-overrides/frankendesk.css` MUST set the workplace roles to the v2 record in light and in both dark
scopes, MUST draw the tricolore band (`--frankendesk-workplace-band`: the blue, the hairline and the red in three
equal parts, 4px) over the top of the bar, the sign-in card, the navigation's foot and the apps menu's group
divider, MUST draw the bar 68px with the row under the band, and MUST restate `--lasuite-font-family` with Public
Sans first and without Marianne.

#### Scenario: The bar opens with the band
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the `#header::after` rule is read
- THEN it MUST draw `--frankendesk-workplace-band` from the bar's top edge, `--frankendesk-workplace-band-height` high
- AND `--header-height` MUST be 68px with the bar padded by the band's height

#### Scenario: The dark scheme follows the DSFR dark
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN the system dark preference scope
- WHEN the workplace roles are read
- THEN the ground MUST be `#161616`, the card `#1e1e1e`, the link and button `#8585f6`
- AND the button text `#000091` MUST reach 4.5:1 on the button

#### Scenario: Other sets are unchanged
@e2e exclude Static file check: only the frankendesk set loads this file
- GIVEN any set other than `frankendesk`
- WHEN a page loads
- THEN none of these rules MUST apply
