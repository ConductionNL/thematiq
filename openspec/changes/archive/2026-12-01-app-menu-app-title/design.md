# Design

`AppMenuService::apps()` picks `title` per language with `CopyValues::pick`, as `description`; an empty or overlong
title is left out. The script reads it from `menu.groups`:

- `collect()` sets a tile's `.app-item__label` (and its `title` attribute, when the tile has one) to the configured
  name before the tooltip and icon-only handling read the label, so every later step sees the configured name.
- `resolvePin()` names a pinned Nextcloud app by `configuredTitle(menu, key)` before falling back to `core/apps`.

Considered: renaming the navigation entry server-side (`INavigationManager`). Rejected: it would change the name in
every place Nextcloud lists the app, for every set, and needs a hook per app; the menu and the top bar are where the
set's chrome draws app names.
