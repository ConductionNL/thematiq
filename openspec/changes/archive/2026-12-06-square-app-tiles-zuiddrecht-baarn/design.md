# Design
A token for the corner (the library reads `--cn-app-tile-radius`); a set-scoped rule for the size, because the library
fixes `aspect-ratio: 1 / 1` without a token. The selector starts at `:root #launchpad-app .launchpad-widget` so it
outranks the library's scoped rules and reaches only tiles on a launchpad dashboard (the app menu and other app tiles
keep their shape). On a dashboard that fills the screen the grid item is square already (launchpad workspace.css), so
the tile stays square there.
