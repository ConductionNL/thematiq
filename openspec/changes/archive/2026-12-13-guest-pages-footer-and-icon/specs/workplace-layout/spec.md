## ADDED Requirements

### Requirement: The light workplace joins the guest footer with a middle dot
In the light workplace, the footer line of the login page and of every guest page (403, 404, 500, maintenance, the password reset, a missing public share) MUST join the organisation's name and the slogan with " · " where Nextcloud writes a dash. The slogan, the name's link and Nextcloud's legal links MUST stay as they are, and a dash inside the slogan MUST stay.

#### Scenario: The 403 page in conduction-new
- GIVEN the conduction-new set, the name "Conduction" and the slogan "Demo-omgeving, alle gegevens zijn verzonnen"
- WHEN a user opens a page they may not see
- THEN the footer MUST read "Conduction · Demo-omgeving, alle gegevens zijn verzonnen"

### Requirement: A guest page shows no empty icon box
In the light workplace a guest page's big icon (`.icon-big`) MUST NOT show, so no empty box sits above the title. Outside the light workplace the NL Design sheet MUST NOT paint that icon as a card, so it shows Nextcloud's icon or nothing, never a white block.

#### Scenario: The 403 page
- GIVEN the conduction-new set
- WHEN the 403 page is open
- THEN the card MUST start with its title "Toegang verboden", with no box above it
