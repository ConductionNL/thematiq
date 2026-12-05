# baarn-token-set Specification

## Purpose
The Gemeente Baarn token set: the house style baarn.nl wears (one blue, the gold of the arms, square corners, Calibri), shipped as a restricted set with layout defaults and AA text pairs in light and dark.

## Requirements

### Requirement: The Set Declares The Baarn Palette
`css/tokens/baarn.css` MUST be one flat `:root` block on the `--nldesign-*` vocabulary. The
interactive colour MUST be blue #1A7ABF with hover #156299, links MUST be #176BA8, and gold
#E0AD10 MUST be the accent and the selected navigation entry with an #333333 label.
`token-sets.json` MUST name the set `Gemeente Baarn` on the `nldesign` design system with primary
colour #1A7ABF and background colour #F4F4F4, and MUST ship no logo.

#### Scenario: The manifest matches the file
@e2e exclude Static file check: tests/vitest/baarnTokenSet.spec.js reads token-sets.json and the token file
- GIVEN the shipped `baarn` entry and `css/tokens/baarn.css`
- WHEN the primary and the workspace colour are compared
- THEN the manifest's primary MUST equal `--nldesign-color-primary`
- AND its background MUST equal the content surface token

### Requirement: Baarn Is Square
Every radius token of the set MUST be `0px`, except `--nldesign-border-radius-pill`, which MUST
stay `100px`. No dark scope MUST redeclare a radius.

#### Scenario: Controls, cards and containers are square
@e2e exclude Static file check: tests/vitest/baarnTokenSet.spec.js
- GIVEN `css/tokens/baarn.css`
- WHEN the radius tokens are read
- THEN `--nldesign-border-radius`, `-small`, `-large`, `-rounded` and the website radii MUST be `0px`

### Requirement: Every Text Pair Reaches AA
Every text and background pair the set names MUST reach 4.5:1 in light and in both dark scopes,
including the selected navigation label on Nextcloud 34's wash and on the solid fill of 32 and
33. A control border MUST reach 3:1 against a card.

#### Scenario: Light and dark pairs
@e2e exclude Static file check: tests/vitest/baarnTokenSet.spec.js computes each pair from the files
- GIVEN the light file, and the generated dark file with the overrides on top
- WHEN each named pair is measured
- THEN no pair MUST fall below its minimum

### Requirement: The Set Carries Layout Defaults
The entry's `layout` block MUST turn on the light workplace, the brand stripe, the soft selected
entry, the 264px navigation and the workplace header whose brand block draws the uploaded header
logo (`workplace_bar_logo: wordmark`). The set MUST size that logo as a 34px square with no gap
beyond the block's own, and MUST name the uploaded header logo, never a shipped image, as its
login watermark. An administrator's stored choice MUST win.

#### Scenario: Baarn resolves its layout
@e2e exclude Pure service logic: PHPUnit tests/Unit/Service/LayoutOptionsServiceTest.php
- GIVEN nothing stored
- WHEN the layout for `baarn` is resolved
- THEN it MUST be `light` with the stripe on the header and the login, the soft entry, a 264px
  navigation, the `workplace` header and the `wordmark` bar logo

#### Scenario: The bar logo is the board's arms
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (sizes the bar logo as the board's 34px arms with 10px to the organisation)
- GIVEN the `baarn` set and an uploaded header logo
- WHEN the workplace bar renders
- THEN the logo MUST be drawn in a 34 by 34 box with no extra gap before the organisation

#### Scenario: No uploaded logo, no watermark
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (names no image of its own for the watermark, only the uploaded header logo)
- GIVEN the `baarn` set and no uploaded header logo
- WHEN the login page renders
- THEN the watermark MUST resolve to `none`

### Requirement: The Set Is Restricted
The set MUST declare a restricted licence held by Gemeente Baarn, and MUST be refused until an
administrator confirms it.

#### Scenario: The licence gate lists Baarn
@e2e exclude Static file check: PHPUnit tests/Unit/ShippedSetLicencesTest.php
- GIVEN the shipped token sets
- WHEN the restricted sets are listed
- THEN the list MUST include `baarn`

### Requirement: Launchpad Headings Are Light And Blue
With the `baarn` set the launchpad page title, section headings and card titles MUST be drawn at
weight 300 in the set's primary blue, card titles on a 24px line, and launchpad cards MUST be
square. No other set MAY change.

#### Scenario: A card title
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (sets card titles light in the blue on the boards' 24px line)
- GIVEN the `baarn` set
- WHEN a launchpad page shows a card
- THEN its title MUST be weight 300 in `--nldesign-color-primary`, at least 4.5:1 on the card

#### Scenario: The page title and section headings
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (sets the page title and the section headings light in the blue)
- GIVEN the `baarn` set
- WHEN a launchpad page loads
- THEN its title and section headings MUST be weight 300 in `--nldesign-color-primary`

### Requirement: Baarn Tiles Take The Baarn Palette
With the `baarn` set the eight launchpad tile colours (`--sc-primary`, `--sc-primary-deep`,
`--sc-accent`, `--sc-accent-deep`, `--sc-work-ink`, `--sc-work-text`, `--sc-work-muted`,
`--sc-work-field`) MUST resolve to baarn.nl's blue, deep blue, gold, gold ink, ink, slate,
muted grey and field grey. No other set MAY change.

#### Scenario: A tile in the accent colour
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (names the eight tile colours in the Baarn palette)
- GIVEN the `baarn` set
- WHEN a launchpad tile stores the colour `accent`
- THEN it MUST draw in `--baarn-color-gold`, not the unthemed red

### Requirement: The Today Page Follows The LpToday Board
With the `baarn` set the launchpad welcome banner MUST be one flat panel in `--baarn-color-blue-deep`
without a background image, and the attention widget heading MUST be weight 300 in
`--nldesign-color-primary`. No other set MAY change.

#### Scenario: The welcome banner
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (draws the welcome banner flat in the deep blue, without the skyline)
- GIVEN the `baarn` set
- WHEN the Today page shows its welcome banner
- THEN the banner MUST be flat in the deep blue, white text at least 4.5:1

#### Scenario: The attention heading
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (sets the attention heading light in the blue like a card title)
- GIVEN the `baarn` set
- WHEN the attention widget shows its own heading
- THEN the heading MUST be weight 300 in `--nldesign-color-primary`

#### Scenario: The arms beside the title and the announcement card
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js
- GIVEN the baarn set is active and the administrator uploaded the arms as the header logo
- WHEN Pieter opens Today
- THEN the arms stand 52px high left of "Today" (`--nldesign-emblem-url` is the uploaded header logo)
- AND "More" is at weight 400, the banner square on all four corners
- AND the announcement card's title is light blue at weight 300

### Requirement: The Top Bar Is Square
With the `baarn` set the workplace bar MUST draw the search field, the icon buttons, the person's
initials and the bell's unread mark without rounded corners, and the unread mark MUST be the gold
of the arms. No other set MAY change.

#### Scenario: The bar's controls are square
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (squares the search field, the icon buttons and the initials)
- GIVEN the `baarn` set with the workplace header
- WHEN a page with the top bar loads
- THEN the search field, the bell, the contacts button, the create button and the initials MUST have a 0 radius

#### Scenario: The unread mark is gold
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (marks unread notifications with a square of the arms' gold)
- GIVEN the `baarn` set and an unread notification
- WHEN the bar draws the bell
- THEN its unread mark MUST be a square in `--baarn-color-gold`

### Requirement: The Create Button Uses The Set's Light Blue Pair
With the `baarn` set the top bar's [+] MUST draw the set's light primary as its fill and the
set's light-primary text colour as its plus, at least 4.5:1. No other set MAY change.

#### Scenario: The plus in the deep blue
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (draws the [+] as the set's light blue square with the deep blue plus, AA)
- GIVEN the `baarn` set
- WHEN the top bar draws its [+]
- THEN its fill MUST be `--nldesign-color-primary-light` and its plus `--nldesign-color-primary-light-text`

### Requirement: The App Navigation Follows The DqSidebar Board
With the `baarn` set the app navigation MUST draw a column 14px in from its sides with a 1px rule
on its end, a square 42px create button at regular weight, square 34px entries in 14px medium (the shell canon's row),
captions 10px into the column in the muted grey, and square counts in the gold with ink figures.
The selected entry's label MUST be the deep gold of the arms in the light scheme. No other set MAY
change.

#### Scenario: The column and its entries
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (draws the column 14px in with a rule on its end, so entries are 235px)
- GIVEN the `baarn` set
- WHEN an app with the library's navigation loads
- THEN the entries MUST be 235px wide, 34px high and square

#### Scenario: The selected entry
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (labels the entry you are on in the deep gold, readable on the gold wash)
- GIVEN the `baarn` set in the light scheme
- WHEN the navigation shows the entry you are on
- THEN its label and icon MUST be `--baarn-color-gold-ink` on the gold wash, at least 4.5:1

#### Scenario: The counts
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (counts in the gold with ink figures, AA)
- GIVEN the `baarn` set and an entry with a count
- WHEN the navigation draws it
- THEN the count MUST be a 22px square of the gold with ink figures, at least 4.5:1

### Requirement: The Apps Menu Is Square
With the `baarn` set the apps menu MUST draw its panel, tiles, app icons and Create chips without
rounded corners, its "Apps" title light (300) in the primary blue, and open with its edge at the
apps button. No other set MAY change.

#### Scenario: The square menu
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (squares the panel, the tiles, the app icons and the Create chips)
- GIVEN the `baarn` set
- WHEN the apps menu opens
- THEN the panel, the tiles, the app icons and the Create chips MUST have a 0 radius

#### Scenario: The title and the place
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (opens the panel at the apps button and titles it as a light blue heading)
- GIVEN the `baarn` set
- WHEN the apps menu opens
- THEN its title MUST be weight 300 in `--nldesign-color-primary` and the panel MUST be shifted 34px to the left of Nextcloud's place

### Requirement: Navigation Rows Hold The Board's Height
With the `baarn` set every navigation row MUST measure 34px (footer rows 40px) in 14px medium,
whatever height another rule gives a row, and group captions MUST use the board's grey, also over
the shared shell's caption colour.
No other set MAY change.

#### Scenario: The row height wins over the library's
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (holds every row at the board's height with :root strength)
- GIVEN the `baarn` set
- WHEN the navigation draws its rows
- THEN a row MUST be 34px high, a footer row 40px, and a row's label weight 500

#### Scenario: The caption grey
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (captions in the board's grey)
- GIVEN the `baarn` set in the light scheme
- WHEN a group caption is drawn
- THEN it MUST be #6F6F6F, at least 4.5:1 on white, and the muted text in the dark

### Requirement: The Set Arranges The Apps Menu
The `baarn` entry MUST carry an `app_menu` block whose first group lists the organisation's own
apps in the AppMenu board's order (launchpad, dossiq, pipelinq, decidiq, learniq, portaliq,
opencatalogi, thematiq), each with a Dutch and an English description, followed by a Nextcloud
group. No text in the block MAY name another municipality.

#### Scenario: The menu opens in the board's order
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (groups the organisation's own apps first, in the board's order, then Nextcloud)
- GIVEN the `baarn` set with the workplace header
- WHEN the apps menu opens
- THEN the installed apps of the first group MUST appear in the board's order with their descriptions

#### Scenario: The texts name Baarn
@e2e exclude Unit: vitest tests/vitest/baarnTokenSet.spec.js (speaks of Baarn, Dutch first, plain language, never of another municipality)
- GIVEN the `baarn` set
- WHEN the block's texts are read
- THEN none MUST name Zuiddrecht and each MUST have a Dutch and an English form

### Requirement: The baarn set draws the launchpad's status tags square
The baarn set MUST draw the status tags of a launchpad record list and the attention card's app tag as square tags,
20px tall, 12px 600 on an 8px side pad, with work in progress in the light blue and the deep blue text.

#### Scenario: Today's My cases card
- GIVEN the baarn set and a Today dashboard with a My cases card and a Today first card
- WHEN the dashboard renders
- THEN every status tag in My cases has radius 0, height 20px and font size 12px
- AND an in-progress tag has background #E8F2F9 and text #156299
- AND the Today first card's app tag has radius 0

### Requirement: The baarn set sets the More button's label at 400
The baarn set MUST draw the launchpad More button's label at font weight 400.

#### Scenario: The page header's More button
- GIVEN the baarn set and any launchpad dashboard
- WHEN the page renders
- THEN the More button's label has font weight 400

### Requirement: The baarn set draws an app tile as its launcher tiles
The baarn set MUST draw an app tile on a launchpad dashboard with square corners and filling its grid cell, as a launcher
tile in the same row.

#### Scenario: The department page's team tiles
- GIVEN the baarn set and a department dashboard with launcher tiles and app tiles in one row of 1 by 2 cells
- WHEN the dashboard renders
- THEN every tile in the row has the same width and height
- AND every tile has radius 0

### Requirement: The baarn set draws a people list's initials and status marks square
The baarn set MUST draw a people list's initials badge and its status dot with radius 0.

#### Scenario: The department page's colleagues
- GIVEN the baarn set and a people widget in list layout with initials and a status dot
- WHEN the widget renders
- THEN the initials badge has radius 0
- AND the status dot has radius 0

### Requirement: The baarn set draws every surface square
The baarn set MUST draw cards, panels, containers and tab panels with radius 0, and MUST leave the control radius of
buttons and fields and the radius of dialogs as they are.

#### Scenario: Cards on the case page and the start page
- GIVEN the baarn set, a Dossiq case page and the Launchpad start page
- WHEN the pages render
- THEN every card, widget and tab panel has square corners
- AND buttons and fields keep the set's control radius
- AND a dialog keeps its own radius
