## MODIFIED Requirements

### Requirement: A token set may give an app its own icon in the apps menu
An `app_menu` block (the set's manifest entry or the administrator's `app_menu_config`) MAY carry `app_icons`, a map
of app id, or of external app key `external-<id>`, to `{path, stroke?}`: `path` 24px SVG path data, `stroke` a width
from 0.5 to 4. The override MUST win app by app and MUST NOT drop the set's icon of an app it does not name. An entry
with an invalid key or with anything but SVG path data in `path` MUST be dropped; a stroke out of range MUST be left
out. A kept icon MUST replace the app's own icon on its tile in the apps menu and on its pin in the top bar, drawn as
an outline at the stroke width or filled without one, in the colour the set gives that icon. This MUST also hold on a
tile whose icon Nextcloud paints as a mask (`.app-icon__img`, Nextcloud 35.0.4), by setting its `--app-icon-url`.
Without `app_icons` every app MUST keep its own icon.

#### Scenario: KvK draws the board's outline glyphs for its external systems
@e2e exclude covered by tests/vitest/appMenuAppIcons.spec.js::'draws a configured path on an external app’s tile in place of its own icon' and 'the kvk set gives the UBO register the board outline of two people at stroke 1.6' (vitest)
- GIVEN the token set `kvk`, whose `app_icons` give `external-ubo-register` the board's two-person outline at 1.6
- AND an external app `ubo-register` with the library icon `key`
- WHEN the apps menu opens
- THEN the UBO-register tile MUST draw the outline at stroke 1.6, not the key
- AND an external app without a configured glyph MUST keep its own icon

#### Scenario: A tile Nextcloud paints as a mask
@e2e exclude covered by tests/vitest/appMenuAppIcons.spec.js::'paints the mask Nextcloud 35.0.4 draws on a tile, and leaves an app without a glyph' (vitest)
- GIVEN a set whose `app_icons` give `launchpad` a path, on Nextcloud 35.0.4 whose tiles draw `.app-icon__img`
- WHEN the apps menu opens
- THEN the Launchpad tile's `--app-icon-url` MUST carry that path
- AND a tile of an app without a configured icon MUST keep its own `--app-icon-url`

### Requirement: A token set may rename an app without grouping the menu

An `app_menu` block SHALL accept `app_titles`, a map of app id to a name (text, or a map of language code to text).
thematiq SHALL hand the names in the request's language to the apps menu as `appTitles`, the administrator's entry
winning over the set's for the same app, and SHALL leave out an entry with an invalid id or no text. The apps menu SHALL
show that name on the app's pin in the top bar and on its tile, unless a section app's `title` names the app, and SHALL
keep the grid's list of apps.

#### Scenario: Pin title per set
@e2e exclude covered by tests/vitest/appMenuAppTitles.spec.js::names the launchpad pin and tile Vandaag and keeps every app in the grid (vitest, seen failing with app_titles ignored)

- GIVEN a token set that pins launchpad in the header and names it "Vandaag" in `app_titles`
- WHEN the header renders
- THEN the pin reads "Vandaag" instead of "Launchpad"
- AND the apps menu still lists every app

#### Scenario: A section title wins
@e2e exclude covered by tests/vitest/appMenuAppTitles.spec.js::lets a section app’s title win over app_titles (vitest)

- GIVEN an `app_menu` whose groups title launchpad "Intranet" and whose `app_titles` name it "Vandaag"
- WHEN the header renders
- THEN the pin and the tile read "Intranet"

## ADDED Requirements

### Requirement: The navigation labels may be one label for every row
A set MAY set `--thematiq-nav-label-uniform: 1`. Then every row label of an app navigation drawn by NcAppNavigation
(`.app-navigation-entry__name`, `.left-sidebar-button__text`, and the text of a tertiary button in the navigation) MUST
be drawn in `--thematiq-nav-font-size` (14px when unset), `--thematiq-nav-font-weight` (400 when unset) and the set's
navigation colour, the open row and the rows an app styles itself included. The rule MUST be one shared rule in
`css/systems/nldesign/element-overrides.css` under `@container style(--thematiq-nav-label-uniform: 1)`, naming no app.
A set that does not set the token MUST keep its labels as they are.

#### Scenario: Files' open row in a uniform set
@e2e exclude covered by tests/vitest/conductionNewRailAndMotion.spec.js::gives the rows an app draws itself the same label (vitest)
- GIVEN a set with `--thematiq-nav-label-uniform: 1`, `--thematiq-nav-font-size: 15px` and `--thematiq-nav-font-weight: 400`
- WHEN Files draws its navigation with All files open
- THEN All files MUST read 15px at 400 in the set's navigation colour, as every other row

#### Scenario: A set without the token
@e2e exclude covered by tests/vitest/conductionNewRailAndMotion.spec.js::gives the rows an app draws itself the same label (vitest)
- GIVEN the zuiddrecht set
- WHEN Files draws its navigation
- THEN its open row MUST keep the weight it has today

### Requirement: Conduction 2026 names and draws the menu as OpenProject does
The token set `conduction-new` MUST name `dossiq` "Zaken" / "Cases" and `integration_openproject` "Projecten" /
"Projects" in `app_titles`, and MUST give `launchpad` no title, so Launchpad keeps its own name. Its `app_icons` MUST give
`launchpad` the cluster of hexagons, and its grid button MUST show the shared nine blocks of `css/header-workplace.css`:
the set's files MUST NOT override the grid icon. Its navigation MUST read as OpenProject's menu: rows 15px at 400 in
cobalt-900, the open row and the rail too (`--thematiq-nav-font-weight`, `--thematiq-nav-active-weight` and
`--thematiq-navigation-rail-weight` 400, `--nldesign-component-navigation-color` cobalt-900,
`--thematiq-nav-label-uniform: 1`), icons in cobalt-400. The set MUST stay on NL Design.

#### Scenario: The apps menu in Conduction 2026
@e2e exclude covered by tests/vitest/conductionNewRailAndMotion.spec.js::'keeps the shared nine blocks on the app grid and gives Launchpad the hexagons' and tests/vitest/appMenuAppTitles.spec.js (vitest)
- GIVEN the token set `conduction-new` in Dutch
- WHEN the apps menu opens
- THEN the menu button MUST show nine blocks
- AND the tiles MUST read "Launchpad" with the hexagons, "Zaken" and "Projecten"

#### Scenario: Pins read the same names
@e2e exclude covered by tests/vitest/appMenuAppTitles.spec.js::names pins after the set's app titles (vitest)
- GIVEN the token set `conduction-new` in English with Launchpad, Dossiq and OpenProject pinned
- WHEN the header renders
- THEN the pins MUST read "Launchpad", "Cases" and "Projects"
