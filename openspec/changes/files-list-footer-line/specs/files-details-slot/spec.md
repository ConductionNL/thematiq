## ADDED Requirements

### Requirement: A set may put one line under the file list
A token set's `files_details` block MAY list a component of type `footer` with a `text` per
language. The service MUST resolve it in the request's language and MUST drop one without text.
The script MUST draw the first footer as plain text in one element right after the file list, MUST
draw it again when Files redraws the list, and MUST draw nothing on a page without a file list.

#### Scenario: Office EU ends its file list with the EU line
@e2e exclude Render check on the laptop; tests/vitest/filesDetailsSlot.spec.js and FilesDetailsSlotServiceTest cover the logic
- GIVEN the active set `officeeu` and a Dutch user on a Files page
- WHEN the file list is drawn
- THEN the line "Opgeslagen in de EU, versleuteld onderweg en in rust" MUST stand right after the list, once

#### Scenario: A footer without text is dropped
@e2e exclude Unit-level resolution: FilesDetailsSlotServiceTest testAFooterLineIsItsTextInTheLanguage
- GIVEN a `footer` component without `text`
- WHEN the components are resolved
- THEN it MUST NOT be among them
