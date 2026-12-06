## ADDED Requirements

### Requirement: The frankendesk set draws every surface square
The frankendesk set MUST draw cards, panels, containers and tab panels with radius 0, and MUST leave the control
radius of buttons and fields and the radius of dialogs as they are.

#### Scenario: The case page's next step card
- GIVEN the frankendesk set and a Dossiq case page with a "Wat nu?" card
- WHEN the page renders
- THEN the card and its left accent have square corners
- AND the "Volgende stap" button keeps the set's control radius
