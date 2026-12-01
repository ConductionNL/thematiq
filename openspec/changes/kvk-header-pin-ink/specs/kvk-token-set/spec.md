## ADDED Requirements

### Requirement: The kvk pinned apps read in the body ink
With the kvk set, a pinned app in the top bar that is not the open app MUST be drawn in the set's body
ink (#343434, 400), and the bar's end MUST space its parts as board kvk/Header does.

#### Scenario: Dossiq open, four other pins
- GIVEN the kvk set on a Dossiq page with Intranet, Dossiq, Pipelinq, Agenda and Mail pinned
- WHEN the top bar is drawn
- THEN Intranet, Pipelinq, Agenda and Mail MUST be #343434
- AND Dossiq MUST stay petrol on the light petrol with the magenta foot line

#### Scenario: The bar's end
- GIVEN the kvk set with the written create button
- THEN the create button, the bell, contacts and the person MUST be 4px apart (8px after the create button)
- AND the search field MUST end 16px before the create button

#### Scenario: Another set
- GIVEN the zuiddrecht set
- THEN the pins and the bar's end MUST be drawn as before
