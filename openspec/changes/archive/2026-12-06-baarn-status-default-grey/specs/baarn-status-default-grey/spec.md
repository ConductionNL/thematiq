# Delta for baarn-status-default-grey

## ADDED Requirements

### Requirement: Baarn draws the neutral status tag in the light grey
The baarn set MUST fill a non-solid `default` status badge in a launchpad status list in the light grey (#F0F1F3) with
the ink; no other set and no other app may change.

#### Scenario: A new work package on LpToday
- GIVEN the baarn set and a work packages placement that maps "New" to `default`
- THEN the "New" badge is filled #F0F1F3 with ink text
