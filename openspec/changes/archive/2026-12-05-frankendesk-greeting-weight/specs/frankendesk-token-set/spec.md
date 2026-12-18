## ADDED Requirements

### Requirement: The frankendesk greeting band's title is the board's .f-h
The frankendesk set MUST draw the title of a launchpad title widget with figures at font-weight 700, line-height 1.25
and letter-spacing 0.

#### Scenario: Board LpToday's greeting
- GIVEN the frankendesk set and Launchpad's start page with the greeting band
- WHEN the page renders
- THEN "Goedemorgen, <name>" MUST draw 32px, weight 700, a 40px line and no tracking
