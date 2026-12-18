# Design

- Shape: `app_icons: {"<appId>": {"path": "<d>", "stroke": 1.6}}`. App ids follow the groups' rule
  (`^[a-z0-9_]{1,64}$`); the path follows the external apps' rule (`^[MmLlHhVvCcSsQqTtAaZz0-9 .,-]+$`), at most
  4000 characters; at most 64 apps. A stroke outside 0.5 to 4 is left out (the path is then filled).
- Merge: per source, `clean(source) + previous`, so the override wins per app and a set's icon survives an
  override that does not name that app. A map, not a field on a group's app, because the KvK demo replaces `groups`
  whole in `app_menu_config` (its seed) and a field there would drop the set's glyphs.
- Drawing: js/app-menu.js builds a `data:image/svg+xml` URL (viewBox 0 0 24 24, black, outlined with round caps
  and joins, or filled) and sets it as `--thematiq-app-icon` on the tile's circle and the pin's icon. The existing
  CSS masks that variable in `currentcolor`, so the colour stays the set's (kvk: orange on app tiles). No CSS change.
- Not touched: the external apps (they already take a path and a stroke), the menu settings dialog's preview (it
  keeps the app's own icon).
