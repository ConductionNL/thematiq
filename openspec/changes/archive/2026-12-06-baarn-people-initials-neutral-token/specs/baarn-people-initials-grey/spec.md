# Delta

## MODIFIED Requirements

### Requirement: Baarn draws neutral people initials in the light grey with the ink
The baarn set MUST define `--cn-people-initials-neutral-bg` as the light grey and `--cn-people-initials-neutral-fg`
as the ink on the launchpad app, and MUST NOT override the initials colours of a people widget that does not read them.

#### Scenario: An opted-in placement turns grey
- GIVEN the baarn set and a people placement whose initials read `var(--cn-people-initials-neutral-bg, var(--color-background-dark))`
- WHEN the list is drawn
- THEN its initials are #F0F1F3 with the ink

#### Scenario: A placement with its own colours keeps them
- GIVEN the baarn set and the LpDepartment "Colleagues" placement
- WHEN the list is drawn
- THEN its initials keep the placement's light blue with the blue
