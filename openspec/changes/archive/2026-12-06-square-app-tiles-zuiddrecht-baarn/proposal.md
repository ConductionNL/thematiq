# Zuiddrecht and Baarn: app tiles square and full cell; Baarn's text tile in the ink

## Why
Board LpDepartment (zuiddrecht and `&ds=baarn`, workspace-demo run 47516152833) draws seven equal team tiles, 101 by
120 and square. Live, the tiles that open an enabled app (Case system, Files) are the library's app tile
(`CnAppTile`): a square of the cell's short side (101 by 101) with 8px corners (`--cn-app-tile-radius`), so they stood
20px shorter and round beside the square launcher tiles. Ruben (5 Dec 2026): square corners in every demo style.
Baarn's Files tile is `--sc-work-text`, which the baarn set named slate #2D3748 while the board's baarn palette names
#333333 (design-system `--sc-work-text`), so the tile drew another grey than the board.

## What changes
In `css/token-overrides/zuiddrecht.css` and `css/token-overrides/baarn.css` only: `--cn-app-tile-radius: 0px` in the
square-surfaces block, and an app tile on a launchpad widget fills its cell (width and height 100%, no aspect ratio),
as the launcher tiles do. In baarn, `--sc-work-text` becomes `var(--baarn-color-ink)` (#333). No other set changes.
