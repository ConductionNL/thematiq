# workplace-quick-add Specification

## Purpose
The Quick add button the MlInbox, ClWeek and TbBoard boards draw in the top bar of Mail, Calendar and Deck, listing the apps menu's Create actions.

## Requirements

### Requirement: Quick add lists the apps menu's Create actions (REQ-TQQA-002)
Quick add MUST list the same Create actions as the apps menu, in the same order, fetched on the first
open only. A choice MUST run that action. With nothing to create the menu MUST say "Nothing to create
here." The arrow keys MUST move through the entries, Escape MUST close the menu and give focus back to
the button, Tab and a click outside MUST close it.

#### Scenario: The same list as the apps menu
@e2e exclude covered by tests/vitest/headerCreate.spec.js::lists the shared actions on the first open, fetched once, and runs one (vitest)
- GIVEN the Create row offers New document and New spreadsheet
- WHEN Quick add opens
- THEN it MUST list New document and New spreadsheet in that order

#### Scenario: Escape closes
@e2e exclude covered by tests/vitest/headerCreate.spec.js::closes on Escape and gives the focus back to the button (vitest)
- GIVEN Quick add is open with focus on an entry
- WHEN Escape is pressed
- THEN the menu MUST close and focus MUST be on the button

### Requirement: Every page shows the Create button in the bar (REQ-TQQA-003)
While the header style resolves to `workplace` and the effective menu setting `showCreateButton` is on,
every Nextcloud page with the workplace top bar MUST show the same 44 px round button with a plus before
the bell, as the apps menu button is on every page: Files, Settings, Mail, Calendar, Deck and every
other app alike. No app MUST get a button, an entry or a position of its own. It MUST look as MlInbox,
ClWeek and TbBoard draw it, be named "Quick add", and carry `aria-haspopup="menu"`, `aria-expanded` and
`aria-controls` naming its menu. The button MUST be drawn only once the apps menu has shared its Create
actions (`window.thematiqCreateActions`); with `showCreateButton` off, or without that source, no
button MUST be drawn on any page. Drawing the button MUST NOT ask the templates API: the Create actions
MUST be fetched on the first open of Quick add or the apps menu, once per page, so a page where neither
opens pays nothing. Whether the apps menu draws its Create row (`showCreateRow`) MUST NOT change whether
the button is drawn. The button MUST stay in the bar when Nextcloud renders the bar's end again. Every
colour MUST read a token.

Boards: AppMenuQuickActions, MlInbox, ClWeek, TbBoard.

#### Scenario: Files has the button
@e2e exclude covered by tests/vitest/headerCreate.spec.js::draws the same button and the same entries on every app (vitest: on the files page the button stands in the end of the bar and the bell is its next sibling)
- GIVEN the workplace header, `showCreateButton` on and a Files page
- WHEN the bar renders
- THEN "Quick add" MUST stand before the bell

#### Scenario: Settings has the button
@e2e exclude covered by tests/vitest/headerCreate.spec.js::draws the same button and the same entries on every app (vitest: on the settings page the button stands in the end of the bar and the bell is its next sibling)
- GIVEN the workplace header, `showCreateButton` on and the personal settings page
- WHEN the bar renders
- THEN "Quick add" MUST stand before the bell

#### Scenario: Calendar gets the same button as Files
@e2e exclude covered by tests/vitest/headerCreate.spec.js::draws the same button and the same entries on every app (vitest)
- GIVEN the workplace header and `showCreateButton` on
- WHEN a Calendar page and a Files page render and Quick add is opened on each
- THEN both MUST list the same Create actions in the same order

#### Scenario: Drawing the button asks nothing
@e2e exclude covered by tests/vitest/headerCreate.spec.js::draws the button without asking for the actions, and asks once on the first open and tests/vitest/headerCreate.spec.js::lists the shared actions on the first open, fetched once, and runs one (vitest)
- GIVEN `showCreateButton` on and a Files page
- WHEN the bar renders and nobody opens Quick add or the apps menu
- THEN the templates API MUST NOT be asked
- WHEN Quick add is opened twice
- THEN the templates API MUST be asked once

#### Scenario: The Create button switched off
@e2e exclude covered by tests/vitest/headerCreate.spec.js::is not drawn with the Create button switched off (vitest)
- GIVEN `showCreateButton` is off
- WHEN a Files, Mail or Settings page renders
- THEN no Quick add button MUST be drawn

### Requirement: A set can keep the create button to apps with their own
With `--thematiq-quick-add-own-only: 1` in the active set's sheet, the top bar's create button MUST be hidden
while the open app has no create button of its own, and MUST show once the app draws one. Without the option
the button MUST show on every page as before.

#### Scenario: The start page with the option
@e2e exclude covered by tests/vitest/headerCreate.spec.js::hides the button on an app without its own create button when the set asks for it (vitest)
- GIVEN a set with `--thematiq-quick-add-own-only: 1`
- WHEN a page of an app without its own create button is open (the Launchpad start page)
- THEN the bar MUST NOT show the create button
- AND the search field MUST take the freed room

#### Scenario: An app with its own create button
@e2e exclude covered by tests/vitest/headerCreate.spec.js::hides the button on an app without its own create button when the set asks for it and tests/vitest/headerCreate.spec.js::writes the open app create label when the set asks for it (vitest)
- GIVEN the same set on a Dossiq page whose navigation draws "Nieuwe zaak"
- THEN the bar MUST show the create button labelled "Nieuwe zaak"

#### Scenario: A set without the option
@e2e exclude covered by tests/vitest/headerCreate.spec.js::keeps the button on every app without the own-only option (vitest)
- GIVEN the zuiddrecht set
- THEN the create button MUST show on every page as before

### Requirement: A page without app navigation declares its own create action
A page MAY declare its own create action as an element with `data-page-create` (a hidden link whose text is the
label). Where the open app's navigation has no create button, the top bar MUST take the first such element as the
open app's own create button: a written button MUST carry its text, the own-only option MUST show the button, and the
create menu's own entry MUST follow it. The app navigation's create button MUST win over a declared one.

#### Scenario: The sales start page
@e2e exclude covered by tests/vitest/headerCreate.spec.js::writes and shows the create action a page declares without app navigation and tests/vitest/headerCreateItems.spec.js::takes the create action a page declares as its own, and follows it (vitest)
- GIVEN the zuidwaard set (written button, own-only) and Joost Hermans' Launchpad start page, which declares "Nieuwe lead"
- THEN the bar MUST show the create button labelled "Nieuwe lead"
- AND the create menu's first entry "Nieuwe lead" MUST open pipelinq's leads with the create dialog

#### Scenario: The owner's start page declares nothing
@e2e exclude covered by tests/vitest/headerCreate.spec.js::writes and shows the create action a page declares without app navigation (hidden until a page declares one) (vitest)
- GIVEN the same set on Marloes Verbrugge's start page, which declares no create action
- THEN the bar MUST NOT show the create button

### Requirement: A set or an administrator names what the create menu offers
The `app_menu` block (a token set's, or the administrator's `app_menu_config`, key by key) MAY carry
`create_items`: a list of entries for the top bar's create menu, in order. An entry MUST be one of: the
open app's own create action (`own: true`), a Files kind (`kind`: document, spreadsheet, presentation
or whiteboard) or a page on this server (`href`, with an optional `app`). An entry other than `own`
MUST have a `label`. Only local paths and SVG path data MUST be kept, and at most 12 entries. With
`create_items` present the create menu MUST list exactly those entries, leaving out an entry whose
target is missing on the page (no own create button, no creator of the kind, `app` not in the person's
navigation). Without it the menu MUST list the Files creators and Nextcloud's actions as before.

#### Scenario: The KVK menu on a Dossiq page
@e2e exclude covered by tests/vitest/headerCreateItems.spec.js::lists the written entries in order, leaving out what is missing here (vitest) and tests/vitest/headerCreateItems.spec.js::runs the open app's own create button (vitest)
- GIVEN the kvk set with its five entries and a Dossiq page whose own create button reads "Nieuwe zaak"
- WHEN the "+" in the top bar is pressed
- THEN the menu MUST list Nieuwe zaak, Nieuwe e-mail, Nieuw document, Nieuwe afspraak and Nieuw contact
- AND pressing Nieuwe zaak MUST press Dossiq's own create button

#### Scenario: Another set keeps its menu
@e2e exclude covered by tests/vitest/headerCreateItems.spec.js::keeps the Files creators without written entries (vitest)
- GIVEN a set without `create_items`
- WHEN the create menu opens
- THEN it MUST list the Files creators and Nextcloud's actions, as before

### Requirement: A written entry with the own action's name steps back for it
When `create_items` lists the open app's own create action and that action is on the page, a written
entry (a page or a Files kind) whose label is the own action's text MUST be left out of the create
menu, so the menu never lists the same name twice. On a page without an own create button the written
entry MUST be listed as before.

#### Scenario: Nieuwe lead on a Pipelinq page
@e2e exclude covered by tests/vitest/headerCreateItems.spec.js::leaves out a written entry with the open app's own name, so nothing is listed twice (vitest)
- GIVEN the zuidwaard set, whose entries list the own action and then Nieuwe lead (Pipelinq), and a Pipelinq page whose own create button reads "Nieuwe lead"
- WHEN the create menu opens
- THEN it MUST list Nieuwe lead once, as the app's own action, followed by the other entries

#### Scenario: Nieuwe lead on a page without an own button
@e2e exclude covered by tests/vitest/headerCreateItems.spec.js::keeps a written entry on a page whose app has no create button of its own (vitest)
- GIVEN the same entries and a page whose app has no create button
- WHEN the create menu opens
- THEN it MUST list Nieuwe lead as the page entry

### Requirement: A Line Icon In The Create Menu Stays A Line
A create menu icon drawn as a stroke (the plus, an entry with a `stroke`) MUST carry the class
`thematiq-icon-line`, and a set that draws outlined entries MUST render them unfilled, whatever the
design system's header rules paint on header icons.

#### Scenario: An outlined envelope
@e2e exclude covered by tests/vitest/headerCreate.spec.js::'draws a stroked entry icon as an outline and an entry without a stroke filled in the icon colour' and 'marks a stroked icon as a line, so the header rules leave it unfilled' (vitest: the header sheet forces fill none on .thematiq-icon-line); kvk's Nieuwe e-mail entry carries stroke 1.6 in token-sets.json
- GIVEN the kvk set and the entry "Nieuwe e-mail" with a stroked envelope path
- WHEN the create menu is opened on a Dossiq page
- THEN the envelope MUST render as an outline (computed `fill: none`), not a solid block

#### Scenario: A filled icon
@e2e exclude covered by tests/vitest/headerCreate.spec.js::'draws a stroked entry icon as an outline and an entry without a stroke filled in the icon colour' (vitest)
- GIVEN an entry without a stroke
- WHEN the create menu is opened
- THEN its icon MUST stay filled in the icon colour

### Requirement: The KVK Create Menu Draws As Its Board
The kvk set MUST draw the create button's plus white on the magenta square, the menu entries in
the body ink (#343434) with petrol icons, and the menu 3px over the bar's lower edge.

#### Scenario: The open menu at 1440px
- GIVEN the kvk set on /apps/dossiq/cases
- WHEN the create button is clicked
- THEN compdiff kvk-CreateMenu MUST report no colour flag on the button or the entries and no spacing flag on the menu

### Requirement: The create button stands directly right of the search
While the workplace header draws the create button, the button MUST stand directly to the right of
Nextcloud's search field, in every token set and on every Nextcloud version: on 34, where the search
sits in the end of the bar, and on 35, where it sits in `.header-center`. Nothing MUST stand between
the field and the button. The bar MUST stay one row, with the brand block at its start. A bar
without a search field MUST keep the button before the bell. A set MAY space and place the pair
itself; it MUST NOT separate the two.

#### Scenario: Nextcloud 34
@e2e exclude covered by tests/vitest/headerCreate.spec.js::stands directly right of the search when the end of the bar holds it (Nextcloud 34) (vitest)
- GIVEN the workplace header, the create button on, and the search in the end of the bar
- WHEN the bar renders
- THEN the button MUST be the search's next sibling, before the bell

#### Scenario: Nextcloud 35
@e2e exclude covered by tests/vitest/headerCreate.spec.js::stands directly right of the search in the centre column (Nextcloud 35) (vitest)
- GIVEN the search in `.header-center`
- WHEN the bar renders
- THEN the button MUST stand in `.header-center`, right after the search

#### Scenario: The search mounts late
@e2e exclude covered by tests/vitest/headerCreate.spec.js::follows the search again when Nextcloud mounts it after the button (vitest)
- GIVEN the button drawn before the bell because no search was in the bar yet
- WHEN Nextcloud mounts the search
- THEN the button MUST move to right after it

#### Scenario: The field leaves the absolute centre
@e2e exclude covered by tests/vitest/headerWorkplace.spec.js::puts the create button directly right of the search, the pair in the flow of the bar (vitest)
- GIVEN a search followed by the create button
- WHEN css/header-workplace.css applies
- THEN the field MUST be in the flow of the bar, 8px before the button, the pair centred between the bar's start and the bell

#### Scenario: The pair is centred on Nextcloud 35 too
@e2e exclude covered by tests/vitest/headerWorkplace.spec.js::gives the Nextcloud 35 centre column the room between the start and the bell when it holds the pair (vitest)
- GIVEN Nextcloud 35, the search and the create button in `.header-center`
- WHEN css/header-workplace.css applies
- THEN `.header-center` MUST take the room between the bar's start and the end column, so the pair stands where it stands on Nextcloud 34

### Requirement: A set can write one word on the create button on every page
With `--thematiq-quick-add-labelled: 1` and `--thematiq-quick-add-generic-label: 1` in the active set's sheet,
the top bar's written create button MUST read "New" in the user's language on every page, whatever the open app
creates. Without the generic option the written button MUST keep the open app's own label, else the menu's
title. Without the labelled option the generic option MUST change nothing.

#### Scenario: The conduction-new set on a Dossiq page
@e2e exclude covered by tests/vitest/headerCreate.spec.js::writes the one generic word on every page when the set asks for it (vitest)
- GIVEN the conduction-new set, which sets both options
- WHEN a Dossiq page whose navigation draws "Nieuwe zaak" is open in Dutch
- THEN the bar's create button MUST read "Nieuw"
- AND the word MUST be the button's accessible name

#### Scenario: A set with only the labelled option
@e2e exclude covered by tests/vitest/headerCreate.spec.js::writes the open app create label when the set asks for it (vitest)
- GIVEN the kvk set
- WHEN the same Dossiq page is open
- THEN the bar's create button MUST read "Nieuwe zaak"

#### Scenario: The generic option alone
@e2e exclude covered by tests/vitest/headerCreate.spec.js::keeps the generic word round and unlabelled without the labelled option (vitest)
- GIVEN a set with only `--thematiq-quick-add-generic-label: 1`
- THEN the create button MUST stay the round, unlabelled button named "Quick add"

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
