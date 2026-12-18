# Design

`AppMenuService::KEYS` gains `external_title`, so `resolveMenu()` returns it as `externalTitle` (picked per language,
set first, then the override, key by key, as the other text keys). `inject()` then moves it onto
`external.title` when the list state carries an external section, and drops the top-level key so the page state keeps
its shape. The script (`js/app-menu.js`) already draws `external.title`; it does not change.

Considered: a menu setting `menu.externalTitle`. Rejected: menu settings are per-person and checked as switches,
choices and lists; a section heading is copy, and the copy keys of the menu already live in `app_menu`.
