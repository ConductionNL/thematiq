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
  - Axe proof on the core apps (still open for Talk):
    - 2026-12-24 (NC 35.0.4, sqlite, php -S; Deck, Notes): Deck board's two 40x34 icon-only triggers fixed. They are the board entries' actions menus: deck.css drew them 40px square, but workplace-layout.css's `:is(.app-navigation-entry, ...) .button-vue` height 34px !important won; deck.css now marks its 40px square !important (as tables.css does). `test:core-apps --sets frankendesk,nextcloud -g deck-board` passes. Notes list/view/edit fixed too: Text counts how many toolbar entries fit from the bar's `--default-clickable-area` (34px), so at the 44px entries notes.css draws it showed all 16 and the overflow trigger sat under `.save-status`; notes.css lets Text measure at 50px (13 entries) and keeps the 44px buttons. The notes-edit step's `[aria-label*="Edit" i]` matched the toolbar region "Editor actions" and clicked its centre, which opened whatever menu sat there (now Text's Annotations menu, whose own listitem-in-menu markup axe flags): the step clicks buttons only. `-g 'notes-|deck-board'` passes for frankendesk and nextcloud. Dark text fixed too: La Suite's dark layer names the light end of its gray ramp (element-overrides `--lasuite-content-primary/-muted`: gray-050/200; bridge `--color-main-text`/`--color-text-maxcontrast`: gray-050/200), but frankendesk's generated dark file inverts that ramp (gray-050 #232323), so headings and main text were #232323 on the #1e1e1e card on every dark page (guest 404, invalid share, call link; Files and Deck read the same). frankendesk's dark override blocks map those four to the set's own dark ink, text and muted values. Root cause for a follow-up: the dark generator inverts a set's own `--lasuite-color-gray-*` ramp while the La Suite layer already flips the roles. Guest pages pass in dark except sign-in when the brute-force throttle message shows (its 70% error mix measures about 4.0:1 on the card, environment-triggered). Still open: Talk; notes-list sometimes reports Text's own markup (tiptap field name, an icon's empty label) depending on whether a note opens.
  - 2026-12-24 run (NC 35.0.4, sqlite, php -S, thematiq main 09dfca5; Files, Talk, Notes, Tables, Calendar, Deck, Tasks, Contacts; no Mail), `npm run test:core-apps -- --sets frankendesk`, baseline nextcloud: axe adds nothing on any page. Not ticked, frankendesk still adds:
    - Talk conversation and its sidebar/dialog/call-menu pages: the conversation top-bar buttons are clipped by and covered by the header (`.app-menu__trigger`, `.header-center`); two sidebar tab labels clipped (109px of 122px).
    - Notes list/edit: the note's actions trigger is covered by `.save-status`.
    - Deck board: two icon-only triggers 40x34, not square.
    - Guest 404, invalid-share and call-link pages, dark only (light passes).
    - Calendar week/event time out under both sets (environment, not the set).
  - Before this run the first-run wizard held the focus on every page and every page reported a missing search focus ring; `seed:core-apps` now marks the wizard seen.
- [ ] 3.2 Dark palette generator derives workspace surface and status tints (second PR)
  - [x] 3.2a Workspace and page: a set whose theming background equals its literal workspace colour, and whose derived dark workspace is not below Nextcloud's dark cards, gets #121315 for the workspace and `--color-background-plain` (main text on it); the hand patches in 7 override files go
  - [x] 3.2b Status tints: `DarkPaletteService::withStatusTints()` darkens each `--nl-color-<hue>-light` (lightness only) until the badge text, the hue mixed 65% into the dark ink and the set's own pill text, reads at AA; a tint in the set's own dark block is kept; the purple, teal (and warmtepompacademie's blue) patches in 6 override files go
  - [ ] 3.2c Browser proof (core-apps, axe, screenshots) for the ten sets whose dark file changed
