# Zuiddrecht and Baarn: square surfaces

## Why
Ruben, 5 Dec 2026: square corners in every demo style (cards, panels, containers, tab panels), overriding boards that
draw rounded cards. The zuiddrecht set draws 12px cards (`--nldesign-border-radius-large`, the navigation card) and the
library's surface tokens fall back to Nextcloud's radii. Baarn's tokens are 0 already, but the library's own surface
tokens (`--cn-surface-radius` and friends) and Nextcloud's `--border-radius-container` were never named, so cards
outside Dossiq (thematiq#2949 squared Dossiq only) could still draw rounded.

## What changes
In `css/token-overrides/zuiddrecht.css` and `css/token-overrides/baarn.css` only (no other set loads them), a `body`
block as frankendesk's (thematiq#2952): `--cn-surface-radius`, `--cn-tab-radius`, `--cn-widget-radius`,
`--cn-detail-header-card-radius`, `--cn-board-card-radius`, `--nldesign-nc-border-radius-container` 0, and Nextcloud's
`--border-radius-large` and `--border-radius-container` 0 !important. Zuiddrecht's navigation card radius goes 12px to 0.
Buttons and fields keep `--border-radius-element`; dialogs keep `--border-radius-container-large`; pills, counters and
avatars keep their round radius.
