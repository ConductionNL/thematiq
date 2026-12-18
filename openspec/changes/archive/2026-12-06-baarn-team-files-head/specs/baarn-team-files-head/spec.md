## ADDED Requirements

### Requirement: Baarn draws no rule under the header of a compact files card

The baarn set MUST leave out the header rule of a launchpad card that holds a compact files list and MUST place the first file 8px below the header, as board LpDepartment; no other set may change it.

#### Scenario: Team files on LpDepartment
- GIVEN the baarn set and a launchpad page with a compact files list
- THEN no line is drawn between the card title and the first file other than that file's own top rule
- AND the first file's text starts 21.5px below the title
