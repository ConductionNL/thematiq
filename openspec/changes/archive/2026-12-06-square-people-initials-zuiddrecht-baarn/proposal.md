# Zuiddrecht and Baarn: a people list's initials and status marks are square

## Why
Board LpDepartment "Collega's" (zuiddrecht and `&ds=baarn`) draws each colleague with a square 34px initials badge and
a square status mark; LpToday's people rows do the same. The library (`CnPeopleWidget`) draws both round (50%), with no
token for the corner. Ruben (5 Dec 2026): square corners in every demo style.

## What changes
In `css/token-overrides/zuiddrecht.css` and `css/token-overrides/baarn.css` only: `.cn-people-widget__list-initials` and
`.cn-people-widget__status--dot::before` get radius 0. No other set changes. The list's configuration (initials, no
search, role and status) is launchpad's zuiddrecht seed.
