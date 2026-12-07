# The start page's greeting line and case rows in the Rijkshuisstijl set

## Why
Board `rijkshuisstijl/LpToday` writes the line under "Goedemorgen, Wouter" at 20px regular and draws
the rows of "Mijn nota's in de route" as the source's list: each row 12px top and bottom with a
cool-grey hairline above it. Measured on the ministry demo (workspace-demo run 47335266243), the
greeting's summary line is 16px light and the rows are 6px with a hairline under them: compdiff
flags the subtitle size and weight, the missing separator under the title and the gap below it.

## What changes
- `css/token-overrides/rijkshuisstijl.css` section 9d: launchpad's greeting summary
  (`.lp-title-widget__summary`) 20px regular; in the assigned-cases widget, `CnStatusList` rows
  padded 12px 0 with the set's hairline on top (none under the last), 4px below the card title.
- Only the rijkshuisstijl set loads the file: KvK, Zuiddrecht, La Frankendesk and the default do
  not change. Launchpad and nextcloud-vue do not change.
