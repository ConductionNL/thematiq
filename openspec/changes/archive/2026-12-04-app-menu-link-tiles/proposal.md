# App menu: a tile for an app without a navigation entry

## Why
Board kvk/AppMenu draws a Thema tile (thematiq, huisstijl). Thematiq has no navigation entry, so Nextcloud draws no
tile and the groups cannot place one: the only high flag of kvk-AppMenu in report 20261202-0756 ("missing on live:
appmenu: tile Thema").

## What changes
- A grouped app in `app_menu.groups` MAY carry `href`, a path on this server. When Nextcloud draws no tile for that
  app id, the menu adds a tile of its own linking there; its title, description, glyph (`app_icons`) and place come from
  the groups like any tile's.
- The kvk set links thematiq to `/index.php/settings/user/theming` (Appearance and accessibility, where thematiq's
  personal section lives) as "Thema".

Default unchanged: without `href` nothing is added; an app Nextcloud draws a tile for never gets a second one.
