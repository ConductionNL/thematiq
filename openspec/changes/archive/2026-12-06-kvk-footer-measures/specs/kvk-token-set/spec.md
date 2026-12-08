## ADDED Requirements

### Requirement: The Mijn KVK footer takes the board's brand column and text
The kvk set MUST draw the portal footer's logo at 116x32 without the portal's name under it, its line light, the contact lines and links at 15px and the bottom line light at x 138 on a 1440px screen. Other sets MUST keep the header logo's size for the footer logo.

#### Scenario: Mijn KVK footer
- GIVEN the kvk set and portaliq with footer-brand-column-measures
- WHEN a visitor opens any Mijn KVK page
- THEN the footer's first row starts at x 114 with "Vraag over je inschrijving ..."

#### Scenario: Another set
- GIVEN the zuiddrecht set
- WHEN a resident opens the portal
- THEN the footer logo has the header logo's size, as before
