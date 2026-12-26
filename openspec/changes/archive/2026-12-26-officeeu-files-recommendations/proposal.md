# officeeu: the Files list leaves out the recommendations strip

## Why

Board officeeu/FilesList draws the Files content as breadcrumb, filter chips
and rows, with nothing between the bar and the list. Live, Nextcloud's
recommendations app adds a strip of recommended files above the rows, which
the board does not draw.

## What changes

- css/token-overrides/officeeu.css hides the Files list header the
  recommendations app registers (`registerFileListHeader` with id
  `recommendations`, rendered by Nextcloud as
  `.files-list__header-recommendations`), scoped to the Files app. Set data
  only, no code path. Other Files list headers stay.

## Not changed

- The recommendations app itself stays installed and enabled; a user on
  another set still sees the strip.
