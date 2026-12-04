# kvk-token-set Specification

## Purpose
How the restricted KVK token set (`kvk`) draws Nextcloud pages beyond its tokens, through `css/token-overrides/kvk.css`, so they follow the KVK boards on identity.conduction.nl.

## Requirements

### Requirement: The KVK sign-in form follows board kvk/SignIn's rhythm
With the `kvk` set active, the sign-in page MUST leave 36px between the intro and the SSO button, draw field labels 15px 500 on an 18px line, the remember-me label 15px, "Wachtwoord vergeten?" as an 18px link at the column edge, and the footer links regular.

#### Scenario: The form sits where the board draws it
@e2e exclude Static file check: tests/vitest/kvkSignInRhythm.spec.js reads the sheet
- GIVEN `css/token-overrides/kvk.css`
- WHEN the sign-in rules are read
- THEN the SSO block MUST get an 18px top margin on top of the column gap, the labels 15px 500, the lost-password link no block padding

#### Scenario: Other sets keep their sign-in page
@e2e exclude Static file check: the rules are only in the kvk override file
- GIVEN any set other than `kvk`
- WHEN the sign-in page loads
- THEN its form MUST look as before

### Requirement: The kvk set draws the Customize widgets button as board kvk/Dashboard
The kvk set SHALL draw launchpad's More button in its `customize` form as a bordered white 40px button with 4px corners,
a 1px border in the set's read-only control border, a 16px pencil and a 15px 500 label in the text colour. It SHALL NOT
change launchpad's plain More button.

#### Scenario: KCC page
- GIVEN the kvk set and a launchpad page whose title widget sets `menuButton: customize`
- WHEN the page renders
- THEN the "Widgets aanpassen" button is 40px high, white, with a 1px #bebebe border and 4px corners

#### Scenario: Other pages
- GIVEN a launchpad page without that option
- THEN its "Meer" button looks as before

### Requirement: The kvk pinned app names read in the body ink with titles on
With the kvk set and top bar titles on, the name of a pinned app that is not the open app MUST be drawn in the
set's body ink (#343434), not in the header colour.

#### Scenario: Dossiq open, titles on
- GIVEN the kvk set with top bar titles on, on a Dossiq page with Intranet, Dossiq, Pipelinq, Agenda and Mail pinned
- WHEN the top bar is drawn
- THEN the names Intranet, Pipelinq, Agenda and Mail MUST be #343434
- AND the name Dossiq MUST stay petrol

#### Scenario: Another set
- GIVEN the zuiddrecht set
- THEN the pin names MUST be drawn as before

### Requirement: The kvk pinned apps read in the body ink
With the kvk set, a pinned app in the top bar that is not the open app MUST be drawn in the set's body
ink (#343434, 400), and the bar's end MUST space its parts as board kvk/Header does.

#### Scenario: Dossiq open, four other pins
- GIVEN the kvk set on a Dossiq page with Intranet, Dossiq, Pipelinq, Agenda and Mail pinned
- WHEN the top bar is drawn
- THEN Intranet, Pipelinq, Agenda and Mail MUST be #343434
- AND Dossiq MUST stay petrol on the light petrol with the magenta foot line

#### Scenario: The bar's end
- GIVEN the kvk set with the written create button
- THEN the create button, the bell, contacts and the person MUST be 4px apart (8px after the create button)
- AND the search field MUST end 16px before the create button

#### Scenario: Another set
- GIVEN the zuiddrecht set
- THEN the pins and the bar's end MUST be drawn as before
