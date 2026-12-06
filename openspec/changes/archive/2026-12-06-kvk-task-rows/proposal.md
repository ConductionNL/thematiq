# The Mijn KVK task rows take the board's measures

## Why
Board kvk-PtHome's "Wat moet je regelen" panel, its badges and its buttons differ from live (compdiff run 47617384011: badge 19 vs 24 high, 700 vs 500, black text; buttons 1px edge, underlined; panel padding 24 vs 20).

## What changes
The kvk set sets the new portaliq tokens of `task-rows-measures` (portaliq #3820): panel 20/24, rows 18 (first 4), divider #efefef, date tile 104x64, title 17/500, text 15/300/1.5, meta 14/300 #757575, badges 4/10 13/16 500 in their tone colours, task button 44, and the plain button face (2px, 500, no underline).

## Impact
Only the kvk set changes.
