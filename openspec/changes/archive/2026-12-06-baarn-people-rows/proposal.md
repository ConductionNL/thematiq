# Baarn: the people lists' rows on the set's line height

## Why
Board LpToday (ds=baarn) draws the New colleagues and Birthdays rows on the set's 1.5 line: the name 22.5px and the line under it 19.5px high, so a Birthdays row is 64px and a New colleagues row 69px. nextcloud-vue's people list sets no line height and drew them on `normal` (18px and 15px): rows 56px and 65px (measured live 5 Dec 2026 on zuiddrecht style=baarn). With ds=zuiddrecht the board itself draws `normal`, so this is baarn's own.

## What changes
baarn.css section 10, launchpad only: `line-height: 1.5` on the people list's name and sub lines. Other sets untouched.
