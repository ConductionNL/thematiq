# rijkshuisstijl-token-set Specification

## Purpose
What the Rijkshuisstijl example set (`rijkshuisstijl`) declares beyond its generated token file, through `css/token-overrides/rijkshuisstijl.css`: the NL Design System source's values for greys, blues, corners and dark ramps, and the lint on the login page only.

## Requirements

### Requirement: The Override Layer Carries The Source's Values
`css/token-overrides/rijkshuisstijl.css` MUST set, from steps of the set's own ramps, the values the
NL Design System source gives each role: the border to cool-grey-300, the dark border (a field's
edge) to lintblauw 500, the muted text to cool-grey-700, the darker background and the dark
placeholder to cool-grey-200, the primary wash to lintblauw 50 with hover lintblauw 100, the error
colour to rood 500 with hover rood 600. It MUST NOT introduce a colour that is not a step of
`css/tokens/rijkshuisstijl.css`.

#### Scenario: Every colour is a step of the set
@e2e exclude covered by tests/vitest/rijkshuisstijlTokenSet.spec.js::draws every colour from a step of the set's own ramps (vitest)
- GIVEN the override layer
- WHEN every colour literal and every `var(--rijkshuisstijl-*)` reference in it is read
- THEN each MUST resolve to a value the generated light file declares

#### Scenario: A text field's edge is the accent
@e2e exclude covered by tests/vitest/rijkshuisstijlTokenSet.spec.js::draws the lines in cool grey, the field edge in the accent and the secondary text in the subtle step (vitest)
- GIVEN the override layer after the generated light file
- WHEN `--nldesign-color-border-dark` is resolved
- THEN it MUST be lintblauw 500 `#154273`, the source's `utrecht.textbox.border-color`

### Requirement: The Corners Are Square
The override layer MUST set `--nldesign-border-radius`, `--nldesign-border-radius-large` and
`--nldesign-border-radius-small` to the community `border-radius-none` (0px): the Rijkshuisstijl does
not use rounded corners, and the community's `border-radius-md` (4px) and `border-radius-sm` (2px)
are not used.

#### Scenario: A button, a field, a card and a badge
@e2e exclude covered by tests/vitest/rijkshuisstijlTokenSet.spec.js::keeps every corner square, the source's border-radius none (vitest)
- GIVEN the override layer
- WHEN the radius tokens are read
- THEN each MUST resolve to 0px

### Requirement: The Set Hangs The Lint On The Login Page Only
`css/token-overrides/rijkshuisstijl.css` MUST NOT set `--nldesign-color-logo-background`,
`--nldesign-size-lint`, `--nldesign-size-lint-height` or `--nldesign-logo-filter` on `:root` or in
either dark scope, so the header shows the logo at the left of the header row on the white ground, as
every other set does. Inside `body#body-login` and `body.guest` the layer MUST set the three lint
tokens to the source's Logo sizes, 48px by 96px, in lintblauw 500, and MUST turn the NL Design
sheet's logo stamp white with `--nldesign-logo-filter: brightness(0) invert(1)`; both dark scopes
MUST carry a login twin with the ribbon in dark lintblauw 500 (`#6492c9`) and the stamp in the dark
wit (`brightness(0)`). For the light workplace layout the layer MUST draw the guest logo box
(`#header.header-guest .logo`) as the lint, sized and coloured by the lint tokens, with the set's
logo masked in `--nldesign-color-primary-text` at its foot. The set's logo file
`img/logos/rijkshuisstijl.svg` MUST be the `nederland-map` icon of the Rijkshuisstijl Community
(EUPL-1.2), not the Rijkslogo.

#### Scenario: No ribbon tokens in the header
@e2e exclude covered by tests/vitest/rijkshuisstijlTokenSet.spec.js::hangs no lint in the header: the ribbon tokens stay at the nldesign defaults on :root and in both dark scopes (vitest)
- GIVEN the override layer
- WHEN the declarations of the `:root` block and of both dark scopes are read
- THEN none of them MUST be `--nldesign-color-logo-background`, `--nldesign-size-lint`, `--nldesign-size-lint-height` or `--nldesign-logo-filter`

#### Scenario: The ribbon tokens on the login page
@e2e exclude covered by tests/vitest/rijkshuisstijlTokenSet.spec.js::hangs the lint on the login page and the guest pages only: the source's 48 by 96 in lintblauw 500, the map in wit at its foot and tests/vitest/rijkshuisstijlTokenSet.spec.js::hangs the login lint in the dark in dark lintblauw 500 with the map in the dark wit, in both dark scopes (vitest)
- GIVEN the override layer
- WHEN the rule for `:root body#body-login, :root body.guest` is read
- THEN it MUST set `--nldesign-color-logo-background` to lintblauw 500, `--nldesign-size-lint` to `48px`, `--nldesign-size-lint-height` to `96px` and `--nldesign-logo-filter` to `brightness(0) invert(1)`, and nothing else
- AND each dark scope MUST have a login twin setting `--nldesign-color-logo-background` to `#6492c9` and `--nldesign-logo-filter` to `brightness(0)`

#### Scenario: The login page
@e2e exclude covered by tests/vitest/rijkshuisstijlTokenSet.spec.js::hangs the lint on the login page and the guest pages only: the source's 48 by 96 in lintblauw 500, the map in wit at its foot and tests/vitest/rijkshuisstijlTokenSet.spec.js::makes the light layout's guest logo the lint, the map masked in the primary's text colour and tests/vitest/rijkshuisstijlTokenSet.spec.js::hangs the login lint in the dark in dark lintblauw 500 with the map in the dark wit, in both dark scopes (vitest)
- GIVEN a Nextcloud with the rijkshuisstijl set active
- WHEN the login page renders, with the NL Design sheet alone or with the light workplace layout
- THEN a 48 by 96 px lintblauw ribbon MUST hang from the top of the form column with the map of the Netherlands in white at its foot
- AND in the dark the ribbon MUST be `#6492c9` with the map in black

#### Scenario: The header
@e2e exclude stylesheet rule, no page of its own; covered by tests/vitest/rijkshuisstijlHeaderBar.spec.js::The rijkshuisstijl header (vitest) and, for the missing lint, tests/vitest/rijkshuisstijlTokenSet.spec.js (vitest)
- GIVEN a Nextcloud with the rijkshuisstijl set active
- WHEN the header renders
- THEN no coloured strip MUST appear behind or beside the logo, in the light or in the dark
- AND the logo MUST be the map of the Netherlands at the left of the header in core's own geometry

### Requirement: The Dark Block Takes The Source's Dark Ramps
For every colour the override layer sets in the light it MUST set, in both dark scopes
(`prefers-color-scheme: dark` without a theme attribute, and `data-theme-dark` or `data-themes*=dark`),
the source's dark twin, and it MUST set the ground to the source's dark wit `#000000`. Text pairs MUST
reach 4.5:1 and a control edge 3:1 on that ground.

#### Scenario: Dark pairs
@e2e exclude Computed from the files: Vitest tests/vitest/rijkshuisstijlTokenSet.spec.js
- GIVEN the override layer's dark blocks
- WHEN the text, the muted text, the link, the primary, the error colour and the dark border are computed against the block's ground
- THEN the text pairs MUST reach 4.5:1 and the dark border 3:1
- AND both dark scopes MUST carry the same declarations

### Requirement: The Reference Page Names The Source Token Per Role
`docs/reference/token-set-notes/rijkshuisstijl.md` MUST open with the heading
`## How the Rijkshuisstijl colours map onto Nextcloud` and give, per role, the source token, the
palette step and the value.

#### Scenario: The note exists
@e2e exclude covered by tests/vitest/rijkshuisstijlTokenSet.spec.js::has notes on its reference page (vitest)
- GIVEN the notes directory
- WHEN the set's note is read
- THEN it MUST contain the heading

### Requirement: The set draws the AppMenu board
The `rijkshuisstijl` override layer MUST draw the apps menu as board `rijkshuisstijl/AppMenu` does,
with tokens only: an 800px square panel, six square bordered tiles to a row with the icon over the
name over the purpose, the title 24px bold in the primary, the systems' heading in capitals with a
rule. Other sets MUST NOT change.

#### Scenario: The menu rules

@e2e exclude stylesheet rule, no page of its own; covered by tests/vitest/rijkshuisstijlAppMenuTokensOnly.spec.js and tests/vitest/appMenuShift.spec.js 'is set by the kvk, rijkshuisstijl and baarn sets only' (vitest)

- GIVEN the set's override layer
- THEN no rule MUST write a colour literal
- AND only the rijkshuisstijl, kvk and baarn sets MUST move the panel sideways (baarn by `baarn-token-set`, 34px)

### Requirement: The set draws the case head as the source card
The `rijkshuisstijl` override layer MUST draw a detail page's board head as a white square card with
the cool-grey hairline and its title 30px bold lintblauw, as board `rijkshuisstijl/DqNota`. Other
sets MUST NOT change.

#### Scenario: The head card rules
@e2e exclude covered by tests/vitest/rijkshuisstijlTokenSet.spec.js::draws the case page head as a square hairline card with a 30px lintblauw title (vitest)
- GIVEN the set's override layer
- THEN `.cn-detail-page__header--board` MUST have a 1px cool-grey 300 border and radius 0
- AND its title MUST be 30px in `--nldesign-color-primary`
- AND neither rule MUST write a colour literal

### Requirement: The set draws the case page head without the list pager
The `rijkshuisstijl` override layer MUST NOT draw nextcloud-vue's list pager
(`.cn-detail-page__list-nav`) on a detail page, as board `rijkshuisstijl/DqNota` draws none. Other
sets MUST NOT change.

#### Scenario: The pager rule
@e2e exclude covered by tests/vitest/rijkshuisstijlTokenSet.spec.js::draws the case page head without the list pager, as the board (vitest)
- GIVEN the set's override layer
- THEN a rule for `.cn-detail-page__list-nav` MUST set `display: none`
- AND the rule MUST be scoped to the content area

### Requirement: The set draws the case page's section cards
The `rijkshuisstijl` override layer MUST draw Dossiq's case overview sections as board
`rijkshuisstijl/DqNota` does, with tokens only: square, a cool-grey hairline, the title 24px bold
in the primary. Other sets MUST NOT change.

#### Scenario: The section card rules
@e2e exclude covered by tests/vitest/rijkshuisstijlTokenSet.spec.js::draws the case overview section cards as the start page cards: square, hairline, 24px lintblauw titles (vitest)
- GIVEN the set's override layer
- THEN a case overview section card MUST have no rounded corner and the set's hairline
- AND its title MUST be 24px bold in the primary
- AND neither rule MUST write a colour literal

### Requirement: The set draws data tables as the source's table
The `rijkshuisstijl` override layer MUST draw nextcloud-vue's `CnDataTable` head and cells as boards
`rijkshuisstijl/LpTeamLead` and `rijkshuisstijl/DqKamervragen` do, with tokens only. Other sets MUST
NOT change.

#### Scenario: The table head and cell rules
@e2e exclude covered by tests/vitest/rijkshuisstijlTokenSet.spec.js::draws the data tables as the source table: a 16px bold head on a 2px rule, 16px cells with a 1px rule (vitest)
- GIVEN the set's override layer
- THEN a visible table head cell MUST be 16px bold with a 2px cool-grey rule under it and no fill
- AND a body cell MUST be 16px, padded 12px, with a 1px cool-grey rule under it
- AND neither rule MUST write a colour literal

### Requirement: The set draws the top bar's rule, bell, contacts and search as board Header
The `rijkshuisstijl` override layer MUST draw the bar's 2px lintblauw 300 rule as a line under
the bar rather than as its border, the bell and contacts as 48px tall buttons with a 24px icon in
the primary, and from 1280px the search field 247px wide, with tokens only. Other sets MUST NOT
change.

#### Scenario: The bar parts
@e2e exclude covered by tests/vitest/rijkshuisstijlTokenSet.spec.js::draws the Header board as one workplace bar: square controls, a lintblauw rule, the written create button, no colour of its own (vitest)
- GIVEN the set's override layer
- THEN the bar MUST have no bottom border and a 2px lintblauw 300 band at the foot of its background
- AND the bell and contacts triggers MUST be 48px tall in the primary with a 24px icon
- AND from 1280px the search field MUST keep 247px
- AND no rule MUST write a colour literal

### Requirement: The set paints the bell and contacts icons in lintblauw
The `rijkshuisstijl` override layer MUST give the top bar's bell and contacts icon elements the
primary colour, as board `rijkshuisstijl/Header`. Other sets MUST NOT change.

#### Scenario: The icon colour rule
@e2e exclude covered by tests/vitest/rijkshuisstijlTokenSet.spec.js::paints the bell and contacts icons in lintblauw on the icon itself (vitest)
- GIVEN the set's override layer
- THEN the rule for `.notifications-button__icon` and `.contactsmenu__trigger-icon` MUST set
  `color: var(--nldesign-color-primary)`

### Requirement: The set draws the list pages' head and table card as the source
The `rijkshuisstijl` override layer MUST draw an app's list page title, description and table card
as board `rijkshuisstijl/DqKamervragen` does, with tokens only. Other sets MUST NOT change.

#### Scenario: The page title and table card rules
@e2e exclude covered by tests/vitest/rijkshuisstijlTokenSet.spec.js::draws the list page title 30px bold lintblauw and the table card square (vitest)
- GIVEN the set's override layer
- THEN the page title MUST be 30px bold in lintblauw
- AND the list page's table card MUST be square
- AND neither rule MUST write a colour literal

### Requirement: The set wears the one-bar workplace header
The `rijkshuisstijl` entry of token-sets.json MUST name `header_style: workplace` in its `layout`.
Its override layer MUST draw the bar of board `rijkshuisstijl/Header` with tokens only: a 2px
lintblauw 300 rule along the bar's foot, square corners on every control, the organisation and the
app name in the primary colour, the create button written and filled with the primary, and the
bell's count on the primary.

#### Scenario: One bar
@e2e exclude covered by tests/vitest/rijkshuisstijlTokenSet.spec.js::draws the Header board as one workplace bar: square controls, a lintblauw rule, the written create button, no colour of its own (vitest)
- GIVEN the set's entry and its override layer
- THEN the layout MUST be `{workplace_layout: light, header_style: workplace}`
- AND the header rules MUST write no colour literal and no rounded corner

#### Scenario: The ministry's header
- GIVEN the ministry demo with the rijkshuisstijl set
- WHEN Dossiq's case list renders
- THEN one bar MUST show the map with "Ministerie van Voorbeeldzaken" over "Dossiq", the apps button, the search with "Nieuwe nota" right of it, the bell, contacts and the person

#### Scenario: The pinned apps run the bar's height on one line
@e2e exclude stylesheet rule, no page of its own; covered by tests/vitest/rijkshuisstijlHeaderBar.spec.js::The rijkshuisstijl pinned apps (vitest)
- GIVEN the workplace header with five pinned apps at 1440px
- WHEN the bar renders
- THEN the row of pins MUST be 72px high, its words centred in the bar
- AND all five pins MUST show on one line, none folded

### Requirement: The set draws the Sidebar board
The `rijkshuisstijl` override layer MUST draw the navigation of board `rijkshuisstijl/Sidebar`
with tokens only: a 264px panel, a square 48px create button in the primary, 54px rows whose idle
words and icons are the set's link colour, the open row bold in the text colour without a fill,
and the counts on the primary. Other sets MUST NOT change.

#### Scenario: The navigation rules
@e2e exclude covered by tests/vitest/rijkshuisstijlTokenSet.spec.js::draws the Sidebar board: a 264px panel, 54px rows in the link blue, the open row bold without a fill, square create button, no colour of its own (vitest)
- GIVEN the set's override layer
- THEN every `#app-navigation-vue` rule MUST write no colour literal
- AND the rows MUST be 54px with square corners and the create button 48px and square

#### Scenario: The ministry's navigation
@e2e exclude covered by tests/vitest/rijkshuisstijlTokenSet.spec.js::"draws the ministry's navigation: a 264px box with a 1px rule at its end, 20px link-blue rows, the open row bold without a fill, Advanced a 54px row in 20px link blue" (vitest)
- GIVEN the ministry demo with the rijkshuisstijl set
- WHEN Dossiq renders
- THEN the navigation MUST be 264px wide, its rows 20px link-blue words, the open row bold without a fill

### Requirement: The set sizes the navigation box and draws its counts and Advanced row
The `rijkshuisstijl` override layer MUST give the `.app-navigation` box that holds
`#app-navigation-vue` the board's 264px width and cool-grey hairline, MUST draw navigation counts as
24px pills on the primary (the attention count donkergeel with ink figures) and MUST draw the
settings foldout as a 54px entry with link-blue words. Other sets MUST NOT change.

#### Scenario: The ministry's navigation box
@e2e exclude covered by tests/vitest/rijkshuisstijlTokenSet.spec.js::"draws the ministry's navigation: a 264px box with a 1px rule at its end, 20px link-blue rows, the open row bold without a fill, Advanced a 54px row in 20px link blue" (vitest)
- GIVEN the ministry demo with the rijkshuisstijl set
- WHEN Dossiq renders
- THEN the navigation box MUST be 264px wide with a 1px rule at its end
- AND the Advanced row MUST be 54px with 20px link-blue words

#### Scenario: Counts
@e2e exclude covered by tests/vitest/rijkshuisstijlTokenSet.spec.js::'draws a navigation count as a 24px pill on the primary, the attention count donkergeel 500 with ink figures' (vitest)
- GIVEN a navigation entry with a count
- THEN the count MUST be a 24px pill on the primary
- AND a count that asks for attention MUST be donkergeel 500 with ink figures

### Requirement: The set draws every container with square corners
The `rijkshuisstijl` override layer MUST give every card, panel, container and tab panel in the
content area radius 0. Buttons, fields and dialogs MUST keep their radius. Other sets MUST NOT
change.

#### Scenario: The container radius rules
@e2e exclude covered by tests/vitest/rijkshuisstijlTokenSet.spec.js::draws every container square and leaves the control radius alone (vitest)
- GIVEN the set's override layer
- THEN `.cn-look-board` inside the content area MUST set `--cn-board-card-radius` and
  `--cn-tab-radius` to 0
- AND the next-step card and the tab panel MUST be `border-radius: 0`
- AND no rule MUST set `--border-radius-element` or `--cn-board-control-radius`

### Requirement: The set draws the start page's greeting band and ground
The `rijkshuisstijl` override layer MUST draw launchpad's greeting on a white band across the window
over the cool-grey 50 ground, as boards `rijkshuisstijl/LpToday` and `rijkshuisstijl/LpTeamLead` do,
with tokens only. Other sets MUST NOT change.

#### Scenario: The band and ground rules
@e2e exclude covered by tests/vitest/rijkshuisstijlTokenSet.spec.js::draws the start page greeting on a white band over the cool-grey 50 ground (vitest)
- GIVEN the set's override layer
- THEN launchpad's content holding a title widget MUST have the cool-grey 50 ground
- AND the title widget's grid item MUST be white with a 1px cool-grey line under it
- AND neither rule MUST write a colour literal

### Requirement: The set draws the start pages' cards
The `rijkshuisstijl` override layer MUST draw launchpad's start pages as boards
`rijkshuisstijl/LpToday` and `LpTeamLead` do, with tokens only: a 1280px column, widget cards
square with a hairline and no shadow, card titles 24px bold in the primary, the greeting 40px in
the primary. Other sets MUST NOT change.

#### Scenario: The card rules
@e2e exclude covered by tests/vitest/rijkshuisstijlTokenSet.spec.js::draws the start pages: a 1280px column, square hairline cards with 24px lintblauw titles, no colour of its own (vitest)
- GIVEN the set's override layer
- THEN every widget and launchpad rule MUST write no colour literal and no rounded corner
- AND the card title MUST be 24px in the primary

#### Scenario: The start page runs flush under the bar
@e2e exclude covered by tests/vitest/rijkshuisstijlTokenSet.spec.js::runs the start page flush under the bar: no page margin, no rounded page, a 24px lintblauw section heading in launchpad's own bold (vitest)
- GIVEN the rijkshuisstijl set on a workplace page
- THEN the content MUST NOT float as a card: no margin from the window, no rounded corner
- AND a launchpad section heading MUST be 24px bold in lintblauw

#### Scenario: A row's next action reads as a link
@e2e exclude covered by tests/vitest/rijkshuisstijlTokenSet.spec.js::"writes a row's next action as a bold 14px lintblauw link, with no edge and no ground" (vitest)
- GIVEN a launchpad table with a next-action column (Termijnen in gevaar)
- THEN each row's action MUST read as bold 14px lintblauw words, with no edge and no ground

### Requirement: The set draws the start page's greeting line and case rows
The `rijkshuisstijl` override layer MUST draw launchpad's greeting summary line and the
assigned-cases rows as board `rijkshuisstijl/LpToday` does, with tokens only. Other sets MUST NOT
change.

#### Scenario: The greeting line and case row rules
@e2e exclude covered by tests/vitest/rijkshuisstijlTokenSet.spec.js::draws the greeting line 20px regular and the case rows with the hairline on top (vitest)
- GIVEN the set's override layer
- THEN the greeting's summary line MUST be 20px at weight 400
- AND an assigned-cases row MUST be padded 12px top and bottom with the set's hairline on top
- AND neither rule MUST write a colour literal
