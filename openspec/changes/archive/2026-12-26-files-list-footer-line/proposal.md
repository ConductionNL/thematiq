# Files list footer line

## Why
The Office EU board officeeu/FilesList ends the file list with one quiet line: "Opgeslagen in de EU, versleuteld onderweg en in rust". Nextcloud Files has no place for it. The Files details slot (change files-details-slot) already draws set-driven text into Files; this adds a third component type for a line under the list (item 5 of lane env-officeeu-files-build).

## What changes
- A `files_details` component of type `footer`: one text, per language. `FilesDetailsSlotService` resolves it like the other copy and drops one without text.
- `js/files-details-slot.js` puts the line right after the file list (`#app-content-vue .files-list`), as text, and again when Files redraws the list. Nothing is drawn on a page without a file list.
- `css/files-details-slot.css`: small, muted, centred, from Nextcloud's own variables.
- The Office EU set lists the line in Dutch and English.

## Impact
lib/Service/FilesDetailsSlotService.php, js/files-details-slot.js, css/files-details-slot.css, token-sets.json (+ token-sets.compiled.php), tests/Unit/Service/FilesDetailsSlotServiceTest.php, tests/vitest/filesDetailsSlot.spec.js. No PHP knows about Office EU.
