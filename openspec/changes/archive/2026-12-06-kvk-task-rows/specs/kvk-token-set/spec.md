## ADDED Requirements

### Requirement: The Mijn KVK task rows take the board's measures
The kvk token set MUST give the own area's task rows, badges and buttons the values of board kvk-PtHome.

#### Scenario: Fenna's first task
- GIVEN the kvk set and portaliq with task-rows-measures
- WHEN Fenna opens /mijn
- THEN the badge "Wacht op jou" is 24px high, 13px weight 500, #8a4b00 on #fff3e0
- AND "Document toevoegen" is 44px high with a 2px edge and no underline
