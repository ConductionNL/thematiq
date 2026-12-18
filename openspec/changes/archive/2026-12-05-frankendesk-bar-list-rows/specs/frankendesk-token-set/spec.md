## ADDED Requirements

### Requirement: The frankendesk start-page bar list is the board's .f-bar list
The frankendesk set MUST draw a bar list inside a launchpad widget as rows on an 8px pad, each under a 1px rule, with
a 180px label column, a square 10px track and a 56px value column at weight 500, without a norm mark.

#### Scenario: The team lead's workload card
- GIVEN the frankendesk set and the "Werkvoorraad per adviseur" bar-list chart
- WHEN the card renders
- THEN the first row's rule is the line under the head and the rows are 8px 0 apart under 1px rules
