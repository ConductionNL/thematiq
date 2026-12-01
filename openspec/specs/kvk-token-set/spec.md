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
