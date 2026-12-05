# KVK portal website tokens

## Why

The Mijn KVK portal (portaliq site `mijn-kvk`) is drawn on boards of its own: design-system
kvk/PtHeader, kvk/PtStart and kvk/PtSignIn (#1380). One content column of 1212px with 24px
gutters, square cards, a magenta bar under the tab on screen, a 48/56 rhythm on the hero band.
The kvk set named none of the website vocabulary, so the portal fell back to the 1200px column,
rounded cards and the primary-coloured bar.

## What changes

The kvk set names the website tokens the portal's sheet and `public-bridge.css` read: the page and
header column, square corners, the card line, the current tab's colour, the title size and the
board's rhythm (band room, grid and stack gaps, tile and block padding, the sign-in card's measures).

Only a portal reads this vocabulary; the workplace boards of the kvk set do not change, and no other
set changes.
