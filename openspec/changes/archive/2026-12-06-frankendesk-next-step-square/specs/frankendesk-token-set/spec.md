## ADDED Requirements

### Requirement: The frankendesk next-step card is square
The frankendesk set MUST draw the next-step ("Wat nu?") card with radius 0 in every look, so its accent edge stays
straight.

#### Scenario: The next step on a case page
- GIVEN the frankendesk set and a Dossiq case page in the board look
- WHEN the "Wat nu?" card renders
- THEN its corners are square
- AND its inset accent edge runs straight from top to bottom
