## MODIFIED Requirements

### Requirement: No page pays more layout CSS than the budget allows (REQ-TQSS-007)
For every page, the stylesheets `LayoutStylesheets` gives it under the Zuiddrecht and La Frankendesk sets MUST together weigh no more than 76,165 bytes, and 13,777 bytes gzipped at level 9, measured with their comments stripped. Adding a comment to a sheet MUST NOT change the measured weight. This holds for Files, Mail, Calendar, Deck and a page without an open app.

#### Scenario: Deck under the cap
- GIVEN the Zuiddrecht set
- WHEN the stylesheets of a Deck page are summed without their comments
- THEN they MUST weigh at most 76,165 bytes and 13,777 bytes gzipped

#### Scenario: Files under the cap
- GIVEN the Zuiddrecht set
- WHEN the stylesheets of a Files page are summed without their comments
- THEN they MUST weigh at most 76,165 bytes and 13,777 bytes gzipped

#### Scenario: Comments do not count against the budget
- GIVEN a layout sheet that a page loads gains a comment and no rule
- WHEN the budget measures that page
- THEN the measured bytes for that page MUST NOT change
