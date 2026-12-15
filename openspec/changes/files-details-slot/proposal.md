# Files details slot

## Why
The Office EU boards (design-system screens-src/officeeu, FilesSharing and FilesDetails) draw two things Nextcloud Files has no place for: a data residency note under the Sharing tab (`EuResidencyNote`) and a chip next to the file name that names the product a file opens in (`ProductChip`). Nextcloud Files and eurooffice offer no hook to add a line to the details sidebar. The officeeu-token-set change left both for a follow-up; the coordinator decided on 14 Dec 2026 to build one generic slot, driven by the token set, that does nothing for a set that lists no components.

## What changes
- A token set may carry a `files_details` block with a `components` list. Two types: `note` (title, text, optional link, the tab it goes at the end of) and `chip` (label, file extensions, tone).
- `FilesDetailsSlotService` resolves the list in the request's language (the `CopyValues` rules every piece of set copy follows) and drops what it may not draw. On a themed Files page it provides the list and loads `js/files-details-slot.js` and `css/files-details-slot.css`. A set without components loads nothing.
- The script draws the chip next to the file name in the sidebar header and the note at the end of the named tab, again whenever Nextcloud redraws the sidebar. Everything is written as text.
- The Office EU set lists the residency note under Sharing and three product chips (EU Docs, EU Spreadsheet, EU Presentation); its overrides give them the board's colours and the teal shield.

## Impact
lib/Service/FilesDetailsSlotService.php, lib/Service/PageCopyServices.php, lib/Listener/ThemeInjectionListener.php, js/files-details-slot.js, css/files-details-slot.css, css/token-overrides/officeeu.css, token-sets.json (officeeu), tests/Unit/Service/FilesDetailsSlotServiceTest.php, tests/vitest/filesDetailsSlot.spec.js. No PHP knows about Office EU; the slot is data.
