---
kind: code
---

## Why

Ruben, 3 December 2026 (screenshot of the KvK header): the written "+ Nieuwe zaak" button becomes a
"+" button that opens a menu with more than the case: e-mail, document, appointment, contact. The
top bar already has a create menu (js/header-create.js, Quick add), but it can only list the Files
template creators and Nextcloud's navigation actions; a set cannot name what it offers.

## What changes

- Generic: the `app_menu` block (a token set's, or the administrator's `app_menu_config`) takes
  `create_items`, a list of the create menu's entries in order. An entry is the open app's own create
  action (`{"own": true}`: clicks the app's own create button, named by its text), a Files kind
  (`{"kind": "document"}`: makes the file and opens it, as the Create row does), or a page on this
  server (`{"href": "/apps/mail/", "app": "mail"}`). Each carries a label (text or `{language: text}`)
  and optionally a 24px SVG path and stroke width. An entry whose target is missing on a page is left
  out. Without `create_items` the menu lists what it lists today, so every other set is unchanged.
- Cleaned server side (lib/Service/AppMenuCreateItems.php): local paths only, path data only, at most 12.
- KVK (token-sets.json, css/token-overrides/kvk.css): the button is the shared unlabelled "+" drawn as a
  magenta 40px square with 4px corners, and the set ships five entries: the app's own action ("Nieuwe
  zaak" in Dossiq, "Nieuw contactmoment" in Pipelinq), Nieuwe e-mail, Nieuw document, Nieuwe afspraak,
  Nieuw contact. Still only on pages of an app with its own create button (`--thematiq-quick-add-own-only`).

nextcloud-vue has no header component for this (its Cn*Create components are in-app widgets); the
top bar is thematiq's, so the menu stays thematiq's js/header-create.js.
