# Baarn: the people list initials in the board's light grey

## Why
Boards LpToday ("Find a colleague by expertise") and LpDepartment ("Colleagues") with ds=baarn fill each square initials badge in the light grey #F0F1F3 with the ink. Live drew #E8E8E8, the zuiddrecht seed's `--color-background-dark` (compdiff run 47577446071, badge "AB").

## What changes
baarn.css section 12, launchpad only: `--cn-people-list-initials-bg` and `-fg` on `.cn-people-widget` (light grey, ink). Declared on the widget, so it outweighs a placement's cssVars on the wrapper. Other sets untouched.
