# baarn-people-rows Specification

## Purpose
The baarn set draws the launchpad people lists (Birthdays, New colleagues) on its own 1.5 line height, as board LpToday.

## Requirements

### Requirement: Baarn sets the people lists' rows on its 1.5 line
The baarn set MUST draw a launchpad people list's name and sub lines on a 1.5 line height; no other set may change them.

#### Scenario: Birthdays on LpToday
@e2e exclude covered by tests/vitest/baarnPeopleRows.spec.js::sets the name line on a 1.5 line height and tests/vitest/baarnPeopleRows.spec.js::sets the sub line on a 1.5 line height (vitest: baarn declares line-height 1.5 for the name and sub lines, which is 22.5px at 15px and 19.5px at 13px; the pixel heights need a rendered Launchpad page)
- GIVEN the baarn set and the Birthdays card
- THEN Sanne de Vries's name line is 22.5px high and "Public services" 19.5px

#### Scenario: Another set
@e2e exclude covered by tests/vitest/baarnPeopleRows.spec.js::leaves the %s set on the component line height (vitest: zuiddrecht, kvk and rijkshuisstijl declare no line-height for the people list)
- GIVEN the zuiddrecht set
- THEN the people list's lines keep the component's line height
