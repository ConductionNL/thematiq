# Conduction 2026: one naming and one menu with OpenProject

## Why

Gina (designer) put Nextcloud and OpenProject side by side in the Conduction 2026 set (`conduction-new`) and found that the two named and drew the same things differently:

- Nextcloud called the start page "Today" ("Vandaag") in the top bar and the apps menu, while the page itself and OpenProject beside it say Launchpad.
- The case app was called Dossiq, while the other entries name what a person finds there (Mail, Files, Projects).
- OpenProject's entry was called by its product name in Nextcloud and "Projects" in OpenProject's own bar.
- The app grid button drew a cluster of hexagons in Nextcloud and the nine blocks in OpenProject.
- The rows of an app's navigation were 15 px at 500, the open one 700, in cobalt-700; OpenProject's menu reads 15 px regular in cobalt-900 for every row.

## What changes

Shared, token or config driven (every set can use it):

- The workplace brand block shows the name the set gives the open app in `app_titles` before Nextcloud's navigation name, for every set, so the block says what the app's pin and tile say.
- A configured app icon (`app_icons`) also reaches a tile whose icon Nextcloud paints as a mask (`.app-icon__img`, Nextcloud 35.0.4).
- A token `--thematiq-nav-label-uniform: 1` gives every row of an app's navigation one label: `--thematiq-nav-font-size`, `--thematiq-nav-font-weight`, the set's navigation colour, the open row and the rows an app draws itself (Files' bold open row, Tasks and Talk inks, a settings button) included. The rule lives in the shared nldesign element overrides.

`conduction-new` only (its manifest entry and tokens, true brand):

- `app_titles`: no title for `launchpad` (it keeps "Launchpad"), `dossiq` "Zaken" / "Cases", `integration_openproject` "Projecten" / "Projects".
- `app_icons`: `launchpad` gets the cluster of hexagons; the grid button keeps the shared nine blocks (the set's override of the grid icon is removed).
- Navigation tokens: weight 400, active weight 400, rail weight 400, navigation colour cobalt-900, `--thematiq-nav-label-uniform: 1`.

conduction-new stays directly on NL Design (no Cunningham), as Ruben decided.

## Impact

- `js/header-brand.js`, `js/app-menu.js`, `css/systems/nldesign/element-overrides.css`, `css/token-overrides/conduction-new.css` (one rule removed, tokens changed), `css/tokens/conduction-new.css` (one token), the generated dark file, `token-sets.json` and `token-sets.compiled.php`, the conduction-new reference docs and shell catalogue.
- Reverses thematiq#3743 for conduction-new ("Vandaag" on the launchpad pin), and departs from the conduction Header board (hexagon grid button) and Sidebar board (500/700 labels). Boards are the UI canon, so the board must follow if Ruben agrees: open question in the hand-back.
- Other sets: unchanged, except that a set with `app_titles` now also sees that name in the brand block.
