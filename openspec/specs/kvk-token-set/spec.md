# kvk-token-set Specification

## Purpose
How the restricted KVK token set (`kvk`) draws Nextcloud pages beyond its tokens, through `css/token-overrides/kvk.css`, so they follow the KVK boards on identity.conduction.nl.

## Requirements

### Requirement: The KVK sign-in form follows board kvk/SignIn's rhythm
With the `kvk` set active, the sign-in page MUST leave 36px between the intro and the SSO button, draw field labels 15px 500 on an 18px line, the remember-me label 15px, "Wachtwoord vergeten?" as an 18px link at the column edge, and the footer links regular.

#### Scenario: The form sits where the board draws it
@e2e exclude covered by tests/vitest/kvkSignInRhythm.spec.js::leaves 36px between the intro and the SSO button and tests/vitest/kvkSignInRhythm.spec.js::draws the field labels 15px 500 on an 18px line and tests/vitest/kvkSignInRhythm.spec.js::draws "Wachtwoord vergeten?" as a bare 18px link (vitest)
- GIVEN `css/token-overrides/kvk.css`
- WHEN the sign-in rules are read
- THEN the SSO block MUST get an 18px top margin on top of the column gap, the labels 15px 500, the lost-password link no block padding

#### Scenario: Other sets keep their sign-in page
@e2e exclude covered by tests/vitest/setScopedBoardRules.spec.js::no shared stylesheet reads a --%s- token, so every other set keeps its look (vitest) and tests/Unit/Service/CssInjectionServiceTest.php::testASetWithoutElementOverridesLoadsNothingExtra (phpunit)
- GIVEN any set other than `kvk`
- WHEN the sign-in page loads
- THEN its form MUST look as before

### Requirement: The kvk set draws the Customize widgets button as board kvk/Dashboard
The kvk set SHALL draw launchpad's More button in its `customize` form as a bordered white 40px button with 4px corners,
a 1px border in the set's read-only control border, a 16px pencil and a 15px 500 label in the text colour. It SHALL NOT
change launchpad's plain More button.

#### Scenario: KCC page
@e2e exclude covered by tests/vitest/kvkCustomizeWidgetsButton.spec.js::is a bordered white 40px button with 4px corners and a 15px 500 label (vitest)
- GIVEN the kvk set and a launchpad page whose title widget sets `menuButton: customize`
- WHEN the page renders
- THEN the "Widgets aanpassen" button is 40px high, white, with a 1px #bebebe border and 4px corners

#### Scenario: Other pages
@e2e exclude covered by tests/vitest/kvkCustomizeWidgetsButton.spec.js::leaves the plain More button alone (vitest)
- GIVEN a launchpad page without that option
- THEN its "Meer" button looks as before

### Requirement: The kvk pinned app names read in the body ink with titles on
With the kvk set and top bar titles on, the name of a pinned app that is not the open app MUST be drawn in the
set's body ink (#343434), not in the header colour.

#### Scenario: Dossiq open, titles on
@e2e exclude covered by tests/vitest/kvkPinsBodyInk.spec.js::'draws every pin but the open one, and its name span, in the body ink token' and 'the body ink token is #343434', and tests/vitest/kvkHeader.spec.js::'marks the open app in light petrol, petrol text and a magenta foot line' (vitest)
- GIVEN the kvk set with top bar titles on, on a Dossiq page with Intranet, Dossiq, Pipelinq, Agenda and Mail pinned
- WHEN the top bar is drawn
- THEN the names Intranet, Pipelinq, Agenda and Mail MUST be #343434
- AND the name Dossiq MUST stay petrol

#### Scenario: Another set
@e2e exclude covered by tests/vitest/kvkPinsBodyInk.spec.js::'no shared sheet and no other set uses the kvk ink, so zuiddrecht draws its pins as before' (vitest)
- GIVEN the zuiddrecht set
- THEN the pin names MUST be drawn as before

### Requirement: The kvk pinned apps read in the body ink
With the kvk set, a pinned app in the top bar that is not the open app MUST be drawn in the set's body
ink (#343434, 400), and the bar's end MUST space its parts as board kvk/Header does.

#### Scenario: Dossiq open, four other pins
@e2e exclude covered by tests/vitest/kvkPinsBodyInk.spec.js::'draws every pin but the open one, and its name span, in the body ink token' and 'the body ink token is #343434', and tests/vitest/kvkHeader.spec.js::'marks the open app in light petrol, petrol text and a magenta foot line' (vitest)
- GIVEN the kvk set on a Dossiq page with Intranet, Dossiq, Pipelinq, Agenda and Mail pinned
- WHEN the top bar is drawn
- THEN Intranet, Pipelinq, Agenda and Mail MUST be #343434
- AND Dossiq MUST stay petrol on the light petrol with the magenta foot line

#### Scenario: The bar's end
@e2e exclude covered in part by tests/vitest/kvkHeader.spec.js::spaces the bar's end 4px apart and ends the field 16px before the create button (vitest: the stylesheet's 4px gap, and the field's 12px end margin that with the gap makes 16px before the create button). Not asserted: the 8px after the create button, since the 8px end margin the set declares on it is added to the 4px gap, and the rendered positions in a browser
- GIVEN the kvk set with the written create button
- THEN the create button, the bell, contacts and the person MUST be 4px apart (8px after the create button)
- AND the search field MUST end 16px before the create button

#### Scenario: Another set (kvk pinned apps read in the body ink)
@e2e exclude covered by tests/vitest/kvkPinsBodyInk.spec.js::'no shared sheet and no other set uses the kvk ink, so zuiddrecht draws its pins as before' and tests/vitest/kvkHeader.spec.js::'leaves the shared bar alone: other sets keep 68px and the round plus' (vitest)
- GIVEN the zuiddrecht set
- THEN the pins and the bar's end MUST be drawn as before

### Requirement: The Mijn KVK case tiles take the board's measures
The kvk token set MUST give case tiles the values of board kvk-PtHome.

#### Scenario: Fenna's case tiles
@e2e exclude covered by tests/vitest/kvkMyKvkAccountTokens.spec.js::stands Fenna's case tiles 20px apart, at least 196px high with padding 20, a done step in #1e6b34 and her turn in #aa418c (vitest)
- GIVEN the kvk set and a cases block with `display` "tile"
- WHEN Fenna opens /mijn
- THEN the tiles stand 20px apart, each at least 196px high with padding 20
- AND a done step segment is #1e6b34 and her turn's segment #aa418c

### Requirement: The Mijn KVK footer takes the board's brand column and text
The kvk set MUST draw the portal footer's logo at 116x32 without the portal's name under it, its line light, the contact lines and links at 15px and the bottom line light at x 138 on a 1440px screen. Other sets MUST keep the header logo's size for the footer logo.

#### Scenario: Mijn KVK footer
- GIVEN the kvk set and portaliq with footer-brand-column-measures
- WHEN a visitor opens any Mijn KVK page
- THEN the footer's first row starts at x 114 with "Vraag over je inschrijving ..."

#### Scenario: Another set (mijn KVK footer takes the board's brand column and)
@e2e exclude the footer size is a custom-property fallback chain, no page of its own; covered by tests/vitest/kvkFooterLogoOtherSet.spec.js::gives the zuiddrecht footer logo its header logo's size (vitest)
- GIVEN the zuiddrecht set
- WHEN a resident opens the portal
- THEN the footer logo has the header logo's size, as before

### Requirement: The Mijn KVK task rows take the board's measures
The kvk token set MUST give the own area's task rows, badges and buttons the values of board kvk-PtHome.

#### Scenario: Fenna's first task
@e2e exclude covered by tests/vitest/kvkMyKvkAccountTokens.spec.js::draws Fenna's first task with a 24px 'Wacht op jou' badge at 13px 500 in #8a4b00 on #fff3e0, and a 44px plain button with a 2px edge (vitest)
- GIVEN the kvk set and portaliq with task-rows-measures
- WHEN Fenna opens /mijn
- THEN the badge "Wacht op jou" is 24px high, 13px weight 500, #8a4b00 on #fff3e0
- AND "Document toevoegen" is 44px high with a 2px edge and no underline
