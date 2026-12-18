# Proposal: an app in the apps menu may carry its own icon

## Why
Board kvk/AppMenu draws every app tile with a 28px outline glyph (a 1.6px stroke, the set's highlight colour). Live,
each tile masks the app's own icon, which for Nextcloud's apps is a filled shape (the Files folder, the Calendar
page), so the menu reads heavier than the board. Nothing lets a set or an administrator choose the glyph an app shows.

## What changes
An `app_menu` block (a set's manifest, or the administrator's `app_menu_config`) accepts `app_icons`: per app id a
24px SVG `path` and an optional `stroke` width (0.5 to 4). With a stroke the path is drawn as an outline, without one
it is filled. The apps menu tile and the top bar pin mask that glyph instead of the app's own icon, in the colour the
set already gives them. `app_icons` merges app by app across the set and the override, so an administrator's
`groups` (which replace the set's groups whole) never drop the set's icons.

## Impact
`lib/Service/AppMenuAppIcons.php` (new, cleans the map), `lib/Service/AppMenuService.php` (`appIcons` in the page
state), `js/app-menu.js` (tile and pin mask). Only path data passes (the SVG path alphabet), so nothing becomes
markup. Only the kvk set ships icons (the board's eleven glyphs); every other set, Zuiddrecht and La Frankendesk
included, is unchanged. Generic: any organisation gives its apps the glyphs of its own icon set.
