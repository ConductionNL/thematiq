## ADDED Requirements

### Requirement: The zuiddrecht set draws every surface square
The zuiddrecht set MUST draw cards, panels, containers and tab panels with radius 0, and MUST leave the control radius of
buttons and fields and the radius of dialogs as they are.

#### Scenario: Cards on the case page and the start page
- GIVEN the zuiddrecht set, a Dossiq case page and the Launchpad start page
- WHEN the pages render
- THEN every card, widget and tab panel has square corners
- AND buttons and fields keep the set's control radius
- AND a dialog keeps its own radius
