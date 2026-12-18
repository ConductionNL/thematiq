# Apps menu horizontal shift per set

## Why
Board kvk/AppMenu opens the menu with its left edge at 151px under an apps button at 274.5px. Measured on a local stack (Nextcloud 34.0.6, thematiq development, kvk set): the panel opened at 199px, 48px right of the board. Nextcloud places the popover 82px left of the button (`skidding: -82` in core's AppMenu, placement bottom-start); the board wants 123px. The other 6px came from the kvk brand block: its 6px end padding and 237px floor put the apps button at 280.5 where the board draws 274.5.

## What changes
- Generic: `css/app-menu.css` moves the menu's wrapper by `--thematiq-app-menu-shift-x` (default `0`, Nextcloud's place). Every set keeps today's place unless it sets the variable.
- kvk: `css/token-overrides/kvk.css` sets the shift to -41px and lets the brand block end at its caption (no end padding, no 237px floor), so the apps button sits at 274.5 and the panel at 151.

## Impact
Only the kvk set moves. Zuiddrecht and the other sets set no shift and keep the brand block as it was.
