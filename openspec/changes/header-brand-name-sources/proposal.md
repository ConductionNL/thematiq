---
kind: code
---

## Why

Boards kvk/LpStart and kvk/LpTeamLead name the start page app "Intranet" in the top bar's brand block
(under "Kamer van Koophandel"), the title the apps menu gives it; board kvk/Dashboard names the dashboard
page "Dashboard". js/header-brand.js always shows Nextcloud's navigation name ("Launchpad"), and no app
can name the page it shows.

## What changes

- Generic, js/header-brand.js: a set that puts `--thematiq-brand-name: menu` on the brand host gets, in
  this order,
  1. the page's own name: `data-page-name` on the root element, which an app sets for the page it shows
     and removes when it leaves it (LaunchPad: a dashboard opened by its address), followed while the page
     lives, so a single page app can rename;
  2. the title thematiq's apps menu state gives the open app (`app-menu` groups[].apps[].title);
  3. Nextcloud's navigation name.
  Every other set keeps Nextcloud's navigation name and ignores the page's name.
- KVK (css/token-overrides/kvk.css): sets `--thematiq-brand-name: menu`, so the start page app reads
  "Intranet" as in the menu and the pins.

Default unchanged: no other set names the property, so LaunchPad publishing `data-page-name` changes
nothing for them. Zuiddrecht and La Frankendesk untouched.
