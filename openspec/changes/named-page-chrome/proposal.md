---
kind: code
---

## Why

Board kvk/Dashboard draws the top bar of a dashboard differently from the start page of the same app: the search
field reads "Zoek in alle apps" (the start pages read "Zoek op het intranet") and no pinned app is marked current
(LpStart marks Intranet). Thematiq words the search field per app only, and always marks the open app's pin current,
so a dashboard inherits the start page's words and the Intranet mark.

## What changes

- Generic, search placeholder: a key of `search_placeholders` that starts with `/` names the start of a page's
  address. On a page whose address starts with it (longest key first, without `/index.php` and the web root), its
  words win over the app's. The browser picks the entry, so a single page app that moves between addresses without a
  reload follows. Translated through thematiq's catalogue, as the `*` entry.
- Generic, pinned apps: a set that puts `--thematiq-pin-current-on-named-page: none` on the pin row draws the open
  app's pin as not current on a page that names itself (`data-page-name` on the root element, LaunchPad: a dashboard
  opened by its address). Followed while the page lives.
- KVK: css/token-overrides/kvk.css sets the property; the demo seed adds
  `"/apps/launchpad/dashboards/": "Zoek in alle apps"` to `search_placeholders`.

Defaults unchanged: a map without `/` keys and a set without the property behave as before. Zuiddrecht and
La Frankendesk untouched.
