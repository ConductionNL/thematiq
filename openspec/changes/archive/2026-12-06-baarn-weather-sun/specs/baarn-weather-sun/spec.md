## ADDED Requirements

### Requirement: Baarn draws the weather card's condition icon in the board's amber
The baarn set MUST colour launchpad's weather condition icon #E0A030 through `--lp-weather-icon-color`; it MUST NOT change the set's warning colour, and no other set may change the icon.

#### Scenario: Weather on LpToday
- GIVEN the baarn set and the weather placement with `layout: row`
- THEN the condition icon is drawn in #E0A030
- AND baarn's `--color-warning` stays #7A4F00
