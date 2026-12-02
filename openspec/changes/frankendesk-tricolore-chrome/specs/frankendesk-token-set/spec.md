## ADDED Requirements

### Requirement: La Frankendesk draws the v2 tricolore chrome
The frankendesk set's workplace layer SHALL draw a 4px tricolore band (primary | line grey | rouge Marianne) along the
top edge of a 68px bar, the login card's top edge, the navigation's foot and the apps menu's systems group, square
controls, filled fields with a 2px underline, one 2px #0a76f6 focus ring with a 2px gap, and the notification count in
rouge Marianne, in light and dark values from the v2 record. No other set SHALL load it.

#### Scenario: the header band
- GIVEN the frankendesk set is active
- WHEN a signed-in page loads
- THEN the bar is 68px high with the band in its first 4px and the row centred in the 64px under it

#### Scenario: another set
- GIVEN the kvk or zuiddrecht set is active
- WHEN a signed-in page loads
- THEN css/token-overrides/frankendesk.css is not linked
