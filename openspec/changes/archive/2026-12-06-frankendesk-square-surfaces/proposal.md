# La Frankendesk: square surfaces

## Why
Ruben, 5 Dec 2026: square corners in every demo style. compdiff frankendesk 20261205-0955 (DqCase live) still draws
the "Wat nu?" card with rounded corners and a rounded left accent; the library reads `--cn-surface-radius` and falls
back to Nextcloud's `--border-radius-large`, which the La Suite bridge leaves at Nextcloud's value, and many library
cards read `--border-radius-large` or `--border-radius-container` directly.

## What changes
In `css/token-overrides/frankendesk.css` only (no other set loads it), a `body` block sets the library surface tokens
(`--cn-surface-radius`, `--cn-tab-radius`, `--cn-widget-radius`, `--cn-detail-header-card-radius`,
`--cn-board-card-radius`, `--nldesign-nc-border-radius-container`) and Nextcloud's `--border-radius-large` and
`--border-radius-container` to 0. Buttons and fields keep `--border-radius-element`; dialogs keep
`--border-radius-container-large`. Pills and avatars keep their own round radius.
