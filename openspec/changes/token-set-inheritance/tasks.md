## 1. Cascade
- [x] 1.1 TokenSetChain resolves the extends chain
- [x] 1.2 TokenSetLayers emits the chain root first
- [x] 1.3 Unit tests: 3-level chain, cycle, depth cap, logo owner

## 2. Admin and docs
- [x] 2.1 Set panel shows "Builds on"
- [x] 2.2 docs/reference/token-set-inheritance.md

## 3. Follow-up
- [x] 3.1a Dark generator resolves the chain (light tokens and dark blocks root first; a parent edit makes the child's dark file stale)
- [x] 3.1b Contrast audit (report, portal cascade) resolves the chain through ManifestTokenSetChain, shared with the dark generator
- [x] 3.1a2 Vocabulary audit (`TokenSetVocabularyAuditService`) and frankendesk's spec judge the resolved chain; frankendesk's file drops the 3 tokens that repeated lasuite's value (header and nav fills stay: the converter repair reads the set's own file)
- [x] 3.1 Browser proof for frankendesk: on a Nextcloud 35 stack the page loads tokens/lasuite before tokens/frankendesk (e2e spec updated, delta in specs/frankendesk-token-set)
  - 2026-12-24 run (NC 35.0.4, sqlite, php -S, thematiq main 09dfca5; Files, Talk, Notes, Tables, Calendar, Deck, Tasks, Contacts; no Mail), `npm run test:core-apps -- --sets frankendesk`, baseline nextcloud: axe adds nothing on any page. Not ticked, frankendesk still adds:
    - Talk conversation and its sidebar/dialog/call-menu pages: the conversation top-bar buttons are clipped by and covered by the header (`.app-menu__trigger`, `.header-center`); two sidebar tab labels clipped (109px of 122px).
    - Notes list/edit: the note's actions trigger is covered by `.save-status`.
    - Deck board: two icon-only triggers 40x34, not square.
    - Guest 404, invalid-share and call-link pages, dark only (light passes).
    - Calendar week/event time out under both sets (environment, not the set).
  - 2026-12-26 run (NC 35.0.4, sqlite, php -S with a front-controller router, thematiq main): guest pages under frankendesk, light and dark, now pass (8 of 8). The dark 404, invalid-share and call-link pages had dark text on the dark error card: lasuite's bridge maps `--color-main-text` to `--lasuite-color-gray-050` in dark, and frankendesk's generated dark file inverts that ramp (it ships the ramp in its own token file), so the text became #232323 on #1e1e1e, and the lasuite heading rule (`--lasuite-content-primary`, falling back to gray-900) did the same to the h2. `token-overrides/frankendesk.css` now sets that text pair and the heading colour from the workplace ink on dark guest pages. Signed-in Talk, Notes and Deck re-measured the same day against the nextcloud baseline: the Talk header overlap and clipped sidebar tabs from the 24 Dec run are gone (all six Talk pages pass). Left: Notes edit, the actions trigger of the text menubar is covered by `.save-status`; Deck board, two icon-only triggers 40x34. The firstrunwizard app must be disabled on the stack (`occ app:disable firstrunwizard`): with it on, the wizard took the focus and every page reported a missing search focus ring that is not the set's.
  - Before this run the first-run wizard held the focus on every page and every page reported a missing search focus ring; `seed:core-apps` now marks the wizard seen.
  - 2026-12-27 run (NC 35.0.4, sqlite, php -S with a front-controller router, thematiq main e1b799f9, Notes 6.1.2 and Deck 1.19.4): the two findings left from 26 Dec are fixed and frankendesk and conduction-new pass on notes-list, notes-view, notes-edit and deck-board against the nextcloud baseline. Notes: Text counts how many menu entries fit from `--default-clickable-area` plus its own 2px margin, while the workplace Notes layer draws 44px entries with an extra 2px gap, so with the default 34px the bar held one entry too many and the last one slid under `.save-status`; `workplace-apps/notes.css` now sets the variable to 44px on the menu bar and drops the extra gap. Deck: the board's actions trigger is drawn in `.app-navigation-entry__utils` on NC 35, where the shared 34px `!important` height won over Deck's 40px rule, leaving 40x34; `workplace-apps/deck.css` now matches the utils trigger too, as `tables.css` already did. The notes-edit step's selector also matched the menu bar region ("Editor actions") and clicked its centre, which opened whichever entry menu sat there; it now clicks buttons only. Lasuite's Notes and Deck findings are the same with and without this change.
- [ ] 3.2 Dark palette generator derives workspace surface and status tints (second PR)
  - [x] 3.2a Workspace and page: a set whose theming background equals its literal workspace colour, and whose derived dark workspace is not below Nextcloud's dark cards, gets #121315 for the workspace and `--color-background-plain` (main text on it); the hand patches in 7 override files go
  - [x] 3.2b Status tints: `DarkPaletteService::withStatusTints()` darkens each `--nl-color-<hue>-light` (lightness only) until the badge text, the hue mixed 65% into the dark ink and the set's own pill text, reads at AA; a tint in the set's own dark block is kept; the purple, teal (and warmtepompacademie's blue) patches in 6 override files go
  - [ ] 3.2c Browser proof (core-apps, axe, screenshots) for the ten sets whose dark file changed
