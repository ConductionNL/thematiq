## ADDED Requirements

### Requirement: The kvk set draws the Customize widgets button as board kvk/Dashboard
The kvk set SHALL draw launchpad's More button in its `customize` form as a bordered white 40px button with 4px corners,
a 1px border in the set's read-only control border, a 16px pencil and a 15px 500 label in the text colour. It SHALL NOT
change launchpad's plain More button.

#### Scenario: KCC page
- GIVEN the kvk set and a launchpad page whose title widget sets `menuButton: customize`
- WHEN the page renders
- THEN the "Widgets aanpassen" button is 40px high, white, with a 1px #bebebe border and 4px corners

#### Scenario: Other pages
- GIVEN a launchpad page without that option
- THEN its "Meer" button looks as before
