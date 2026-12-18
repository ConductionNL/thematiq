## ADDED Requirements

### Requirement: Baarn fills the people list initials in the light grey
The baarn set MUST fill a launchpad people list's initials badge in the light grey (#F0F1F3) with the ink, also when the placement sets its own initials colours; no other set may change them.

#### Scenario: Find a colleague on LpToday
- GIVEN the baarn set and a people list placement with `--cn-people-list-initials-bg: var(--color-background-dark)`
- THEN each initials badge is filled #F0F1F3 with ink text
