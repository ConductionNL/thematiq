## ADDED Requirements

### Requirement: The frankendesk start-page news cards are the board's rows
The frankendesk set MUST draw an announcement card inside a launchpad widget without its edge and accent, under a 1px
rule on an 11px vertical pad, with a 15px 500 title, a 14px text on a 1.5 line and a 13px muted meta.

#### Scenario: News on the Today page
- GIVEN the frankendesk set and a one-column announcements card without a picture band
- WHEN the card renders
- THEN each message is a row under a 1px rule with no card border
