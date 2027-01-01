# zuiddrecht-token-set Specification

## Purpose
Gemeente Zuiddrecht is a municipality that does not exist, so a demo or an acceptance environment never wears the house style of a real one. Its token set themes Nextcloud as a light workplace: a white top bar and navigation, a grey workspace with white cards, blue for actions, red for "you are here" and Fira Sans. This capability holds what the set declares and the contrast every text pair in it reaches.

## Requirements

### Requirement: The Set Declares The Zuiddrecht Palette
`css/tokens/zuiddrecht.css` MUST be one flat `:root` block on the `--nldesign-*` vocabulary. The
interactive colour MUST be blue #3669A5 with hover #234A78. Red #CC0000 MUST be the accent and
MUST NOT be the primary colour. The radius scale MUST be Nextcloud's: 8px for controls and 12px
for containers. `token-sets.json` MUST name the set `Gemeente Zuiddrecht` on the `nldesign` design
system with primary colour #3669A5, background colour #F5F6F8, a logo and a dark logo.

#### Scenario: The vocabulary audit passes
@e2e exclude covered by tests/Unit/TokenSetVocabularyTest.php::testEveryShippedSetIsCompleteOrAllowListed and tests/Unit/TokenSetVocabularyTest.php::testAllowlistIsEmpty (phpunit)
- GIVEN the shipped token sets
- WHEN the vocabulary audit runs
- THEN `zuiddrecht` MUST be complete: no missing required token, no name nothing reads, and a primary colour equal to the manifest's

#### Scenario: The set is selectable
@e2e exclude covered by tests/Unit/Service/TokenSetServiceSelectableTest.php::testEveryNamedShippedSetTheAuditPassesIsOfferedOnTheRealCatalogue (phpunit)
- GIVEN a fresh instance on the stock set
- WHEN the admin panel lists the selectable token sets
- THEN the list MUST include `zuiddrecht`

### Requirement: Every Text Pair Reaches AA
Every text and background pair the set names MUST reach 4.5:1, in light and in both dark scopes.
A control border MUST reach 3:1 against the control's fill.

#### Scenario: Light pairs
@e2e exclude Computed from the token files: tests/vitest/zuiddrechtTokenSet.spec.js resolves the cascade and computes each ratio
- GIVEN the light token file
- WHEN each named pair is computed
- THEN white on the primary, the primary on white and on the workspace, the text and the muted text on white and on the workspace, the navigation label on its wash, the badge number on the badge and each status pill label on its tint MUST reach 4.5:1

#### Scenario: Dark pairs
@e2e exclude Computed from the token files: tests/vitest/zuiddrechtTokenSet.spec.js reads the generated dark file and the set's overrides
- GIVEN the generated dark file and `css/token-overrides/zuiddrecht.css`
- WHEN each named pair is computed against the dark main background and the dark surface
- THEN each MUST reach 4.5:1

### Requirement: The Dark Workspace Sits Below The Cards
In the dark the page background MUST be dark, and the content surface MUST NOT be lighter than
the cards on it. `css/token-overrides/zuiddrecht.css` MUST set both for the two dark scopes, and
MUST leave the light scheme alone.

#### Scenario: The dark page is dark
@e2e exclude covered by tests/vitest/zuiddrechtTokenSet.spec.js::sets only the status tints in both dark scopes, and no colour in the light (vitest)
- GIVEN the set's overrides file and the generated dark variant `css/tokens/dark/zuiddrecht.css`
- WHEN the dark scopes of both are read
- THEN the overrides file MUST set no colour in either dark scope and no colour literal outside them
- AND the generated variant MUST set the page background, its text colour, the content surface (below the cards) and the status tints in both dark scopes

### Requirement: The Bundled Font Carries Four Weights
Fira Sans MUST be served in the weights 400, 500, 600 and 700, normal and italic, from the app's
own files, with the SIL Open Font License beside them.

#### Scenario: A weight the design uses is served
@e2e exclude covered by tests/vitest/zuiddrechtTokenSet.spec.js::css/systems/nldesign/fonts.css serves Fira Sans in 400, 500, 600 and 700, normal and italic (vitest)
- GIVEN `css/systems/nldesign/fonts.css`
- WHEN its `@font-face` rules are read
- THEN each of the four weights MUST have a rule whose file exists

### Requirement: The Wordmark Is Legible On The Login Card
The NL Design stylesheet draws a set's logo on the login card in a 40 by 32 pixel box.
`css/token-overrides/zuiddrecht.css` MUST give this set's wordmark 200 by 44 pixels there, and
MUST NOT change the box for any other set.

#### Scenario: The login logo is 200 pixels wide
@e2e exclude covered by tests/vitest/zuiddrechtTokenSet.spec.js::'follows the NL Design rule it overrides, selector for selector' and 'gives the wordmark 200 by 44 pixels, centred in the 100px above the form' (vitest): the NL Design login logo rule reads --thematiq-login-logo-box-width, which the set gives 200px
- GIVEN the set's overrides file
- WHEN the login logo rule is read
- THEN it MUST use the selectors of the NL Design login logo rule and set a width of 200px

### Requirement: The set declares the DqTokens type scale (REQ-TQZD-001)
`css/tokens/zuiddrecht.css` MUST declare `--nldesign-component-heading-1-font-size: 28px` for the page
title and `--nldesign-component-heading-3-font-size: 17px` for the card title, as the DqTokens board
draws them. It MUST NOT change Nextcloud's body text size (15 px) or its small text size (13 px), and
meta text MUST stay in the muted colour #5E6168.

#### Scenario: The sizes of DqTokens
@e2e exclude covered by tests/vitest/zuiddrechtWorkplaceTypeAndFocus.spec.js::sets the page title at 28px and the card title at 17px and tests/vitest/zuiddrechtWorkplaceTypeAndFocus.spec.js::leaves Nextcloud's text and small text sizes alone (vitest)
- GIVEN the shipped `zuiddrecht` set
- WHEN its declarations are read
- THEN the page title MUST be 28px and the card title 17px
- AND no declaration MUST set `--default-font-size` or `--font-size-small`

#### Scenario: A dashboard card title
@e2e exclude a declared type scale, the same on every dashboard: covered by tests/vitest/zuiddrechtWorkplaceTypeAndFocus.spec.js::sets the page title at 28px and the card title at 17px (vitest: the set declares --nldesign-component-heading-3-font-size 17px, the size a panel title takes)
- GIVEN the light workplace under Zuiddrecht
- WHEN the dashboard renders
- THEN a panel's title MUST be 17px

### Requirement: Keyboard focus shows a 2 px blue ring (REQ-TQZD-002)
In the light workplace under Zuiddrecht, every control that receives keyboard focus MUST show a 2 px
solid ring in the action blue #3669A5, always visible and never removed for keyboard focus. The ring
MUST reach at least 3:1 against white and against the workspace #F5F6F8. Focus by pointer MAY show no
ring where the app already leaves it out. The colour MUST be a token of the set, not a literal in a
layout sheet.

#### Scenario: Tabbing to a button
@e2e exclude covered by tests/vitest/zuiddrechtWorkplaceTypeAndFocus.spec.js::declares the ring as the opaque action blue and tests/vitest/zuiddrechtWorkplaceTypeAndFocus.spec.js::draws a 2px solid ring from the token, with the ring of the system and then Nextcloud's as fallback and tests/vitest/zuiddrechtWorkplaceTypeAndFocus.spec.js::reaches the same elements as the design system's ring, NcButton included, and not the login page (vitest)
- GIVEN the Zuiddrecht set and the light workplace
- WHEN a person tabs to a primary button on the dashboard
- THEN a 2px ring in #3669A5 MUST show around it

#### Scenario: Another set keeps its ring
@e2e exclude covered by tests/vitest/zuiddrechtWorkplaceTypeAndFocus.spec.js::leaves another set its own ring: rijkshuisstijl names no ring token and no Zuiddrecht blue, so the shared rule falls back as before (vitest)
- GIVEN the `rijkshuisstijl` set
- WHEN a person tabs to a button
- THEN the ring MUST be the one that set shows today

### Requirement: The zuiddrecht set draws an app tile as its launcher tiles
The zuiddrecht set MUST draw an app tile on a launchpad dashboard with square corners and filling its grid cell, as a launcher
tile in the same row.

#### Scenario: The department page's team tiles
@e2e exclude covered by tests/vitest/zuiddrechtTokenSet.spec.js::fills its cell on a launchpad dashboard and tests/vitest/zuiddrechtTokenSet.spec.js::draws cards, panels, tabs and containers square and leaves dialogs and controls alone (vitest)
- GIVEN the zuiddrecht set and a department dashboard with launcher tiles and app tiles in one row of 1 by 2 cells
- WHEN the dashboard renders
- THEN every tile in the row has the same width and height
- AND every tile has radius 0

### Requirement: The zuiddrecht set leaves a people list's initials and status marks round
The zuiddrecht set MUST NOT override the radius of a people list's initials badge or its status dot: both stay round, as
the library draws them and as the boards LpDepartment, LpToday and LpIntranet draw them.

#### Scenario: The department page's colleagues
@e2e exclude covered by tests/vitest/zuiddrechtTokenSet.spec.js::leaves a people list's initials badge and status dot round, as the library draws them (vitest)
- GIVEN the zuiddrecht set and a people widget in list layout with initials and a status dot
- WHEN the widget renders
- THEN the initials badge keeps the library's round radius
- AND the status dot keeps the library's round radius
- AND the overrides file sets no `border-radius` on either

### Requirement: Zuiddrecht draws the compact files list's names in the ink

The zuiddrecht set MUST draw the names of a compact files list on a launchpad page in `--color-main-text`, not in the
link colour, and MUST NOT set `--cn-files-row-padding-block`.

#### Scenario: Team files
- GIVEN the zuiddrecht set and a launchpad page with a compact files list
- THEN each file name is the set's ink, rgb(27, 28, 29)

@e2e exclude covered by tests/vitest/zuiddrechtTeamFilesInk.spec.js (vitest)

### Requirement: Zuiddrecht navigation rows follow the shell canon
In the zuiddrecht token set every row of the app navigation list MUST keep the shell canon's height of 34px with its
label at 14px, the same as every other app and set (same-shell-every-page); the set MUST NOT pin its own row height.
Footer rows keep 40px.

#### Scenario: The case app's navigation in Zuiddrecht
@e2e tests/e2e/spec-coverage/same-shell-every-page.spec.ts ("Files has the boards' navigation", in the zuiddrecht set)
- GIVEN the zuiddrecht token set is active
- WHEN a user opens an app with a navigation list
- THEN each navigation entry measures 34px high with its label at 14px

### Requirement: The zuiddrecht set draws every surface square
The zuiddrecht set MUST draw cards, panels, containers and tab panels with radius 0, and MUST leave the control radius of
buttons and fields and the radius of dialogs as they are.

#### Scenario: Cards on the case page and the start page
@e2e exclude covered by tests/vitest/zuiddrechtTokenSet.spec.js::draws cards, panels, tabs and containers square and leaves dialogs and controls alone and tests/vitest/zuiddrechtTokenSet.spec.js::reaches the cards past the NL Design theme and the board look (vitest)
- GIVEN the zuiddrecht set, a Dossiq case page and the Launchpad start page
- WHEN the pages render
- THEN every card, widget and tab panel has square corners
- AND buttons and fields keep the set's control radius
- AND a dialog keeps its own radius

#### Scenario: A card in the board look
@e2e exclude covered by tests/vitest/zuiddrechtBoardCardSquare.spec.js::redeclares the board card radius on the board look (vitest)
- GIVEN the zuiddrecht set and launchpad's notice card on the start page (a dashboard card in the board look)
- WHEN the page renders
- THEN the card has square corners, although the board look declares its own 12px card radius

#### Scenario: Pills stay round
@e2e exclude covered by tests/vitest/zuiddrechtBoardCardSquare.spec.js::keeps the announcement category a round pill (vitest)
- GIVEN the zuiddrecht set and an announcement card with its category chip
- WHEN the page renders
- THEN the chip is a round pill on the square card
