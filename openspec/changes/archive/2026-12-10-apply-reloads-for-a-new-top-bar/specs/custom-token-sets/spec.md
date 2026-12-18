## MODIFIED Requirements

### Requirement: A Deleted Set Leaves The Dropdown Without A Reload
After a successful delete the admin panel MUST remove the set's option and catalogue entry, and MUST mirror the server's reset to `nextcloud` on the page when the deleted set was the one on it. When `nextcloud` changes the top bar's scripts, the page MUST reload instead of swapping, as `token-set-apply-dialog` "The Page Reloads When The New Set Changes The Top Bar" describes, with "Custom token set deleted." as the result.

#### Scenario: Deleting the active set
- GIVEN `custom-openwoo` is the active set and is on the page, and it does not have the workplace top bar
- WHEN the admin confirms its deletion and the server answers `{status: "ok"}`
- THEN its `<option>` and `tokenSetsData` entry MUST be removed
- AND the page's stylesheet run MUST be swapped to `nextcloud`'s (empty)
- AND the dropdown MUST show `nextcloud`
- AND the page MUST NOT reload

#### Scenario: Deleting the active set that has the workplace top bar
@e2e exclude Covered by Vitest in tests/vitest/admin-apply-top-bar-reload.spec.js ("reloads with the result carried over" and "with unsaved work, asks before deleting; Cancel deletes nothing").
- GIVEN `custom-x` is the active set, is on the page and has the workplace top bar
- WHEN the admin confirms its deletion and the server answers `{status: "ok"}`
- THEN the page MUST reload
- AND after the reload the page MUST show "Custom token set deleted. The page reloaded to show the new top bar."
- AND with unsaved work on the page, the panel MUST ask "Reload the page?" after the delete confirmation and before `DELETE`; Cancel MUST delete nothing

#### Scenario: Deleting an inactive set
- GIVEN `custom-x` exists but is neither selected nor on the page
- WHEN it is deleted
- THEN only its option and entry MUST be removed; the page's stylesheets MUST be untouched

### Requirement: An admin SHALL be able to save edits as a new theme

When an admin saves token edits while no token set is active (the admin works on Nextcloud's own theme), the system SHALL ask whether to save the edits as a new theme or to change the Nextcloud theme. Saving as a new theme SHALL store the edited tokens as a custom token set under the name the admin gives. The new set SHALL appear in the active token set list without a reload, unless it changes the top bar's scripts; then the page SHALL reload as `token-set-apply-dialog` "The Page Reloads When The New Set Changes The Top Bar" describes, without asking about the edited rows, which the new theme holds. The theme is saved before its top bar is known, so with other unsaved work on the page it SHALL NOT reload and SHALL say to reload instead. Edited values that do not fit in a token set SHALL stay saved as overrides, and the system SHALL show the admin which values those are; before a reload it SHALL wait until they are saved. Choosing to change the Nextcloud theme SHALL save the edits as overrides, as Save does today. An admin SHALL be able to switch the question off.

Rows: `aut-save-as-new-theme` (thematiq matrix).

#### Scenario: Edits become a new named theme
@e2e exclude Covered by Vitest in tests/vitest/admin-token-editor.spec.js ("creates the theme as it is ... and selects it"); the upload and the dropdown are mocked at the fetch boundary.
- **GIVEN** no token set is active and the admin changed two table tokens
- **WHEN** the admin saves, enters "Zuiddrecht tabellen" and chooses "Bewaren als nieuw thema"
- **THEN** a custom token set "Zuiddrecht tabellen" holds both tokens
- **AND** it appears in the active token set list without a reload

#### Scenario: A new theme with another top bar reloads once it is saved
@e2e exclude Covered by Vitest in tests/vitest/admin-token-editor.spec.js ("when the new theme has another top bar"); the layer-swap module and the reload are stubbed.
- **GIVEN** the new theme changes the top bar's scripts and one edited value fits no token set
- **WHEN** the admin saves the edits as a new theme
- **THEN** the page reloads without asking about unsaved work
- **AND** the reload waits until the leftover value is saved as an override of the new theme
- **AND** after the reload the page shows the theme was created and applied, which values were kept as overrides, and that the page reloaded to show the new top bar

#### Scenario: A new theme with another top bar does not reload over other unsaved work
@e2e exclude Covered by Vitest in tests/vitest/admin-token-editor.spec.js ("does not reload over other unsaved work, and says to reload").
- **GIVEN** the new theme changes the top bar's scripts and the Layout panel holds choices waiting for Save
- **WHEN** the admin saves the edits as a new theme
- **THEN** the page does not reload
- **AND** the admin sees 'Theme "{name}" created and set as the active theme. Reload the page to see it.'

#### Scenario: Values that fit no token set stay as overrides
@e2e exclude Covered by Vitest in tests/vitest/admin-token-editor.spec.js: the leftover is saved as an override of the new set and listed, or listed as not saved when that fails.
- **GIVEN** an edit that a token set cannot hold
- **WHEN** the admin saves the edits as a new theme
- **THEN** that value stays saved as an override and the admin sees it listed

#### Scenario: Changing the Nextcloud theme saves overrides
@e2e exclude Covered by Vitest in tests/vitest/admin-token-editor.spec.js ("writes over the Nextcloud theme when asked to").
- **WHEN** the admin chooses "Het Nextcloud-thema aanpassen"
- **THEN** the edits are saved as overrides and no new token set is created

#### Scenario: The question only comes on Nextcloud's own theme
@e2e exclude Covered by Vitest in tests/vitest/admin-token-editor.spec.js ("saving on a token set" and "does not ask when told not to").
- **GIVEN** a token set is active
- **WHEN** the admin saves edits
- **THEN** the system saves them without asking

#### Scenario: A name already in use is refused
@e2e exclude Covered by Vitest in tests/vitest/admin-token-editor.spec.js ("keeps the dialog open with the server refusal") and by the upload's 409 in PHPUnit.
- **GIVEN** a custom token set named "Zuiddrecht tabellen" exists
- **WHEN** the admin saves edits as a new theme with that name
- **THEN** the system asks for another name and saves nothing
