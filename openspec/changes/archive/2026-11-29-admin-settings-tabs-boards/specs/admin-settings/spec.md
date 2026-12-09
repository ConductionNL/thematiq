# admin-settings

## MODIFIED Requirements

### Requirement: The admin page is drawn as TqTheming (REQ-ASET-101)
The Theming administration page MUST show the fleet admin head (title, Documentation, the breadcrumb
Administration settings / Theming / tab, the scope line) and under it an underline tab strip, as the
`TqBeheerKop` board draws it, with eight tabs in this order and with these fragments: General
(`#general`), Name, colour and logo (`#nextcloud`), Own sets and gallery (`#sets`), Layout
(`#layout`), Lettering and dark variant (`#typography`), Components and tokens (`#tokens`), Groups
and apps (`#groups`) and Changes (`#log`). General MUST hold the version card first (with the
environment chip), then the Active token set card and the Token sets table; Name, colour and logo
MUST hold Nextcloud's own theming form and the switch Keep the Nextcloud theme in line with the set;
Own sets and gallery MUST hold Own token sets, Theme gallery and updates, Scheduled switches and
Configuration bundle; Layout MUST hold the Layout cards, Environment marker and AI assistant;
Lettering and dark variant MUST hold Website: lettering, Fonts, Dark variant and Contrast report;
Components and tokens MUST hold Components and tokens and Custom CSS; Groups and apps MUST hold
House style per group, Brand per app and Email and documents; Changes MUST hold the log and Restore.
There MUST NOT be a tab that only lists links. The open tab MUST be the URL fragment: a fragment
naming a tab MUST open it, without one General MUST open, and a panel's hash MUST open the tab that
holds the panel and the panel inside it. Only the open tab MUST be shown. The strip MUST be a
`tablist` whose tabs move with the arrow keys, Home and End. The page MUST NOT show a buildiq square
and the head MUST NOT carry page-local actions: a tab's actions sit in the row under the head, Save
at the right of the card it saves. The cards keep the structure, labels, spacing, sizes, colours and
radii of their boards (`TqTheming`, `TqBeheerNaamKleurLogo`, `TqEigenSets`, `TqLayout`,
`TqBeheerLetters`, `TqComponenten`, `TqGroepen`, `TqLogboek` and the detail boards of each tab). Only
demo data (names, counts, dates) MAY differ.

#### Scenario: Each tab opens by its fragment
- GIVEN an administrator
- WHEN they open `/settings/admin/theming#layout`
- THEN the Layout tab MUST be selected and the Layout card shown
- AND the version card and Nextcloud's own form MUST be hidden
- AND the same MUST hold for `#general`, `#nextcloud`, `#sets`, `#typography`, `#tokens`, `#groups` and `#log` with their own content

#### Scenario: General opens on arrival
- GIVEN an administrator
- WHEN they open `/settings/admin/theming` without a fragment
- THEN General MUST be selected and the version card shown first

#### Scenario: A panel's hash lands on its tab
- GIVEN an administrator
- WHEN they open `/settings/admin/theming#fonts`
- THEN the Lettering and dark variant tab MUST be selected and the Fonts panel open

#### Scenario: The page against its board
@e2e exclude Measured with compdiff, the layout check of the screens repo
- GIVEN an administrator on `/settings/admin/theming`
- WHEN compdiff measures each tab against its board
- THEN every board component MUST pair with a live component
- AND no paired component MUST carry a flag

### Requirement: Settings Hint Text
The settings panel MUST include instructional text explaining the purpose of the controls.

#### Scenario: Settings hint rendered
- GIVEN the settings panel is loaded
- WHEN the General tab renders
- THEN the version card MUST hold the "Thematiq" title, the environment chip when the server declares an environment, and the line "Choose a token set from a Dutch government body as a base, or adjust single tokens." (localized), as TqBeheerKop draws it
- AND without a declared environment the occ command that declares one MUST show on the version card
- AND the version card MUST appear before the token set selector
- AND there MUST NOT be a separate Thematiq heading row

#### Scenario: Hint text is localized
@e2e exclude Requires Dutch-language Nextcloud session — test environment uses English locale.
- GIVEN the admin has their Nextcloud language set to Dutch
- WHEN the settings panel loads
- THEN the line MUST be displayed in Dutch via the `$l->t()` localization function

#### Scenario: Hint text provides sufficient context
@e2e exclude Subjective copy-quality assertion — not verifiable via automated DOM test; hint text presence is covered by admin-settings spec-coverage.
- GIVEN a first-time admin user opens the settings panel
- WHEN they read the line
- THEN they MUST understand that they can either choose a token set as a base OR adjust single tokens
