## ADDED Requirements

### Requirement: The frankendesk start page puts the first row on the head's 8px
The frankendesk set MUST place the first row of a start page news list and bar list 8px under the card head on a
single 1px rule, and MUST draw a warning greeting figure in the set's warning colour.

#### Scenario: The team lead's news card
- GIVEN the frankendesk set and a start page with a one-column news card
- WHEN the page renders
- THEN one rule runs under the head and the first news row starts 11px below it

#### Scenario: A warning figure on the greeting band
- GIVEN a greeting figure whose caption asks for the warning colour
- WHEN the page renders
- THEN it is drawn in #b34000
