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

#### Scenario: A card in the board look
- GIVEN the zuiddrecht set and launchpad's notice card on the start page (a dashboard card in the board look)
- WHEN the page renders
- THEN the card has square corners, although the board look declares its own 12px card radius

#### Scenario: Pills stay round
- GIVEN the zuiddrecht set and an announcement card with its category chip
- WHEN the page renders
- THEN the chip is a round pill on the square card
