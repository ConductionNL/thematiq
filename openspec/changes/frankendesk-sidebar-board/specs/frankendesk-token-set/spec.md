## ADDED Requirements

### Requirement: The set draws navigation entries and captions as board Sidebar
The `frankendesk` override layer MUST place a navigation entry's words 44px in (12px inset, 20px
icon, 12px gap), MUST draw the current entry in 700 with a 2px rail in the link colour at its start
and MUST draw group captions in 700. Other sets MUST NOT change.

#### Scenario: The current entry
- GIVEN the frankendesk demo with the frankendesk set
- WHEN Dossiq renders with "Mijn zaken" current
- THEN its words MUST be 700, 44px from the entry's start
- AND a 2px rail in the link colour MUST run along its start

#### Scenario: A group caption
- GIVEN a navigation caption such as "Relaties"
- THEN it MUST be 12px uppercase in 700
