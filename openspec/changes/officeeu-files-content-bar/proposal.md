# officeeu: the Files filters and view toggle as the board draws them

## Why

Board officeeu/FilesList draws the content bar's filters (Type, Gewijzigd,
Mensen) and the list/grid toggle as 36px outlined controls with 8px corners,
and a filter with a choice made on the blue tint. Live, Nextcloud 34 draws
them as borderless tertiary buttons that do not read as controls.

## What changes

- css/token-overrides/officeeu.css styles the Files filter buttons
  (`[data-test-id='files-list-filters'] .button-vue`) and the view toggle
  (`.files-list__header-grid-button`): 36px high, a 1px field-coloured edge,
  8px corners, 13px in 500 on the page ground; an open filter takes the
  blue tint. The view toggle is a bare icon button (the newer FilesTable board). Scoped to the Files app, set data only, no code path.

## Gaps (Nextcloud core markup, not reachable with a set option)

- The 'Sorteren: naam' button: Nextcloud 34 sorts from the list header only,
  so the sort stays there (its labels are already styled to the board).
- The board's two-segment list/grid toggle: Nextcloud draws one button that
  switches between the two, so it is styled as one outlined square.
- The 'Gedeeld met je team' badge and the folder summary line.

## Decision (Ruben, 26 Dec 2026)

A render check on Nextcloud 35 showed it sets no pressed state on a filter with a choice made; it shows a chip under the bar instead. The spec follows the platform and the newer board: the chip marks the chosen filter (no tint on the button, no script), and the view toggle has no edge.
