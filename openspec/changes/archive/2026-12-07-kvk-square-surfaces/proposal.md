# The kvk set draws every card and panel square

## Why

Ruben's review of the KvK movie (5 Dec 2026): on the Dossiq case page the "Wat nu? Besluiten" card, the tab panel
(Overzicht / Bestanden) and the card "Adres in de BAG" still had rounded corners. His decision: everything square in
KvK. The set already squared the library's surface and tab tokens (`--cn-surface-radius`, `--cn-tab-radius`), but
three sources still rounded a card: Nextcloud's container radii (8px in the set), the board look's card radius
(`--cn-board-card-radius`, 8px in the set) and a few corners the library's board detail sheet writes as a fixed 12px
(the next-step card, the tab panel and the widget card that opens it, a framed list table, a card group, a channel
pill in the conversation thread).

## What changes

- `css/token-overrides/kvk.css` (loaded only while the kvk set is active):
  - `--nldesign-nc-border-radius-container` and `-container-large`: 8px to 0px.
  - `body .cn-look-board { --cn-board-card-radius: 0px }` (was 8px).
  - Dialogs keep 8px: the dialog radius token stays 8px and `.cn-dialog-board` gets `--cn-board-card-radius: 8px`.
  - The fixed 12px corners of the board detail sheet get `border-radius: 0` on the library's own class names.
- Buttons, fields and selects keep the set's 4px control radius; chips, badges and avatars stay round.

Generic: no shared sheet and no other set changes; the library, Dossiq, Launchpad, OpenRegister and Decidiq are
untouched.

## Decisions to confirm

- The app menu (popover and its tiles, board kvk/AppMenu, 8px) is left as the board draws it: it is chrome measured
  against its own board, and it opens like a dialog.
