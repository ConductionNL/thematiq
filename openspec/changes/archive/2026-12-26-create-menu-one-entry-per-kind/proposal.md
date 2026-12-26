# Create menu: one entry per kind

## Why
On cloud.conduction.nl the top bar's "+ Nieuw" menu listed 16 entries: whiteboard three times, diagram and the office kinds twice each, labels in two languages and mixed capitalisation, and most entries with the generic "..." icon. The shared create list (`window.thematiqCreateActions`, read by Quick add and the Create row's More) added every Files creator and every Nextcloud navigation action as it came.

## What changes
- The list holds one entry per kind: document, spreadsheet, presentation, whiteboard, diagram, text file and appointment. A creator or navigation action of a kind already listed is left out.
- When several apps offer a kind, eurooffice wins over the others.
- Every entry gets its kind's icon. An entry of no known kind gets the file icon (creator) or the plus icon (action), never "...".
- Labels come from the apps menu's labels in the person's language: Nieuw document, Nieuwe spreadsheet, Nieuwe presentatie, Nieuw whiteboard, Nieuw diagram, Nieuw tekstbestand, Nieuwe afspraak.
- Entries are ordered by group (files, then the appointment, then the rest) and carry that group, so a menu can draw dividers.
- Written `create_items` (the per-instance list an administrator or a set writes) are unchanged and still decide the list where they exist; that is how an instance hides entries.

## Impact
js/app-menu.js, lib/Service/AppMenuListState.php (three labels), l10n (three keys), tests/vitest/appMenuCreateOnePerKind.spec.js.
