## ADDED Requirements

### Requirement: The zuiddrecht set draws an app tile as its launcher tiles
The zuiddrecht set MUST draw an app tile on a launchpad dashboard with square corners and filling its grid cell, as a launcher
tile in the same row.

#### Scenario: The department page's team tiles
- GIVEN the zuiddrecht set and a department dashboard with launcher tiles and app tiles in one row of 1 by 2 cells
- WHEN the dashboard renders
- THEN every tile in the row has the same width and height
- AND every tile has radius 0
