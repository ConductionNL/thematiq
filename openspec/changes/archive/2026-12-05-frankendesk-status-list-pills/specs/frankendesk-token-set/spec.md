## ADDED Requirements

### Requirement: The frankendesk record-list status pill is the board's small pill
The frankendesk set MUST draw a status badge inside a `.cn-status-list` at 12px, weight 500, padding 2px 10px, radius
9px and a normal line height, with the purple tone in the set's soft blue and link blue.

#### Scenario: A case in progress on the start page
- GIVEN the frankendesk set and launchpad's "Mijn zaken" card listing a case with a purple status
- WHEN the card renders
- THEN the pill is 18px tall, 12px 500 text in #000091 on #e3e3fd
