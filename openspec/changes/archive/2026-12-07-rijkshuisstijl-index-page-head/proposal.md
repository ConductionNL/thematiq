# The list pages' head and table card in the Rijkshuisstijl set

## Why
Board `rijkshuisstijl/DqKamervragen` writes the list page's title as the source's page title (30px
bold lintblauw at 1.25) with the 16px description close under it, and draws the table's card
square. Measured on the ministry demo (workspace-demo run 47335266243): the title is 28px in the
ink, the description 15px and 13px below, the card has 12px corners.

## What changes
- `css/token-overrides/rijkshuisstijl.css` section 12: `CnPageHeader` title and description, and
  `CnIndexPage`'s table card square.
- Only the rijkshuisstijl set loads the file: KvK, Zuiddrecht, La Frankendesk and the default do not
  change. nextcloud-vue and dossiq do not change.
