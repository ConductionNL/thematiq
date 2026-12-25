## ADDED Requirements

### Requirement: The create list lists each kind once (REQ-TQQA-020)
Without written create items, the shared create list MUST hold one entry per kind: document, spreadsheet, presentation, whiteboard, diagram, text file and appointment. A creator or navigation action of a kind already listed MUST be left out. When several apps offer a kind, eurooffice MUST be preferred.

#### Scenario: Three whiteboard apps make one entry
@e2e exclude covered by tests/vitest/appMenuCreateOnePerKind.spec.js::the shared create list lists each kind once, in the person's language, files first (vitest)
- GIVEN the whiteboard app and drawio offer a whiteboard and the navigation offers "New whiteboard" twice
- WHEN the create list is built
- THEN it MUST list "Nieuw whiteboard" once

#### Scenario: eurooffice creates the document
@e2e exclude covered by tests/vitest/appMenuCreateOnePerKind.spec.js::the shared create list creates an office document with eurooffice when it is installed (vitest)
- GIVEN eurooffice and another office app both offer a document
- WHEN "Nieuw document" is chosen
- THEN eurooffice's creator MUST make the file

### Requirement: Every create entry has its icon and label (REQ-TQQA-021)
Each entry MUST show its kind's icon and its kind's label in the person's language. An entry of no known kind MUST show the file or plus icon, never the generic more icon.

#### Scenario: No more icon
@e2e exclude covered by tests/vitest/appMenuCreateOnePerKind.spec.js::the shared create list gives every entry an icon and none the generic "..." icon (vitest)
- GIVEN creators and navigation actions of every kind
- WHEN the create list is built
- THEN no entry MUST show the generic more icon

### Requirement: The create list is grouped (REQ-TQQA-022)
Entries MUST be ordered files first, then the appointment, then the rest, and each MUST carry its group (`files`, `schedule`, `other`).

#### Scenario: The appointment after the files
@e2e exclude covered by tests/vitest/appMenuCreateOnePerKind.spec.js::the shared create list lists each kind once, in the person's language, files first (vitest)
- GIVEN a document creator and a calendar event action
- WHEN the create list is built
- THEN "Nieuw document" MUST come before "Nieuwe afspraak"

### Requirement: The New menu draws a line between groups (REQ-TQQA-023)
Quick add MUST draw a divider (`role="separator"`) between two neighbouring entries of different groups in the same list, so files, the appointment and the rest read as groups. The first entry of a list, the first entry under More and an entry without a group MUST get no divider above it. A divider MUST NOT be a menu item, so the arrow keys skip it.

#### Scenario: A line between the files and the appointment
@e2e exclude covered by tests/vitest/headerCreateGroups.spec.js::draws a line where the group changes, and none at the top of a list (vitest)
- GIVEN the create list New document, New spreadsheet (files), New appointment (schedule), New lead (other)
- WHEN the New menu opens
- THEN one divider MUST stand between New spreadsheet and New appointment
- AND one between New appointment and New lead
- AND none above New document
