## ADDED Requirements

### Requirement: The frankendesk case page draws the case type as a grey chip
The frankendesk set MUST draw the board-look detail header's type pill in the set's chip grey (#e5e5e5) with the chip
text (#3a3a3a), 12px weight 500, 22px high.

#### Scenario: The case type above a case
- GIVEN the frankendesk set and a Dossiq case page in the board look
- WHEN the header renders the case type pill
- THEN it is a 22px grey chip with 12px weight 500 text in #3a3a3a
