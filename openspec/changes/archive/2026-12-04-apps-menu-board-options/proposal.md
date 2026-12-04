# The apps menu's sections and footer as set options

## Why
Board kvk/AppMenu draws every app as a card with a one-line purpose, the external systems always open under their
own heading ("KVK-systemen", "opent in een nieuw tabblad"), the drag hint beside the "Apps" title, and a footer with
"Appmenu instellen" and a count ("11 apps, 4 systemen"). The menu folds the external apps behind "More", names the
section "External apps", puts both hints in the footer and has no count. Zuiddrecht's board wants today's menu.

## What changes
- A token set's `app_menu` block (and the administrator's `app_menu_config`) MAY carry five more keys, all off by
  default so every other set keeps today's menu:
  - `external_title` (text): the external section's heading instead of "External apps".
  - `external_open` (true/false): the external apps leave the fold and always sit in their own section, under the
    heading, after the apps; the fold then counts the apps only.
  - `hint_place` ("title"): the drag hint (the block's `hint`, else the built-in drag hint) sits beside the title;
    the keyboard hint stays for assistive technology; the footer carries no hints.
  - `settings_label` (text): the footer's menu settings button label.
  - `count` (text with `{apps}` and `{systems}`): a count of the shown apps and external apps at the footer's end.
- The kvk set ships an `app_menu` block: the board's eleven apps with their purpose lines, in the board's order, and
  the five keys above. kvk.css draws the footer button as a link with a chevron and keeps the icons orange on the
  work apps.
- Generic, named by what it does; no change for sets without the keys (zuiddrecht, baarn, frankendesk).
