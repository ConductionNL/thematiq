## ADDED Requirements

### Requirement: The frankendesk start-page table card runs its table from border to border
The frankendesk set MUST draw a launchpad card whose body holds an object table with a visible head without body
padding, with 12px between the card head and the table.

#### Scenario: Deadlines at risk on the team lead page
- GIVEN the frankendesk set and a launchpad object-list card that renders a table with a head
- WHEN the card renders
- THEN the table's head starts at the card's border and its first column text 14px in
