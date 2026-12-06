# Baarn: no rule under the Team files header, as board LpDepartment

## Why
compdiff (workspace-demo run 47543688296, zuiddrecht style=baarn) flags Team files on LpDepartment: the first file sits 6.5px lower than on the board (gap below title 28 vs 21.5). Launchpad's board look draws a hairline under the header of every files card, and the header leaves 4px more room than the board's 8px gap. The board draws no rule there: the first file's own top rule is the only line.

## What changes
The baarn set (launchpad only) drops the header rule of a card that holds a compact files list and pulls the list 4px up. No other set changes; launchpad keeps its list-head rule for every other set.
