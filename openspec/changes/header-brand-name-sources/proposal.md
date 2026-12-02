---
kind: code
---

## Why

Boards kvk/LpStart and kvk/LpTeamLead name the start page app "Intranet" in the top bar's brand block
(under "Kamer van Koophandel"), the title the apps menu gives it; board kvk/Dashboard names the dashboard
page "Dashboard". js/header-brand.js always shows Nextcloud's navigation name ("Launchpad"), and no app
can name the page it shows.

## What changes

- Generic, js/header-brand.js: the brand's name is, in this order,
  1. the page's own name: `data-brand-name` on the root element, which any app may set for the page it
     shows and remove when it leaves it (followed while the page lives, so a single page app can rename);
  2. with `--thematiq-brand-name: menu` on the brand host, the title thematiq's apps menu state gives the
     open app (`app-menu` groups[].apps[].title);
  3. Nextcloud's navigation name, as today.
- KVK (css/token-overrides/kvk.css): sets `--thematiq-brand-name: menu`, so the start page app reads
  "Intranet" as in the menu and the pins.

Default unchanged: no other set names the property, and no app sets `data-brand-name` unless it is
configured to (a launchpad follow-up gives a dashboard that option). Zuiddrecht and La Frankendesk untouched.
