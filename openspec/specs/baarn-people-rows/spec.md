# baarn-people-rows Specification

## Purpose
The baarn set draws the launchpad people lists (Birthdays, New colleagues) on its own 1.5 line height, as board LpToday.

## Requirements

### Requirement: Baarn sets the people lists' rows on its 1.5 line
The baarn set MUST draw a launchpad people list's name and sub lines on a 1.5 line height; no other set may change them.

#### Scenario: Birthdays on LpToday
@e2e exclude covered by tests/vitest/baarnPeopleRows.spec.js::sets the name line on a 1.5 line height (vitest), and the sub line test beside it: the baarn stylesheet declares line-height 1.5 on both lines, scoped to launchpad; the 22.5px and 19.5px are that 1.5 times the component's 15px and 13px and need the rendered Birthdays card, which no stable e2e page gives
- GIVEN the baarn set and the Birthdays card
- THEN Sanne de Vries's name line is 22.5px high and "Public services" 19.5px

#### Scenario: Another set
@e2e exclude covered by tests/vitest/baarnPeopleRows.spec.js::leaves the %s set on the component line height (vitest): zuiddrecht, kvk and rijkshuisstijl declare no line-height on either people-list class
- GIVEN the zuiddrecht set
- THEN the people list's lines keep the component's line height
