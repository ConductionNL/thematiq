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
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::is a restricted nldesign set with the primary and the workspace colour (vitest)
- GIVEN the shipped `baarn` entry and `css/tokens/baarn.css`
- WHEN the primary and the workspace colour are compared
- THEN the manifest's primary MUST equal `--nldesign-color-primary`
- AND its background MUST equal the content surface token

### Requirement: Baarn Is Square
Every radius token of the set MUST be `0px`, except `--nldesign-border-radius-pill`, which MUST
stay `100px`. No dark scope MUST redeclare a radius.

#### Scenario: Controls, cards and containers are square
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::is square like baarn.nl: 0 for controls, cards and containers, the pill stays round (vitest)
- GIVEN `css/tokens/baarn.css`
- WHEN the radius tokens are read
- THEN `--nldesign-border-radius`, `-small`, `-large`, `-rounded` and the website radii MUST be `0px`

### Requirement: Every Text Pair Reaches AA
Every text and background pair the set names MUST reach 4.5:1 in light and in both dark scopes,
including the selected navigation label on Nextcloud 34's wash and on the solid fill of 32 and
33. A control border MUST reach 3:1 against a card.

#### Scenario: Light and dark pairs
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::baarn: every text pair reaches AA (in the light, dark (system preference) and dark (explicit theme) scheme) (vitest)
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
@e2e exclude covered by tests/Unit/Service/LayoutOptionsServiceTest.php::testBaarnWearsTheLightLayoutAndTheSoftEntry (phpunit) and tests/vitest/baarnTokenSet.spec.js::carries the light layout, the stripe, the soft entry and the workplace bar as its layout defaults (vitest)
- GIVEN nothing stored
- WHEN the layout for `baarn` is resolved
- THEN it MUST be `light` with the stripe on the header and the login, the soft entry, a 264px
  navigation, the `workplace` header and the `wordmark` bar logo

#### Scenario: The bar logo is the board's arms
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::sizes the bar logo as the board's 34px arms with 10px to the organisation (vitest)
- GIVEN the `baarn` set and an uploaded header logo
- WHEN the workplace bar renders
- THEN the logo MUST be drawn in a 34 by 34 box with no extra gap before the organisation

#### Scenario: No uploaded logo, no watermark
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::names no image of its own for the watermark, only the uploaded header logo (vitest)
- GIVEN the `baarn` set and no uploaded header logo
- WHEN the login page renders
- THEN the watermark MUST resolve to `none`

### Requirement: The Set Is Restricted
The set MUST declare a restricted licence held by Gemeente Baarn, and MUST be refused until an
administrator confirms it.

#### Scenario: The licence gate lists Baarn
@e2e exclude covered by tests/Unit/ShippedSetLicencesTest.php::testTheRestrictedSetsAreTheAuditedOnes (phpunit)
- GIVEN the shipped token sets
- WHEN the restricted sets are listed
- THEN the list MUST include `baarn`

### Requirement: The Today Page Follows The LpToday Board
With the `baarn` set the launchpad welcome banner MUST be one flat panel in `--baarn-color-blue-deep`
without a background image, and the attention widget heading MUST be weight 300 in
`--nldesign-color-primary`. No other set MAY change.

#### Scenario: The welcome banner
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::draws the welcome banner flat in the deep blue, without the skyline and tests/vitest/baarnTokenSet.spec.js::keeps white readable on the deep blue (vitest)
- GIVEN the `baarn` set
- WHEN the Today page shows its welcome banner
- THEN the banner MUST be flat in the deep blue, white text at least 4.5:1

#### Scenario: The attention heading
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::sets the attention heading light in the blue like a card title (vitest)
- GIVEN the `baarn` set
- WHEN the attention widget shows its own heading
- THEN the heading MUST be weight 300 in `--nldesign-color-primary`

#### Scenario: The arms beside the title and the announcement card
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::draws the uploaded header logo as its emblem beside the page title, nothing without one and tests/vitest/baarnTokenSet.spec.js::sets the More button's label at 400 and tests/vitest/baarnTokenSet.spec.js::squares the welcome banner and the brand tiles and tests/vitest/baarnTokenSet.spec.js::sets the attention heading light in the blue like a card title (vitest)
- GIVEN the baarn set is active and the administrator uploaded the arms as the header logo
- WHEN Pieter opens Today
- THEN the arms stand 52px high left of "Today" (`--nldesign-emblem-url` is the uploaded header logo)
- AND "More" is at weight 400, the banner square on all four corners
- AND the announcement card's title is light blue at weight 300

### Requirement: Baarn draws the birthday day chips square in the board's colours
The baarn set MUST draw a launchpad people list's birthday day chips square, today's in the light blue with the deep blue text and the others in the light grey with the ink; no other set may change them.

#### Scenario: Birthdays on LpToday
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::draws the birthday day chips square, today in the light blue (vitest)
- GIVEN the baarn set and the Birthdays card with birthdayDay
- THEN Sanne's "Today" chip is square, light blue with deep blue text
- AND Kees's "Tomorrow" chip is square, light grey with ink text

### Requirement: Baarn draws neutral people initials in the light grey with the ink
The baarn set MUST define `--cn-people-initials-neutral-bg` as the light grey and `--cn-people-initials-neutral-fg`
as the ink on the launchpad app, and MUST NOT override the initials colours of a people widget that does not read them.

#### Scenario: An opted-in placement turns grey
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::defines the neutral initials token in the light grey with the ink and tests/vitest/baarnTokenSet.spec.js::pins the board colours the Today and department scenarios name (vitest)
- GIVEN the baarn set and a people placement whose initials read `var(--cn-people-initials-neutral-bg, var(--color-background-dark))`
- WHEN the list is drawn
- THEN its initials are #F0F1F3 with the ink

#### Scenario: A placement with its own colours keeps them
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::no longer overrides every people widget's initials (vitest)
- GIVEN the baarn set and the LpDepartment "Colleagues" placement
- WHEN the list is drawn
- THEN its initials keep the placement's light blue with the blue

### Requirement: Baarn draws the neutral status tag in the light grey
The baarn set MUST fill a non-solid `default` status badge in a launchpad status list in the light grey (#F0F1F3) with
the ink; no other set and no other app may change.

#### Scenario: A new work package on LpToday
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::draws a launchpad status list's default badge in the light grey with the ink and tests/vitest/baarnTokenSet.spec.js::pins the board colours the Today and department scenarios name (vitest)
- GIVEN the baarn set and a work packages placement that maps "New" to `default`
- THEN the "New" badge is filled #F0F1F3 with ink text

### Requirement: Baarn draws the weather card's condition icon in the board's amber
The baarn set MUST colour launchpad's weather condition icon #E0A030 through `--lp-weather-icon-color`; it MUST NOT change the set's warning colour, and no other set may change the icon.

#### Scenario: Weather on LpToday
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::'draws the weather sun in the board amber without touching the warning colour' (vitest)
- GIVEN the baarn set and the weather placement with `layout: row`
- THEN the condition icon is drawn in #E0A030
- AND baarn's `--color-warning` stays #7A4F00

### Requirement: Baarn draws the welcome banner's text as board LpToday
The baarn set MUST centre the launchpad welcome banner's text vertically on an 18px 20px inset with 6px between the
lines, and draw the greeting bold (700) at 24px on a 1.2 line in the banner's text colour, the kicker at 13px and the
line under it at 14px; no other set may change it.

#### Scenario: Good morning on LpToday
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::sets the banner text as the board: centred, 18px 20px, bold 24px greeting (vitest)
- GIVEN the baarn set and the Today page with the welcome banner
- THEN the greeting "Good morning, Pieter" is bold white at 24px
- AND the kicker starts 21px from the banner's left edge
- AND the three lines sit in the middle of the panel

### Requirement: The baarn set puts a card's own title icon 8px before the title
The baarn set MUST lay out a launchpad card header that starts with a title icon with an 8px gap between the icon and the
title, and no extra margin on the icon.

#### Scenario: The Today page's birthdays card
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::puts a launchpad card's own title icon 8px before the title (vitest)
- GIVEN the baarn set and a launchpad card with `content.titleIcon`
- WHEN the card renders
- THEN the title starts 8px after the 18px icon
- AND a card without a title icon keeps the header's gap

### Requirement: The baarn set draws the launchpad's status tags square
The baarn set MUST draw the status tags of a launchpad record list and the attention card's app tag as square tags,
20px tall, 12px 600 on an 8px side pad, with work in progress in the light blue and the deep blue text.

#### Scenario: Today's My cases card
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::draws a record list's status tags square, 20px, 12px 600 on an 8px pad and tests/vitest/baarnTokenSet.spec.js::draws work in progress in the light blue with the deep blue text, AA and tests/vitest/baarnTokenSet.spec.js::draws the attention card's app tag square in the light grey and tests/vitest/baarnTokenSet.spec.js::pins the board colours the Today and department scenarios name (vitest)
- GIVEN the baarn set and a Today dashboard with a My cases card and a Today first card
- WHEN the dashboard renders
- THEN every status tag in My cases has radius 0, height 20px and font size 12px
- AND an in-progress tag has background #E8F2F9 and text #156299
- AND the Today first card's app tag has radius 0

### Requirement: The baarn set sets the More button's label at 400
The baarn set MUST draw the launchpad More button's label at font weight 400.

#### Scenario: The page header's More button
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::sets the More button's label at 400 (vitest)
- GIVEN the baarn set and any launchpad dashboard
- WHEN the page renders
- THEN the More button's label has font weight 400

### Requirement: Baarn draws no rule under the header of a compact files card

The baarn set MUST leave out the header rule of a launchpad card that holds a compact files list and MUST place the first file 8px below the header, as board LpDepartment; no other set may change it.

#### Scenario: Team files on LpDepartment
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::drops the header rule of a compact files card and pulls the list 4px up (vitest)
- GIVEN the baarn set and a launchpad page with a compact files list
- THEN no line is drawn between the card title and the first file other than that file's own top rule
- AND the first file's text starts 21.5px below the title

### Requirement: Baarn sizes the compact files list's icon box to its icon

The baarn set MUST size the icon box of each row of a compact files list on a launchpad page to 18px by 18px; no other set may change it.

#### Scenario: Team files on LpDepartment (baarn sizes the compact files list's icon box to)
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::sizes the compact list's icon box to its 18px icon (vitest)
- GIVEN the baarn set and a launchpad page with a compact files list
- THEN each row's icon starts at the card's content edge (19px from the card's outer edge)
- AND each row is 46px high (12px, a 21px line, 12px and the 1px rule)

### Requirement: Baarn fills the people list initials in the light grey
The baarn set MUST fill a launchpad people list's initials badge in the light grey (#F0F1F3) with the ink, also when the placement sets its own initials colours; no other set may change them.

#### Scenario: Find a colleague on LpToday
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::defines the neutral initials token in the light grey with the ink and tests/vitest/baarnTokenSet.spec.js::no longer overrides every people widget's initials (vitest)
- GIVEN the baarn set and a people list placement with `--cn-people-list-initials-bg: var(--color-background-dark)`
- THEN each initials badge is filled #F0F1F3 with ink text

### Requirement: The baarn set draws an app tile as its launcher tiles
The baarn set MUST draw an app tile on a launchpad dashboard with square corners and filling its grid cell, as a launcher
tile in the same row.

#### Scenario: The department page's team tiles
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::fills its cell on a launchpad dashboard and tests/vitest/baarnTokenSet.spec.js::draws cards, panels, tabs and containers square and leaves dialogs and controls alone (vitest)
- GIVEN the baarn set and a department dashboard with launcher tiles and app tiles in one row of 1 by 2 cells
- WHEN the dashboard renders
- THEN every tile in the row has the same width and height
- AND every tile has radius 0

### Requirement: The baarn set draws a people list's initials and status marks square
The baarn set MUST draw a people list's initials badge and its status dot with radius 0.

#### Scenario: The department page's colleagues
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::draws a people list's initials badge and status dot with radius 0 (vitest)
- GIVEN the baarn set and a people widget in list layout with initials and a status dot
- WHEN the widget renders
- THEN the initials badge has radius 0
- AND the status dot has radius 0

### Requirement: Launchpad Headings Are Light And Blue
With the `baarn` set the launchpad page title, section headings and card titles MUST be drawn at
weight 300 in the set's primary blue, card titles on a 24px line, and launchpad cards MUST be
square. No other set MAY change.

#### Scenario: A card title
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::sets card titles light in the blue on the boards' 24px line and tests/vitest/baarnTokenSet.spec.js::keeps the blue readable on the white card (vitest)
- GIVEN the `baarn` set
- WHEN a launchpad page shows a card
- THEN its title MUST be weight 300 in `--nldesign-color-primary`, at least 4.5:1 on the card

#### Scenario: The page title and section headings
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::sets the page title and the section headings light in the blue (vitest)
- GIVEN the `baarn` set
- WHEN a launchpad page loads
- THEN its title and section headings MUST be weight 300 in `--nldesign-color-primary`

### Requirement: Baarn Tiles Take The Baarn Palette
With the `baarn` set the eight launchpad tile colours (`--sc-primary`, `--sc-primary-deep`,
`--sc-accent`, `--sc-accent-deep`, `--sc-work-ink`, `--sc-work-text`, `--sc-work-muted`,
`--sc-work-field`) MUST resolve to baarn.nl's blue, deep blue, gold, gold ink, ink, slate,
muted grey and field grey. No other set MAY change.

#### Scenario: A tile in the accent colour
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::names the eight tile colours in the Baarn palette (vitest)
- GIVEN the `baarn` set
- WHEN a launchpad tile stores the colour `accent`
- THEN it MUST draw in `--baarn-color-gold`, not the unthemed red

### Requirement: Baarn draws the compact files list as board LpDepartment

The baarn set MUST draw the names of a compact files list on a launchpad page in `--baarn-color-ink` and MUST set `--cn-files-row-padding-block: 12px` on it; no other set may set that variable.

#### Scenario: Team files
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::sets the compact rows to 12px above and below and tests/vitest/baarnTokenSet.spec.js::draws the file names in the ink, with two ids against the link rule and tests/vitest/baarnTokenSet.spec.js::pins the board colours the Today and department scenarios name (vitest)
- GIVEN the baarn set and a launchpad page with a compact files list
- THEN each file name is rgb(51, 51, 51) and each row has 12px above and below its text

### Requirement: The Top Bar Is Square
With the `baarn` set the workplace bar MUST draw the search field, the icon buttons, the person's
initials and the bell's unread mark without rounded corners, and the unread mark MUST be the gold
of the arms. No other set MAY change.

#### Scenario: The bar's controls are square
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::squares the search field, the icon buttons and the initials (vitest)
- GIVEN the `baarn` set with the workplace header
- WHEN a page with the top bar loads
- THEN the search field, the bell, the contacts button, the create button and the initials MUST have a 0 radius

#### Scenario: The unread mark is gold
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::marks unread notifications with a square of the arms' gold (vitest)
- GIVEN the `baarn` set and an unread notification
- WHEN the bar draws the bell
- THEN its unread mark MUST be a square in `--baarn-color-gold`

### Requirement: The Create Button Uses The Set's Light Blue Pair
With the `baarn` set the top bar's [+] MUST draw the set's light primary as its fill and the
set's light-primary text colour as its plus, at least 4.5:1. No other set MAY change.

#### Scenario: The plus in the deep blue
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::draws the [+] as the set's light blue square with the deep blue plus, AA (vitest)
- GIVEN the `baarn` set
- WHEN the top bar draws its [+]
- THEN its fill MUST be `--nldesign-color-primary-light` and its plus `--nldesign-color-primary-light-text`

### Requirement: The App Navigation Follows The DqSidebar Board
With the `baarn` set the app navigation MUST draw a column 14px in from its sides with a 1px rule
on its end, a square 42px create button at regular weight, square 34px entries in 14px medium,
captions 10px into the column in the muted grey, and square counts in the gold with ink figures.
The selected entry's label MUST be the deep gold of the arms in the light scheme. No other set MAY
change.

#### Scenario: The column and its entries
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::draws the column 14px in with a rule on its end, so entries are 235px (vitest)
- GIVEN the `baarn` set
- WHEN an app with the library's navigation loads
- THEN the entries MUST be 235px wide, 34px high and square

#### Scenario: The selected entry
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::labels the entry you are on in the deep gold, readable on the gold wash (vitest)
- GIVEN the `baarn` set in the light scheme
- WHEN the navigation shows the entry you are on
- THEN its label and icon MUST be `--baarn-color-gold-ink` on the gold wash, at least 4.5:1

#### Scenario: The counts
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::'counts in the gold with ink figures, AA' and 'squares the create button, the entries, the settings row and the counts' (vitest)
- GIVEN the `baarn` set and an entry with a count
- WHEN the navigation draws it
- THEN the count MUST be a 22px square of the gold with ink figures, at least 4.5:1

### Requirement: The Apps Menu Is Square
With the `baarn` set the apps menu MUST draw its panel, tiles, app icons and Create chips without
rounded corners, its "Apps" title light (300) in the primary blue, and open with its edge at the
apps button. No other set MAY change.

#### Scenario: The square menu
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::squares the panel, the tiles, the app icons and the Create chips (vitest)
- GIVEN the `baarn` set
- WHEN the apps menu opens
- THEN the panel, the tiles, the app icons and the Create chips MUST have a 0 radius

#### Scenario: The title and the place
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::opens the panel at the apps button and titles it as a light blue heading (vitest)
- GIVEN the `baarn` set
- WHEN the apps menu opens
- THEN its title MUST be weight 300 in `--nldesign-color-primary` and the panel MUST be shifted 34px to the left of Nextcloud's place

### Requirement: Navigation Rows Hold The Board's Height
With the `baarn` set every navigation row MUST measure the shell canon's 34px (footer rows 40px
in 15px) in 14px medium (decision 5 Dec 2026 11:10Z, board DqSidebar redrawn in design-system#1378),
whatever height the component library gives a row, and group captions MUST use the board's grey.
No other set MAY change.

#### Scenario: The row height wins over the library's
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::holds every row at the shell canon's 34px with :root strength (vitest)
- GIVEN the `baarn` set and a library that draws a row 34px high
- WHEN the navigation draws its rows
- THEN a row MUST be 34px high, a footer row 40px, and a row's label weight 500

#### Scenario: The caption grey
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::captions in the board's grey, AA on white, and in the muted text in the dark (vitest)
- GIVEN the `baarn` set in the light scheme
- WHEN a group caption is drawn
- THEN it MUST be #6F6F6F, at least 4.5:1 on white, and the muted text in the dark

### Requirement: The baarn set writes a launchpad stat alert note in the accent ink
The baarn set MUST draw a launchpad stat tile's note with `noteVariant: 'error'` in the gold ink `--baarn-color-gold-ink`.

#### Scenario: The Start page's dossiq tile
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::writes a launchpad stat note with the error variant in the gold ink and tests/vitest/baarnTokenSet.spec.js::pins the board colours the Today and department scenarios name (vitest)
- GIVEN the baarn set and the My work dossiq tile with `note: '3 deadlines this week'` and `noteVariant: 'error'`
- WHEN the tile renders
- THEN the note is written in #7A4F00
- AND an error caption outside a launchpad stat tile keeps the error colour

### Requirement: The baarn set frames a launchpad people picture
The baarn set MUST give a launchpad people list drawn with `listAvatar: 'picture'` a 2px frame in the main background,
a 1px ring in the hairline colour, square corners and 14px initials.

#### Scenario: The Today page's new colleagues
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::frames a launchpad people picture with a white border and a hairline ring, square (vitest)
- GIVEN the baarn set and the New colleagues placement with `listAvatar: 'picture'` and a 44px badge
- WHEN the card renders
- THEN each row starts with a square 48px tile with a white frame and a hairline ring
- AND a placement with plain `listAvatar: 'initials'` keeps its badge

### Requirement: The Set Arranges The Apps Menu
The `baarn` entry MUST carry an `app_menu` block whose first group lists the organisation's own
apps in the AppMenu board's order (launchpad, dossiq, pipelinq, decidiq, learniq, portaliq,
opencatalogi, thematiq), each with a Dutch and an English description, followed by a Nextcloud
group. No text in the block MAY name another municipality.

#### Scenario: The menu opens in the board's order
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::"groups the organisation's own apps first, in the board's order, then Nextcloud" (vitest)
- GIVEN the `baarn` set with the workplace header
- WHEN the apps menu opens
- THEN the installed apps of the first group MUST appear in the board's order with their descriptions

#### Scenario: The texts name Baarn
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::speaks of Baarn, Dutch first, plain language, never of another municipality (vitest)
- GIVEN the `baarn` set
- WHEN the block's texts are read
- THEN none MUST name Zuiddrecht and each MUST have a Dutch and an English form

### Requirement: The baarn set draws every surface square
The baarn set MUST draw cards, panels, containers and tab panels with radius 0, and MUST leave the control radius of
buttons and fields and the radius of dialogs as they are.

#### Scenario: Cards on the case page and the start page
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::draws cards, panels, tabs and containers square and leaves dialogs and controls alone (vitest)
- GIVEN the baarn set, a Dossiq case page and the Launchpad start page
- WHEN the pages render
- THEN every card, widget and tab panel has square corners
- AND buttons and fields keep the set's control radius
- AND a dialog keeps its own radius

### Requirement: Dossiq Is Square
With the `baarn` set Dossiq's content, sidebar, dialogs and popovers MUST draw every corner square,
except circles and pills (avatars, chips, pills, badges, counters, dots, radios, loaders), as the
baarn boards' `shape: "square"`. No other set and no other app MAY change.

#### Scenario: The case page is square
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::squares every corner in Dossiq's content, sidebar and dialogs (vitest)
- GIVEN the `baarn` set
- WHEN Dossiq shows a case page or opens a dialog
- THEN its buttons, cards, stage bars and dialog options MUST have a 0 radius

#### Scenario: The round marks stay round
@e2e exclude covered by tests/vitest/baarnTokenSet.spec.js::keeps the round marks round: avatars, chips, pills, badges, radios, loaders (vitest)
- GIVEN the `baarn` set
- WHEN Dossiq draws an avatar, a chip or a radio
- THEN it MUST keep its own radius
