## ADDED Requirements

### Requirement: Baarn sizes the compact files list's icon box to its icon

The baarn set MUST size the icon box of each row of a compact files list on a launchpad page to 18px by 18px; no other set may change it.

#### Scenario: Team files on LpDepartment
- GIVEN the baarn set and a launchpad page with a compact files list
- THEN each row's icon starts at the card's content edge (19px from the card's outer edge)
- AND each row is 46px high (12px, a 21px line, 12px and the 1px rule)
