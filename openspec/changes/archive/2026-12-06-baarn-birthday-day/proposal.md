# Baarn: the birthday day chips as board LpToday

## Why
Board LpToday (ds=baarn) ends each Birthdays row with a square chip: "Today" in the light blue (#E8F2F9) with the deep blue text, the other days in the light grey (#F0F1F3) with the ink. nextcloud-vue#2939 draws the chip round in the primary light and the dark background.

## What changes
baarn.css section 10, launchpad only: the five --cn-people-day-* variables on .cn-people-widget (radius 0, grey/ink, light blue/deep blue). Inert until launchpad carries nextcloud-vue#2939; other sets untouched.
