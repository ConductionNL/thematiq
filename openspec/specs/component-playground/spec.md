# component-playground Specification

## Purpose
The playground is where an administrator judges a theme by looking at it. It turns the theming panel's token editor into a selector, a stage that draws one Nextcloud component in its states, and the list of the tokens that component reads, so a value is found by the thing it paints rather than by knowing its name. Edits made there are edits in the panel, and the active set can be exported as a complete token set.

## Requirements

### Requirement: The Playground Is Part Of The Theming Panel
The playground MUST be built into the admin theming panel's token editor, not served as a
page of its own. The editor's tab strip MUST become the selector, a row of component chips
MUST sit under it, and the preview MUST gain a component stage alongside its existing app and
login views. The panel MUST keep working when the playground does not build.

#### Scenario: An admin opens the theming panel
@e2e tests/e2e/spec-coverage/component-playground-selector.spec.ts
- GIVEN an authenticated administrator
- WHEN they open the admin theming settings
- THEN the token editor's tabs MUST appear above the preview as the selector
- AND each tab MUST offer a chip per component filed under it, plus a full view

#### Scenario: The instrument cannot break the panel it is built into
@e2e exclude covered by tests/vitest/playgroundComponentEdit.spec.js::leaves the token editor unchanged when the component inventory cannot be read (tabs and every row still render) and tests/vitest/admin-token-editor.spec.js::writes the whole file for the set on confirm (Save writes the overrides without any inventory) (vitest)
- GIVEN a component inventory that is missing or unreadable
- WHEN the panel renders
- THEN the token editor MUST still render its four tabs and its full token list
- AND Save MUST still write the overrides file

### Requirement: A Component Names The Tokens It Reads
Choosing a component MUST replace the tab's full token list with the tokens that component
reads, each row carrying what it paints and a number tying it to the state on the stage that
it paints. The full list MUST remain one click away. While a component is open the editor's
component-variable groups MUST be hidden; the component variables declared on an element its
stage draws MUST be offered instead, in a collapsed "Advanced" group under its own rows.

The listing MUST come from data (`js/playground/components.json`), every token it names MUST
exist in the token registry, and the components MUST between them reach every token the
editor can write. A chip that names a token with no editor row is a chip that offers a
control which does nothing; a token no chip reaches is one an admin can only find by
scrolling.

#### Scenario: Choosing a component filters the editor
@e2e exclude covered by tests/vitest/playgroundInstrument.spec.js::lists only the chosen component tokens, names what each paints, and returns to the full list (vitest in jsdom: the panel lists exactly the component's tokens, each row names what it paints, and the Full view control restores the tab's list); the clause about each row carrying its state's number is open, because the instrument no longer draws numbers (see the legend note in playground.js)
- GIVEN the theming panel with a tab open
- WHEN the admin picks a component chip
- THEN the editor MUST list only that component's tokens
- AND each row MUST name what it paints and carry its state's number
- AND a control MUST return the full list of the tab's tokens

#### Scenario: The inventory cannot name a token that does not exist
@e2e exclude covered by tests/vitest/playgroundInventory.spec.js::names only tokens the editor actually renders a row for and tests/vitest/playgroundInventory.spec.js::reaches every component token the editor can write (vitest)
- GIVEN the component inventory data
- WHEN the inventory test runs
- THEN every listed token MUST be present in the token registry
- AND every token in the registry MUST be reachable through at least one component

### Requirement: Rows With No Token State The Reason
A component's look may depend on something that has no token at all — a fixed opacity, a
minimum clickable area, an asset. Each MUST be listed with what it is, no editor, and a
reason code from the conversion vocabulary, so the panel and an import report explain the same
fact in the same words.

#### Scenario: A token-less fact is explained, not hidden
@e2e exclude covered by tests/vitest/playgroundInventory.spec.js::gives every token-less row a reason code and tests/vitest/playgroundInventory.spec.js::uses reason codes the converter defines and tests/vitest/playgroundSelection.spec.js::puts a token-less fact under its own state and nowhere else (vitest)
- GIVEN a component whose list includes something with no token
- WHEN the admin opens that component
- THEN the row MUST state the fact and its reason
- AND it MUST carry a reason code the converter also uses

### Requirement: Editing Uses The Editor's Own Rows
A component's rows MUST be the token editor's own rows. An edit MUST reach the editor's
original input so the panel's dirty tracking, its reset control and its Save behave exactly as
they do in the full list. The playground MUST NOT keep a second copy of the pending edits and
MUST NOT write the overrides file itself.

#### Scenario: An edit made under a component is an edit in the panel
@e2e exclude covered by tests/vitest/playgroundComponentEdit.spec.js::an edit under a component is counted as an unsaved change in the panel and badged on the row (vitest)
- GIVEN a component open in the instrument
- WHEN the admin changes one of its tokens
- THEN the panel MUST count it as an unsaved change
- AND saving MUST write it exactly as it would from the full token list

#### Scenario: The specimen repaints, the panel does not
@e2e exclude covered by tests/vitest/playgroundComponentEdit.spec.js::an edit under a component repaints the specimen at once and leaves the settings page alone (vitest)
- GIVEN a component open in the instrument
- WHEN the admin changes one of its colour tokens
- THEN the specimen on the stage MUST take the new value at once
- AND the settings page around it MUST NOT be repainted

### Requirement: The Playground Exports A Complete Token Set
The playground MUST offer the active set, with the saved overrides folded in, as a
downloadable flat `:root { }` block of `--nldesign-*` declarations sorted by name — the shape
the shipped token sets and the custom-set upload already accept. The export MUST be a complete
set, not a diff, so the vocabulary audit can rate it. An override that maps to no token in the
vocabulary MUST be reported rather than silently omitted.

The variable-to-token map is many-to-one, so two overridden variables can read one token while
the file has one line to carry them. The winner MUST be chosen by the same rule the stock
resolution applies to the same map in the other direction — the variable carrying the token's
own name, and sorted order where none does — so the file does not depend on the order the
overrides arrive in, and a round-trip does not disagree with itself. Every override that loses
such a contest MUST be reported, naming the override that took the token.

#### Scenario: Exporting with nothing overridden round-trips
@e2e exclude covered by tests/vitest/playgroundSelection.spec.js::round-trips the active set when nothing is overridden and tests/vitest/playgroundSelection.spec.js::is rated by the vocabulary audit exactly as the set it came from (vitest)
- GIVEN a token set active and no saved overrides
- WHEN the admin exports
- THEN the downloaded file MUST be rated by the vocabulary audit exactly as the active set is

#### Scenario: An override the vocabulary cannot carry is reported
@e2e exclude covered by tests/vitest/playgroundSelection.spec.js::reports an override no token in the vocabulary can carry (vitest)
- GIVEN a saved override of a variable that maps to no `--nldesign-*` token
- WHEN the admin exports
- THEN the file MUST NOT claim it
- AND the admin MUST be told which overrides were left out

#### Scenario: Two overrides reading one token
@e2e exclude covered by tests/vitest/playgroundSelection.spec.js::keeps the defining variable when two overrides read one token and tests/vitest/playgroundSelection.spec.js::reports the override the other one took the token from and tests/vitest/playgroundSelection.spec.js::does not depend on the order the overrides arrive in (vitest)
- GIVEN saved overrides of both `--color-primary` and `--color-primary-element`, which
  `overrides.css` both point at `--nldesign-color-primary`
- WHEN the admin exports
- THEN `--nldesign-color-primary` MUST carry the value of `--color-primary`, the variable whose
  name the token carries
- AND the admin MUST be told that `--color-primary-element` is not in the file and which
  override took its token
- AND the file MUST be the same whichever order the two overrides were saved in

### Requirement: The Selection Is Addressable
The open tab and component MUST be reflected in the URL hash, and a hash naming a tab and a
component this build has MUST reopen them. A hash naming a component the inventory does not
carry, or one filed under another tab, MUST be ignored rather than half-applied.

#### Scenario: A shared link reopens a component
@e2e exclude covered by tests/vitest/playgroundSelection.spec.js::round-trips a selection (vitest)
- GIVEN a link carrying a tab and a component
- WHEN an admin opens it
- THEN that tab MUST be open and that component selected

#### Scenario: A stale link degrades to the panel
@e2e exclude covered by tests/vitest/playgroundSelection.spec.js::refuses a tab or a component this build does not have (vitest)
- GIVEN a link naming a component this build does not carry
- WHEN an admin opens it
- THEN the panel MUST render normally with no component selected

### Requirement: The playground previews the login page before it is published

The playground SHALL show Nextcloud's login card, drawn with Nextcloud's own login-page stylesheet scoped to the playground, using the token values the editor holds at that moment. A change in the editor SHALL show in the preview before the administrator saves it, and the live login page SHALL NOT change until the set is saved.

#### Scenario: An administrator changes the primary colour
@e2e exclude covered in part by tests/vitest/playgroundComponentEdit.spec.js::shows an unsaved login button colour in the preview and writes nothing to the instance (vitest): a colour typed under the login button reaches the preview only, and no request and no style on the real page follows. The test types a login-button component token, not the primary colour row
- GIVEN the administrator opens the playground's login page tab
- WHEN they change the primary colour in the token editor without saving
- THEN the preview's login button takes the new colour
- AND the instance's real login page still shows the saved colour
