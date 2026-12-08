# baarn-people-rows Specification

## Purpose
The baarn set draws the launchpad people lists (Birthdays, New colleagues) on its own 1.5 line height, as board LpToday.

## Requirements

### Requirement: Baarn sets the people lists' rows on its 1.5 line
The baarn set MUST draw a launchpad people list's name and sub lines on a 1.5 line height; no other set may change them.

#### Scenario: Birthdays on LpToday
- GIVEN the baarn set and the Birthdays card
- THEN Sanne de Vries's name line is 22.5px high and "Public services" 19.5px

#### Scenario: Another set
- GIVEN the zuiddrecht set
- THEN the people list's lines keep the component's line height
