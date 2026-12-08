## ADDED Requirements

### Requirement: The kvk pinned app names read in the body ink with titles on
With the kvk set and top bar titles on, the name of a pinned app that is not the open app MUST be drawn in the
set's body ink (#343434), not in the header colour.

#### Scenario: Dossiq open, titles on
- GIVEN the kvk set with top bar titles on, on a Dossiq page with Intranet, Dossiq, Pipelinq, Agenda and Mail pinned
- WHEN the top bar is drawn
- THEN the names Intranet, Pipelinq, Agenda and Mail MUST be #343434
- AND the name Dossiq MUST stay petrol

#### Scenario: Another set
- GIVEN the zuiddrecht set
- THEN the pin names MUST be drawn as before
