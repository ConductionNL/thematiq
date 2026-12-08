## ADDED Requirements

### Requirement: The frankendesk set draws a bordered next action in its host's colour
The frankendesk set MUST draw the words of a table's bordered next-action button in `--cn-next-action-color`, falling
back to the set's link blue, the same colour as its edge.

#### Scenario: Voorrang geven
- GIVEN the frankendesk set and the Launchpad team lead Termijnen table with `--cn-next-action-color` set
- WHEN a bordered next-action button renders
- THEN its label is drawn in that colour, not La Suite's violet
