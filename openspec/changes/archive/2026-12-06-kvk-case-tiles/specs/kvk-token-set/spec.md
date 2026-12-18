## ADDED Requirements

### Requirement: The Mijn KVK case tiles take the board's measures
The kvk token set MUST give case tiles the values of board kvk-PtHome.

#### Scenario: Fenna's case tiles
- GIVEN the kvk set and a cases block with `display` "tile"
- WHEN Fenna opens /mijn
- THEN the tiles stand 20px apart, each at least 196px high with padding 20
- AND a done step segment is #1e6b34 and her turn's segment #aa418c
