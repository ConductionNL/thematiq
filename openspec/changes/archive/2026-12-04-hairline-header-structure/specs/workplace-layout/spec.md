## ADDED Requirements

### Requirement: The Hairline Bar Lays Its Start And Search Out As Board Header
With the header style `hairline`, the bar MUST draw the logo with its wordmark, the organisation over
the app's name, then one divider, the apps button and the pinned apps by name; the search MUST be a
field after the pins, 16px on and at most 420px wide, followed by the bell and the person.

#### Scenario: La Frankendesk on Dossiq at 1440px
- GIVEN the frankendesk set and Inês with five pinned apps, two unread notifications
- WHEN the cases list is drawn
- THEN no line MUST stand between the logo and the label, and one MUST stand right of the label
- AND the apps button MUST be a 40px square before the first pin
- AND the pins MUST show their names, 36px high, the open one on the light violet
- AND the search MUST be a 40px field after the pins, at most 420px wide
- AND the bell MUST show "2" in an 18px violet badge

#### Scenario: Another set
- GIVEN the zuiddrecht or kvk set
- WHEN any page is drawn
- THEN css/header-hairline.css MUST NOT be loaded and their bar MUST be unchanged
