## ADDED Requirements

### Requirement: A set or an administrator names what the create menu offers
The `app_menu` block (a token set's, or the administrator's `app_menu_config`, key by key) MAY carry
`create_items`: a list of entries for the top bar's create menu, in order. An entry MUST be one of: the
open app's own create action (`own: true`), a Files kind (`kind`: document, spreadsheet, presentation
or whiteboard) or a page on this server (`href`, with an optional `app`). An entry other than `own`
MUST have a `label`. Only local paths and SVG path data MUST be kept, and at most 12 entries. With
`create_items` present the create menu MUST list exactly those entries, leaving out an entry whose
target is missing on the page (no own create button, no creator of the kind, `app` not in the person's
navigation). Without it the menu MUST list the Files creators and Nextcloud's actions as before.

#### Scenario: The KVK menu on a Dossiq page
@e2e exclude the create menu's contents depend on the installed apps; proven by tests/vitest/headerCreateItems.spec.js (lists the written entries in order, leaving out what is missing here)
- GIVEN the kvk set with its five entries and a Dossiq page whose own create button reads "Nieuwe zaak"
- WHEN the "+" in the top bar is pressed
- THEN the menu MUST list Nieuwe zaak, Nieuwe e-mail, Nieuw document, Nieuwe afspraak and Nieuw contact
- AND pressing Nieuwe zaak MUST press Dossiq's own create button

#### Scenario: Another set keeps its menu
@e2e exclude covered by the existing Quick add scenarios; proven by tests/vitest/headerCreateItems.spec.js (keeps the Files creators without written entries)
- GIVEN a set without `create_items`
- WHEN the create menu opens
- THEN it MUST list the Files creators and Nextcloud's actions, as before
