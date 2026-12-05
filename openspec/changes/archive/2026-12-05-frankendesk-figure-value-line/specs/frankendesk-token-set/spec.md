## ADDED Requirements

### Requirement: The frankendesk greeting figures follow the board's .f-h value
The frankendesk set MUST draw a launchpad title widget figure's value on a 1.25 line, and a warning-tone figure's value
in the set's warning colour.

#### Scenario: The team lead's deadline figure
- GIVEN the frankendesk set and the My team greeting band with a warning figure
- WHEN the band renders
- THEN the value is 26px on a 32.5px line in #b34000
