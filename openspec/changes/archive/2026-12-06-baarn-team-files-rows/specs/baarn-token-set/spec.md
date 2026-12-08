## ADDED Requirements

### Requirement: Baarn draws the compact files list as board LpDepartment

The baarn set MUST draw the names of a compact files list on a launchpad page in `--baarn-color-ink` and MUST set `--cn-files-row-padding-block: 12px` on it; no other set may set that variable.

#### Scenario: Team files
- GIVEN the baarn set and a launchpad page with a compact files list
- THEN each file name is rgb(51, 51, 51) and each row has 12px above and below its text
