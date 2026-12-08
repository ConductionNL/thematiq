# Proposal: the Rijkshuisstijl draws its AppMenu board; the apps menu may carry its own title

## Why
The ministry measurement of 4 Dec 2026 07:56 (workspace-demo run 47293232300, lane RHP) flagged
30 high on board `rijkshuisstijl/AppMenu`: a 720px rounded panel titled "Apps", tiles with the
icon beside the name on a round grey ground, purposes cut off, the systems mixed into the apps.
The board draws an 800px square panel titled "Apps van de werkplek", six square bordered tiles to
a row (outline icon over name over purpose), the systems under their own heading and a footer.
The same report flagged the top bar on every board: pinned links 48px instead of the bar's 72px,
the search field 177px instead of 247px, the bell's count as a dot, a divider the board lacks.

## What changes
- `app_menu` (token set block and the `app_menu_config` override) gains a text key `title`: the
  panel's heading. Without it the heading stays "Apps". Generic, every set and every demo may
  use it.
- `css/token-overrides/rijkshuisstijl.css` section 7d draws the AppMenu board with tokens only;
  section 7c the remaining top-bar parts; the drawn map yields to the set's emblem (no two maps
  since #2857).
- The ministry's words, purposes, icons and footer are menu config in workspace-demo's ministry
  seed, not code.

## Capabilities
- `workplace-layout`: ADDED "The apps menu may carry its own title".
- `rijkshuisstijl-token-set`: ADDED "The set draws the AppMenu board".

## Out of scope
Every other set: kvk, zuiddrecht and frankendesk set no `title` and keep "Apps".
