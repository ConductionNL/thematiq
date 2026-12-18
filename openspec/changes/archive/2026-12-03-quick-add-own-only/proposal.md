---
kind: code
---

## Why

Board kvk/LpStart draws the top bar on the start page (Launchpad) without a create button: the search field
takes the room (about 357px, ending 16px before the bell). Live draws the written button "Nieuw maken" there,
the menu's title, because the start page has no create button of its own, and the field is about 197px. On
Dossiq the same board family draws "Nieuwe zaak", the app's own create button.

## What changes

A generic per-set option, read by js/header-create.js: `--thematiq-quick-add-own-only: 1` hides the bar's
create button while the open app has no create button of its own (`#app-navigation-vue .app-navigation-new`),
and shows it again when the app draws one. Default off: every set keeps the button on every page as before.
The kvk set turns it on in css/token-overrides/kvk.css. The search field already sits in the bar's flow with
the kvk set, so it takes the freed room.
