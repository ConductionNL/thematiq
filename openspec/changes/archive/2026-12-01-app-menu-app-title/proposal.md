# Proposal: an app in the apps menu may carry a configured name

## Why
Board kvk/Header pins "Intranet" in the top bar and board kvk/AppMenu draws tiles "Intranet" and "Thema". Those are
launchpad and thematiq, whose own navigation names are "Launchpad" and "Thematiq". Nothing lets a set or an
administrator name an app the way the organisation calls it, so the KvK story cannot match its boards.

## What changes
An app of an `app_menu` group (a set's manifest block, or the administrator's `app_menu_config`) accepts an optional
`title`, a text with the same rules as its `description`. When it resolves, the apps menu shows it on the app's tile
and the top bar on the app's pin, instead of the app's own name. Without it nothing changes.

## Impact
`lib/Service/AppMenuService.php` (the title passes into the page state) and `js/app-menu.js` (tile label and pin
name). No set ships a title, so every menu is unchanged until a set or an administrator configures one. Generic: any
organisation names its apps.
