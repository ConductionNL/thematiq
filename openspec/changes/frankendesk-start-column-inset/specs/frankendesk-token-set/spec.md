## ADDED Requirements

### Requirement: The frankendesk start page column is 32px in from its 1280px edge
The frankendesk set MUST pad the Launchpad container 24px on each side from 641px up, so with the 8px item margin the
cards start 32px into the 1280px column, as boards LpToday and LpTeamLead draw them.

#### Scenario: A 1440px window
- GIVEN the frankendesk set and a Launchpad start page in a 1440px window
- WHEN the grid renders
- THEN the first card starts at x 112 and the row is 1216px wide
