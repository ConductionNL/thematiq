# The data tables in the Rijkshuisstijl set

## Why
Boards `rijkshuisstijl/LpTeamLead` ("Termijnen in gevaar") and `rijkshuisstijl/DqKamervragen` draw the
source's table: the head 16px bold in the ink on the white ground with a 2px cool-grey rule under it,
each cell 16px regular at 24px, padded 12px, with a 1px cool-grey rule under each row. Measured on
the ministry demo (workspace-demo run 47335266243), `CnDataTable` draws its head 14px semibold grey on
a light fill without a rule and its cells 15px at 1.2 without a rule: compdiff flags head size,
weight, line height, colour, fill and rule, and cell size, line height and rule on both boards.

## What changes
- `css/token-overrides/rijkshuisstijl.css` section 11: `.cn-data-table` head and body cells as the
  board's `.r-th` / `.r-td`; body cells regular except the row's title column.
- Only the rijkshuisstijl set loads the file: KvK, Zuiddrecht, La Frankendesk and the default do not
  change. nextcloud-vue does not change.
