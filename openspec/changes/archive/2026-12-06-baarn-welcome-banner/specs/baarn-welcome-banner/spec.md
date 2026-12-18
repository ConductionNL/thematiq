## ADDED Requirements

### Requirement: Baarn draws the welcome banner's text as board LpToday
The baarn set MUST centre the launchpad welcome banner's text vertically on an 18px 20px inset with 6px between the
lines, and draw the greeting bold (700) at 24px on a 1.2 line in the banner's text colour, the kicker at 13px and the
line under it at 14px; no other set may change it.

#### Scenario: Good morning on LpToday
- GIVEN the baarn set and the Today page with the welcome banner
- THEN the greeting "Good morning, Pieter" is bold white at 24px
- AND the kicker starts 21px from the banner's left edge
- AND the three lines sit in the middle of the panel
