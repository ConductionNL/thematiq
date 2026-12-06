## ADDED Requirements

### Requirement: The frankendesk case page draws the case name in the ink
The frankendesk set MUST draw the board-look detail page's title in the set's ink colour on a 36px line, and the line
under it in weight 400.

#### Scenario: The name of a case
- GIVEN the frankendesk set and a Dossiq case page
- WHEN the page renders
- THEN the case name is drawn in #161616 with a 36px line height
- AND the header line under it is drawn in weight 400
