# Pins that work for every app, six of them, in any order, and the same in OpenProject

## Why

Gina (designer) worked out the top bar pins together with the OpenProject twin plugin (ConductionNL/openproject-thematiq), so a person who works in Nextcloud and OpenProject sees one bar. Four gaps showed up on the way:

1. An app whose navigation entry leads outside `/apps/` (OpenProject, through `integration_openproject`, links to OpenProject's own address) got a key from its place in the menu (`tile-11`). The server does not know that key, so the pin was dropped after a reload, and a saved order shifted when an app was added or removed. Dragging OpenProject onto the bar looked like it worked and was gone on the next page.
2. Five pins were too few for the shared bar, which holds six in OpenProject. Dragging an app onto a full bar showed nothing: only a screen reader heard why.
3. A pin could be dragged off the bar, and moved with Alt and an arrow key, but not dragged along the bar to another place. A pin released beside the last pin was removed.
4. The pins in Nextcloud and the bar in OpenProject were two lists. A person had to set both, and the account button in OpenProject showed another name than Nextcloud.

## What changes

- The key of a tile whose address holds no app id is the id of the Nextcloud navigation entry with that address (`integration_openproject`), so its pin and its place in the order survive a reload.
- At most **6** pins, in the top bar, in the Menu settings, in the additive policy and in the walkthrough copy. While an app is dragged over a full bar, the chip under the pointer says "You can pin up to 6 apps." ("Je kunt maximaal 6 apps vastzetten."), the same text the live region says.
- A pin dragged along the bar follows the pointer and stays where it is released, anywhere on the bar. The order is saved and announced.
- For a person who connected their account in the OpenProject integration, and whose pins the administrator leaves free, the pins and their bar in OpenProject are kept the same through OpenProject's `/api/v3/thematiq_bar`, with that person's own integration token. A change here is sent at once; a change there shows here on the next page and when the person comes back to an open page.
- With the pins, the person's Nextcloud display name goes one way to their bar in OpenProject, so both account buttons name them the same.

## Impact

- Code: `js/app-menu.js`, `js/dialogs/menu-settings-dialog.js`, `lib/Service/AppMenuPins.php`, `AppMenuSettings.php`, `AppMenuListState.php`, `lib/Controller/AppMenuPinsController.php`, a new `lib/Service/AppMenuSharedPins.php`, `appinfo/routes.php` (one route).
- Depends on the OpenProject side: `/api/v3/thematiq_bar` in ConductionNL/openproject-thematiq (change `launchpad-shell-integration`). The contract both sides implement is in `design.md`. Without that endpoint (404) the pins stay local, exactly as today.
- No new table. One new user value `thematiq` / `menu.pinned_shared`.
- Brand neutral: no set file changes. Every set gets six pins and the reorder.
