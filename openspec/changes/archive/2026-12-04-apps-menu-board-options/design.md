# Design

- Keys live in the existing set-level `app_menu` block ({@see AppMenuService}), resolved like `hint` and
  `manage_label` (text in one string or per language, the administrator's override wins key by key). The one switch,
  `external_open`, is read apart: only a JSON boolean is kept.
- `js/app-menu.js`: with `externalOpen` the external entries are split off before the fold is computed, ordered from
  5000 and never folded; the heading shows whenever such entries exist. The count is filled on every arrangement
  (`fill()`, already used for the live region) so hiding an app updates it.
- `hintPlace` only acts with a title label; the title row becomes a flex row through an attribute, so menus without
  the option keep their block title row.
- The count text is the set's own; a set that may show a single app or system writes a text that reads for one too.
- The app names on the board (Intranet for launchpad) are each app's name, configured on the instance (lane KH seed),
  not by the set.
