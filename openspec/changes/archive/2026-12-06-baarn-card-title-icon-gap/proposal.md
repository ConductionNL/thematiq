# Baarn: a launchpad card's own title icon sits 8px before the title

## Why
Board LpToday "Birthdays" (`&ds=baarn`) puts the 18px title glyph 8px before the title (titleInsetLeft 45). Live, the
Nextcloud dashboard chrome's 16px header gap plus the icon's own 8px end margin put the title 24px after it (compdiff
run 47613257028: titleInsetLeft 61 vs 45).

## What changes
In `css/token-overrides/baarn.css` only: a launchpad card header whose first child is the title icon gets an 8px gap,
and that icon no margin. Cards without a title icon, and every other set, keep their look.
