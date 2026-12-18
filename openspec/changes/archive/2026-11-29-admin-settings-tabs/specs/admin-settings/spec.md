# admin-settings

## MODIFIED Requirements

### Requirement: The admin page is drawn as TqTheming (REQ-ASET-101)
The Theming administration page MUST show the page header and under it an underline tab strip, as
launchpad's admin page draws it, with four tabs in this order: General (`#general`), Name, colour and
logo (`#nextcloud`), Layout and dark variant (`#appearance`) and More settings (`#more`). General MUST
hold the thematiq heading with the environment chip, the version card first, then the Active token
set card, the Token sets table, the preview and the token editor; Name, colour and logo MUST hold
Nextcloud's own theming form; Layout and dark variant MUST hold the Layout, Website: lettering and
Dark variant cards; More settings MUST hold the links to the pages without a card of their own. The
open tab MUST be the URL fragment: a fragment naming a tab MUST open it, without one General MUST
open, and a panel's hash MUST open that panel over the tabs and land on the tab that links to it
when the panel closes. Only the open tab MUST be shown. The strip MUST be a `tablist` whose tabs move
with the arrow keys, Home and End. The page MUST NOT show a buildiq square. The cards keep the
structure, labels, spacing, sizes, colours and radii of the TqTheming board. Only demo data (names,
counts, dates) MAY differ.

#### Scenario: Each tab opens by its fragment
- GIVEN an administrator
- WHEN they open `/settings/admin/theming#appearance`
- THEN the Layout and dark variant tab MUST be selected and the Layout card shown
- AND the version card and Nextcloud's own form MUST be hidden
- AND the same MUST hold for `#general`, `#nextcloud` and `#more` with their own content

#### Scenario: General opens on arrival
- GIVEN an administrator
- WHEN they open `/settings/admin/theming` without a fragment
- THEN General MUST be selected and the version card shown

#### Scenario: The page against its board
@e2e exclude Measured with compdiff, the layout check of the screens repo
- GIVEN an administrator on `/settings/admin/theming`
- WHEN compdiff measures the page against the TqTheming board
- THEN every board component MUST pair with a live component
- AND no paired component MUST carry a flag
