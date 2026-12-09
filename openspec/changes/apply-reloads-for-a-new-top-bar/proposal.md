---
kind: code
---

## Why

Applying a set without a reload swaps its stylesheets only (`2026-10-09-apply-without-reload`). The light layout and the workplace header also come with scripts (`workplace-apps`, the `header-*` scripts and the apps menu's), and the server adds those only when it renders a page. Switching from Conduction 2026 to Nextcloud (Base) left the brand block, Quick add, the pinned app and the name chip on the page without their styles; switching the other way could not draw the bar at all (#2634). The specs still require Apply, Preview, Discard, saving edits as a new theme, deleting the active set and the theming sync after Apply never to reload.

## What Changes

- **The page reloads when the new set changes the top bar's scripts.** Apply, Preview, Discard preview, creating and applying a set, and deleting the active set swap in place as before, unless the new set loads a top-bar script group the page does not have, or drops one it has. Then the page reloads, after the theming offer when there is one, and shows the result after the reload. With unsaved work on the page the admin is told before anything is saved or started, and Cancel leaves the page and the server as they were.
- **Saving edits as a new theme waits for its leftovers.** When the new theme changes the top bar, the page reloads without asking about the edited rows, which the new theme already holds, and only after the values that fit no token set are saved as overrides; their message comes along.
- **The apply dialog says so beforehand.** Its lead ends "This house style has a different top bar, so the page reloads to show it."
- **The manifest names the scripts.** `GET /settings/tokenset-stylesheets/{tokenSetId}` carries `topBarScripts`: the groups of top-bar scripts the server adds together, named from the services that add them, and whether a page with the set loads each group. The admin panel compares those with the scripts on its page and keeps no list of its own.
- The manifest endpoint's requirement also names `layout`, which the manifest has carried since the layout options.

**Out of scope:** the Layout panel's live toggle of the light layout or the workplace header, which has the same cause; and two sets that both have the workplace top bar, which still keep the first set's apps menu sections until a reload.
