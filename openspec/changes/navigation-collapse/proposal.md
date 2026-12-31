# A person collapses the app navigation to icons

## Why

In the OpenProject twin, Gina (designer) gave the side menu a button that collapses it to a column of icons (board openproject/OpProjectOverview, "Collapse the project menu"). Someone who moves between OpenProject and Nextcloud expects the same in every Nextcloud app. Today only an app can fold its own navigation (the rail of REQ-TQSS-004, for example Mail while a conversation is open), and that rail unfolds under the pointer. A person cannot choose to keep the navigation narrow.

## What changes

- With a workplace header style (`workplace`, `hairline` or `dark`), every app that draws Nextcloud's own navigation (NcAppNavigation, `#app-navigation-vue`) gets one small button on the edge of its navigation, from 1024 px wide.
- The button collapses the navigation to a 68 px column of icons and opens it again ("Collapse menu" / "Menu inklappen", "Expand menu" / "Menu uitklappen").
- The choice holds for every app and every set, and is kept per browser. It is on the root before the app draws, so a collapsed navigation is never seen open first. Other tabs of the same browser follow.
- In the column, names are hidden from view only (a screen reader reads them) and show as a tooltip; counters stay small at the icon's corner; groups stay apart; an entry without a page of its own that only unfolds others, and the settings at the bottom, open the navigation first.
- Below 1024 px, Nextcloud's own button and panel stay as they are.

## Impact

- New `js/navigation-collapse.js` (a workplace header script), new `css/navigation-collapse.css` (loaded with every workplace header style), two strings in every l10n file.
- `HeaderUserService::HEADER_SCRIPTS`, `LayoutStylesheets::headerStylesheets()`, `js/admin.js` (the live preview loads the layer with the workplace header).
- The page CSS budget (REQ-TQSS-007) grows by the new sheet. Story thematiq#4042 is cutting that budget at the same time: see design.md, open question for Ruben.
- Generic: no set file and no app name in the shared rules. What a single app needs in the column goes in that app's own sheet under `css/workplace-apps/`.
