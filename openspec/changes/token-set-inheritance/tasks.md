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
- [ ] 3.2 Dark palette generator derives workspace surface and status tints (second PR)
  - [x] 3.2a Workspace and page: a set whose theming background equals its literal workspace colour, and whose derived dark workspace is not below Nextcloud's dark cards, gets #121315 for the workspace and `--color-background-plain` (main text on it); the hand patches in 7 override files go
  - [x] 3.2b Status tints: `DarkPaletteService::withStatusTints()` darkens each `--nl-color-<hue>-light` (lightness only) until the badge text, the hue mixed 65% into the dark ink and the set's own pill text, reads at AA; a tint in the set's own dark block is kept; the purple, teal (and warmtepompacademie's blue) patches in 6 override files go
  - [ ] 3.2c Browser proof (core-apps, axe, screenshots) for the ten sets whose dark file changed
    - 2026-12-27 run, dark (NC 35.0.4, sqlite, php -S with the front-controller router, thematiq main 239b9f79; Files, Talk, Notes, Tables, Calendar, Deck, Tasks, Contacts; no Mail), `npm run test:core-apps -- --scheme dark --sets <the ten>`, baseline nextcloud in dark. Done: baarn, commonground, esdoornveen, officeeu, proxyservices, vaartveld and warmtepompacademie, wilgenboom, zuiddrecht and zuidwaard (rn-4, 27 Dec, one run of the three, about 46 minutes with the baseline). All ten sets are now run in dark; the three findings lists are below. baarn adds:
      - Calendar week: the day headers of the coming days (28 Dec to 1 Jan) are drawn on a light blue fill with grey text, and axe fails `color-contrast` on each day link and its `.thematiq-day-number`. Today's header (dark fill, hex badge) passes. A thematiq rule, since `.thematiq-day-number` is ours.
      - Talk sidebar: the "Shared items" tab label fails `color-contrast`.
      - Deck board: the two icon-only triggers at 40x34, as frankendesk.
      - Notes edit and Talk conversation report ARIA and image-alt findings that are the apps' own markup (`aria-required-parent` on the editor toolbar, a link preview image without alt), not colours; to be checked against the baseline once more before they count.
    commonground adds:
      - On every signed-in page the header's contacts-menu and user-menu buttons are clipped by the header end (`div.header-end`); the user menu's entries are clipped too when it opens. Not dark-specific in kind, so check it in light before treating it as a dark defect.
      - Calendar week: today's day header fails `color-contrast` (the other days pass, the reverse of baarn).
      - Contacts list and contact: the "Core Apps Check" avatar initials fail `color-contrast`.
    wilgenboom, zuiddrecht and zuidwaard add (rn-4, 27 Dec, dark, sandbox NC 35.0.4 with the front-controller router, apps from occ app:install, the preinstalled Chromium through CORE_APPS_CHROMIUM):
      - wilgenboom: on every signed-in page the header's contacts-menu and user-menu buttons are reported clipped, the same hit-area finding as on the other sets that keep the stock header (story #3910, not dark-specific). The user menu adds 20 such findings when it opens. Files list: `aria-allowed-attr` and `aria-input-field-name` on the Files search field (the baseline has them). Contacts list: four `aria-label` findings.
      - zuiddrecht: Talk settings dialog fails `color-contrast` on the navigation links that are not current (8 of 17 findings are new against the baseline), the Talk external link in the participants sidebar fails it, and the link to conduction.nl in a note does. Calendar: one app-navigation entry (appointments) is clipped. Deck: the two icon-only triggers at 40x34, as on every set. The focused search shows no focus ring on the app menu page.
      - zuidwaard: Talk shared-items tab fails `color-contrast`; Notes edit reports `aria-required-parent` and `aria-required-children` on the editor toolbar (the app's markup); Calendar's `.app-navigation-caption` is an `li` outside a list (`axe:listitem`, the app's markup); Deck has the same two 40x34 triggers.
      - Not yet checked: which of these colour findings are ours and not Nextcloud's (compare each against the nextcloud baseline run, which the report counts as "also under nextcloud").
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
