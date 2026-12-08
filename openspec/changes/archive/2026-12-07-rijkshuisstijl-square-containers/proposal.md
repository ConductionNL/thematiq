# Square corners on every container in the Rijkshuisstijl set

## Why
Ruben (5 Dec 2026): square corners in every demo style; every card, panel, container and tab panel
has radius 0, buttons and fields keep their control radius, dialogs theirs. This overrides boards
that draw rounded cards. On the ministry demo (workspace-demo run 47505260067) the Dossiq case page
still draws the "Wat nu?" card with 12px corners and a rounded coloured left edge, the tab panel at
0 12 12 12, the tabs with rounded tops and the side cards on the board look's 12px card radius.

## What changes
- `css/token-overrides/rijkshuisstijl.css` section 14, inside the content area only:
  - on `.cn-look-board`: `--cn-board-card-radius`, `--cn-tab-radius`, `--cn-surface-radius`,
    `--cn-detail-header-card-radius` 0; Nextcloud's `--border-radius-large`,
    `--border-radius-container` and `--border-radius-container-large` 0.
  - the containers nextcloud-vue's board look draws with a literal radius (next-step card, tab
    panel and its first card, tabs, grouped cards, conversation channel, party tiles, framed list
    table, stacked KPI card, files bulk bar, facts notice, AI approval, stats table, offline status)
    `border-radius: 0`.
- Not touched: buttons, fields, chips, badges, pills, avatars, chat bubbles (`--cn-board-control-radius`,
  `--border-radius-element`), and dialogs and popovers, which nextcloud-vue teleports out of the
  content area.
- Only the rijkshuisstijl set loads the file: KvK, Zuiddrecht, La Frankendesk and the default do not
  change. nextcloud-vue and dossiq do not change.
