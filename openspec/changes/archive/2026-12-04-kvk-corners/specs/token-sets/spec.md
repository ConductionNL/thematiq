## ADDED Requirements

### Requirement: The KVK Set Draws The Corners Of Its Boards
With the KVK set active, the corners MUST be the ones the kvk boards draw: controls 4px; Nextcloud's
container radii, dialogs, the board look's cards 8px; dashboard widgets, KPI tiles, the detail
header card, navigation entries and the content area square, the content area also flush to the
window. The values MUST live in the set's own override file (`css/token-overrides/kvk.css`) and
MUST be radii only, no colours, so that no other set's corners change.

#### Scenario: The set's override file carries the board corners
@e2e exclude Static file check: tests/vitest/kvkCorners.spec.js reads the sheet
- GIVEN `css/token-overrides/kvk.css`
- WHEN it is read
- THEN `--nldesign-nc-border-radius-container-large` MUST be `8px`
- AND `--cn-board-control-radius` MUST be `4px` and `--cn-board-card-radius` `8px` under `body .cn-look-board`
- AND `--body-container-radius` and `--body-container-margin` MUST be `0px`
- AND `--cn-detail-header-card-radius` and `--cn-kpi-radius` MUST be `0px`
- AND it MUST hold no hex or rgb colour literal

#### Scenario: Other sets keep their corners
@e2e exclude Static file check: tests/vitest/kvkCorners.spec.js reads the shared sheets
- GIVEN the shared sheets (`css/systems/**`, `css/*.css`)
- WHEN they are read
- THEN none of them MUST name `--cn-board-control-radius`, `--cn-kpi-radius` or `--cn-detail-header-card-radius`
