# files-details-slot Specification

## Purpose
Let a token set add notes and file chips to the Files details sidebar, which Nextcloud Files offers no hook for. Created by change `files-details-slot` (archived 2026-12-26 under `openspec/changes/archive/`). Requirements: A token set may list components for the Files details sidebar; The slot draws only what is safe to draw; The slot loads only where a set lists components; The slot draws its components in the sidebar; A set may put one line under the file list. Extended by `files-list-footer-line` (archived 2026-12-26).

## Requirements

### Requirement: A token set may list components for the Files details sidebar
A token set MAY carry a `files_details` block with a `components` list of `note` components (title, text, tab id, optional link) and `chip` components (label, file extensions, optional tone). Every text MUST follow the set copy rules. A component of another type or without its required values MUST be dropped.

#### Scenario: Office EU lists the board's components
@e2e exclude covered by tests/Unit/Service/FilesDetailsSlotServiceTest.php::testOfficeEuShipsTheBoardsComponents (phpunit)
- GIVEN the Office EU set and a Dutch request
- WHEN the components are resolved
- THEN the first MUST be the note "EU-dataresidentie" under the `sharing` tab
- AND the chips MUST read EU Docs, EU Spreadsheet and EU Presentation

### Requirement: The slot draws only what is safe to draw
A tab id outside `[a-z0-9_-]` or a chip without a valid extension MUST drop its component. A note link whose address is not http(s) or a path on this server MUST be left out, and a chip tone outside `neutral`, `primary`, `ok` and `warn` MUST become `neutral`.

#### Scenario: A script link is left out
@e2e exclude covered by tests/Unit/Service/FilesDetailsSlotServiceTest.php::testComponentsItMayNotDrawAreDropped (phpunit)
- GIVEN a note whose link address is `javascript:alert(1)`
- WHEN the components are resolved
- THEN the note MUST be kept without its link

### Requirement: The slot loads only where a set lists components
The slot's script and stylesheet MUST load only on a themed Nextcloud Files page whose resolved token set lists at least one component. A failure MUST be logged and leave the sidebar as Nextcloud draws it.

#### Scenario: Every other theme is untouched
@e2e exclude covered by tests/Unit/Service/FilesDetailsSlotServiceTest.php::testASetWithoutComponentsLoadsNothing (phpunit)
- GIVEN a token set without a `files_details` block
- WHEN a Files page renders
- THEN no initial state MUST be provided and no asset loaded

### Requirement: The slot draws its components in the sidebar
The script MUST put the chip whose extensions include the open file's next to the file name in the sidebar header, and each note at the end of the tab it names, as text. When Nextcloud opens another file or another tab, the slot MUST follow: a chip that no longer applies MUST be removed, and a note MUST appear once when its tab appears.

#### Scenario: Another file
@e2e exclude covered by tests/vitest/filesDetailsSlot.spec.js::follows the sidebar to another file and drops a chip that no longer applies (vitest)
- GIVEN the sidebar shows `Plan.docx` with the EU Docs chip
- WHEN the sidebar switches to `Logo.png`
- THEN no chip MUST be shown

#### Scenario: Markup in the state stays text
@e2e exclude covered by tests/vitest/filesDetailsSlot.spec.js::draws the note once, at the end of the named tab, as plain text (vitest)
- GIVEN a note whose text contains an `img` element
- WHEN the note is drawn
- THEN the note MUST contain no `img` element and show the text as written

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
