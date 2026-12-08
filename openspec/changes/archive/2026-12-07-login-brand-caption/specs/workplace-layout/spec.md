## ADDED Requirements

### Requirement: The login copy may name the organisation beside the logo
A token set's `login` block and the administrator's `login_copy` override MAY carry `brand_name` and
`brand_tagline`, each one string or a map from a language code to a string. On a login page drawn by
the light workplace, `js/login-copy.js` MUST draw them as text, once, in a caption
(`.thematiq-login-brand`, the name in `__name`, the tagline in `__tagline`) appended to the guest
header after its logo, and MUST mark the header `data-thematiq-login-brand`. Without either key it
MUST draw nothing and set no attribute. The caption's colour MUST come from
`--thematiq-login-brand-color`, the main text colour when unset.

#### Scenario: A ministry names itself beside the lint
@e2e exclude Static file check: Vitest tests/vitest/loginCopy.spec.js
- GIVEN the copy `{brandName: "Ministerie van Voorbeeldzaken", brandTagline: "werkplek voor beleid en wetgeving"}`
- WHEN the login page renders
- THEN the guest header MUST hold the logo and one caption with the two lines as text
- AND the header MUST carry `data-thematiq-login-brand`

#### Scenario: No brand keys, no change
@e2e exclude Static file check: Vitest tests/vitest/loginCopy.spec.js
- GIVEN copy without `brandName` and `brandTagline`
- WHEN the login page renders
- THEN no caption MUST be drawn and the header MUST NOT carry `data-thematiq-login-brand`

#### Scenario: The Rijkshuisstijl set carries the Rijk's words only
@e2e exclude Static file check: PHPUnit LoginCopyServiceTest
- GIVEN the `rijkshuisstijl` entry of token-sets.json
- THEN its layout MUST be the light workplace and its `login` block MUST carry no `brand_name` and no `aside`
- AND an override with `brand_name` MUST resolve as `brandName` beside the set's words

#### Scenario: The SignIn board
- GIVEN the ministry demo with the rijkshuisstijl set and its `login_copy` override
- WHEN `/login` renders at 1440 wide
- THEN the lint MUST hang from the top of the form column with the name and tagline beside it in lintblauw, the Dutch heading, the SSO button with its note, "of", the form, and the panel with two square figure cards and the blue Werkplek block on cool-grey 100
