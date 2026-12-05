# Baarn: the Team files icon box as board LpDepartment

## Why
compdiff (workspace-demo run 47540859420, zuiddrecht style=baarn) flags Team files on LpDepartment: the first row starts 3px further in (22 vs 19) and the rows are 48px instead of 46px. The compact files list (nextcloud-vue CnFilesWidget) keeps the 24px icon box of the full list around its 18px icon, so the icon sits 3px in and the row is 3px taller than the 21px line.

## What changes
The baarn set (launchpad only) sizes the compact list's icon box to its 18px icon. No other set changes; nextcloud-vue keeps its default.
