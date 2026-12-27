## 1. Cascade
- [x] 1.1 TokenSetChain resolves the extends chain
- [x] 1.2 TokenSetLayers emits the chain root first
- [x] 1.3 Unit tests: 3-level chain, cycle, depth cap, logo owner

## 2. Admin and docs
- [x] 2.1 Set panel shows "Builds on"
  - 2026-12-27: on the NC 35 stack the panel did not show it: the catalogue entry the admin page publishes (`TokenSetEntryBuilder`) dropped `extends`, and the vitest fed the panel a fake set that had it. The entry now carries `extends`; `tests/e2e/spec-coverage/token-set-inheritance.spec.ts` checks the panel live, and runs axe on a signed-in page with frankendesk active (no violations).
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
    - 2026-12-27 run, dark (NC 35.0.4, sqlite, php -S with the front-controller router, thematiq main 239b9f79; Files, Talk, Notes, Tables, Calendar, Deck, Tasks, Contacts; no Mail), `npm run test:core-apps -- --scheme dark --sets <the ten>`, baseline nextcloud in dark. Done: baarn, commonground, esdoornveen, officeeu, proxyservices, vaartveld and warmtepompacademie. Not done yet: wilgenboom, zuiddrecht, zuidwaard (the run takes about 8 minutes a set). baarn adds:
      - Calendar week: the day headers of the coming days (28 Dec to 1 Jan) are drawn on a light blue fill with grey text, and axe fails `color-contrast` on each day link and its `.thematiq-day-number`. Today's header (dark fill, hex badge) passes. A thematiq rule, since `.thematiq-day-number` is ours.
      - Talk sidebar: the "Shared items" tab label fails `color-contrast`.
      - Deck board: the two icon-only triggers at 40x34, as frankendesk.
      - Notes edit and Talk conversation report ARIA and image-alt findings that are the apps' own markup (`aria-required-parent` on the editor toolbar, a link preview image without alt), not colours; to be checked against the baseline once more before they count.
    commonground adds:
      - On every signed-in page the header's contacts-menu and user-menu buttons are clipped by the header end (`div.header-end`); the user menu's entries are clipped too when it opens. Not dark-specific in kind, so check it in light before treating it as a dark defect.
      - Calendar week: today's day header fails `color-contrast` (the other days pass, the reverse of baarn).
      - Contacts list and contact: the "Core Apps Check" avatar initials fail `color-contrast`.
    esdoornveen (full run, rn-8, 27 Dec, dark, sandbox NC 35.0.4 with the front-controller router, branch head 82c8af98; set 3 of 10) adds:
      - On every signed-in page (57 findings) the header's contacts-menu and user-menu buttons are reported clipped: their 68x68 box lies outside `div.header-end`. The screenshots show the icons centred and whole, so it is the hit area overflowing a header the set draws lower, not visible clipping. It is not the brand stripe alone: baarn and officeeu carry a 4px stripe and show no clip. Checked in light on the same stack (files-list, esdoornveen, light scheme): the same two findings, so it is not dark-specific. It appears on the sets that keep Nextcloud's stock header (no `header_style: workplace` in token-sets.json): commonground, esdoornveen, vaartveld and warmtepompacademie; the workplace-header sets (baarn, officeeu, proxyservices) do not show it. Tracked as story #3910, not part of this change.
      - Notes list, view and edit: the editor menubar's overflow trigger is covered by the "saved" status button (`div.save-status.saved`).
      - Deck board: the two icon-only triggers at 40x34, as baarn and frankendesk.
      - Talk sidebar: the "Shared items" tab label fails `color-contrast`, as baarn.
      - Talk conversation: the link preview image without alt, the app's own markup.
    officeeu (full run, rn-8, 27 Dec, same stack; set 4 of 10) adds no header clip and:
      - Talk (participants, conversation, settings dialog, call menu): the user-status overlay on an avatar carries the avatar's hex mask, so the status dot is cut to the hex.
      - Files sidebar: the actions trigger and close button are 44x44 in a compact bar where the set expects size large.
      - App menu: the focused unified search shows no focus indicator.
      - Deck board: the two icon-only triggers at 40x34; Talk "Shared items" tab label fails `color-contrast`; the Talk link preview image without alt.
    proxyservices (full run, rn-8, 27 Dec, same stack; set 5 of 10) adds only what the other sets share: the Deck board's two icon-only triggers at 40x34, the Talk "Shared items" tab label failing `color-contrast`, and on Tables rows the row's hover menu trigger (36x36) reported outside the table container.
    vaartveld (full run, rn-8, 27 Dec, same stack; set 6 of 10) adds the stock-header clip described under esdoornveen (contacts-menu and user-menu buttons on all 25 signed-in pages) and the user menu's entries clipped when it opens, plus the shared Deck, Talk and Notes findings.
    warmtepompacademie (full run, rn-8, 27 Dec, same stack; set 7 of 10) keeps the stock header and shows the same header clip as vaartveld (story #3910), the user menu's entries clipped when it opens, Notes' menubar trigger covered by the save status, Tables' row hover menu covered, and the shared Deck and Talk "Shared items" findings. Nothing set-specific beyond those.
    - 2026-12-27 run (NC 35.0.4, sqlite, php -S with a router and PHP_CLI_SERVER_WORKERS=8, thematiq main, user theme dark), eleven sets with the derived #121315 workspace, against the nextcloud baseline:
      - files-list, notes-edit and deck-board: all eleven pass apart from the header triggers clipped outside the header (commonground, esdoornveen, warmtepompacademie, vaartveld, wilgenboom), which shows in light too and is #3853.
      - Talk shared-items tab: the tab name fails colour contrast under baarn, esdoornveen, officeeu, proxyservices, warmtepompacademie and zuidwaard. Not yet checked whether light fails too.
      - Checked 2026-12-27 (rc-3): light passes for all six, so the dark palette caused it. The selected tab's text used `--tk-accent` (cobalt-300) on the tab's 8% tint, 4.44:1. `--tk-accent-text` (cobalt-200 in dark, same as the accent in light) now colours that text, 7.5:1; all six sets pass the page in dark apart from the header clipping of #3853.
      - zuiddrecht: Talk's external link and the Talk settings dialog's navigation entries fail colour contrast.
      - Fixed 2026-12-27 (rc-3): the set's `a` rule is !important and reads `--nldesign-component-link-color` and `--nldesign-color-on-surface`, derived against the page, so links read 4.37:1 on Talk's cobalt panel. In dark, spreed.css now sets both variables inside Talk's content (the link ink) and on the settings dialog (link ink, navigation entries the ink). All Talk pages pass under zuiddrecht in dark.
      - commonground: the contact avatar initials fail colour contrast on contacts-list and contacts-contact.
      - officeeu: the user status icon on Talk avatars is clipped by the hex mask.
      - esdoornveen, proxyservices and warmtepompacademie: the Tables row actions trigger is covered or clipped.
      - Calendar week and event time out under every set and the baseline (environment). The contacts listitem and nested-interactive findings appeared only after the system address book filled during the run, so they are not counted.
      - A single-threaded php -S hangs on Talk's long poll; run it with PHP_CLI_SERVER_WORKERS.
