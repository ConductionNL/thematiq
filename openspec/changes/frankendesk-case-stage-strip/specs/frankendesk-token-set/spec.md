## ADDED Requirements

### Requirement: The frankendesk case page draws its stage strip as the board
The frankendesk set MUST draw the board-look stages bars 6px high and square, a done step green, the current step in
the link blue and an open step in the line grey, with no gap between steps and 12px right padding per step, and the
step name in 14px weight 500, in the ink for done and current steps and the muted grey for open ones.

#### Scenario: A case at its second step
- GIVEN the frankendesk set and a Dossiq case page in the board look at step 2
- WHEN the stage strip renders
- THEN step 1's bar is green, step 2's blue and the later steps grey, all square
- AND the names of steps 1 and 2 are #161616 weight 500, the later ones #666666
