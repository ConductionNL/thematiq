# Proposal: the create button stands directly right of the search

## Why
Ruben's rule of 4 December 2026 for every live demo themed by thematiq, in every token set: the
Nextcloud top bar is one bar. The logo, the organisation and the app name sit at its left, and the
create button ([+], "Nieuw", "+ Nieuwe nota") sits directly to the right of the search field.

In the workplace bar the create button was inserted before the bell, while the search was centred
over the bar with an absolute position (DqHeader). Under zuiddrecht, zuidwaard and conduction-new
that left the button at the far end beside the bell, and on Nextcloud 35, where the search moved
into its own `.header-center` column, in another column than the field in every set. Only kvk
and the hairline bar (frankendesk) drew the pair, and only on Nextcloud 34.

## What changes
- `js/header-create.js` puts the button directly after Nextcloud's search (`.unified-search-menu`,
  or the `#unified-search` placeholder before it mounts), in whichever column holds it, and puts it
  back there when Nextcloud re-renders or mounts the search later. A bar without a search keeps
  the button before the bell.
- `css/header-workplace.css`: a search followed by the create button leaves the absolute centre for
  the flow of the bar; the pair is centred between the bar's start and the bell, 8px apart. The bar
  says `flex-wrap: nowrap`. Sets that place the pair themselves (kvk, the hairline bar) keep their
  more specific rules; `css/header-hairline.css` keeps its own end rhythm (no auto margin after
  the button).

## Capabilities
- `workplace-quick-add`: ADDED "The create button stands directly right of the search".

## Out of scope
The header of a set without the workplace header (rijkshuisstijl, baarn and the other sets that
name no `header_style`) is Nextcloud's own bar, in which thematiq draws no create button. The
rijkshuisstijl "caption" header with the brand in a row above the navigation is drawn by the
design-system boards (ConductionNL/design-system `headerStyle: caption`), not by thematiq.
