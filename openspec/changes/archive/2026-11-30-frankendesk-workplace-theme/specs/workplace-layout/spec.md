# Delta for workplace-layout

## ADDED Requirements

### Requirement: The hairline bar draws the La Frankendesk Header board
While `css/header-hairline.css` is emitted, the top bar MUST be 64px high on the main background
with the light layout's 1px line under it. The brand block MUST show the set's logo
(`--nldesign-logo-url`, its dark variant in the dark) 30px high in place of the emblem, then a 1px
divider, the organisation and the app's name. The search MUST be drawn as a button: no fill, no edge,
the magnifier and its label in the main text colour, at the end of the bar. The app grid button MUST
be 44px square without a fill, its icon in the primary colour, with the light primary fill while its
menu is open. Pinned apps MUST have no fill, and the pinned app that is open (`aria-current="page"`)
MUST take the light primary fill and the primary text. The sheet MUST write no colour literal.

#### Scenario: The search is a button
@e2e exclude Rendered on a local Nextcloud 34 (php -S, sqlite) under La Frankendesk; static: tests/vitest/layoutOptions.spec.js keeps the sheet out of every design system
- GIVEN the set `frankendesk` and a signed-in page
- WHEN the bar renders
- THEN the search wrapper MUST have no fill and no edge, and the bar MUST be 64px high

### Requirement: Every word on the login card follows the language
While the light layout draws the login page, the card's words MUST be in one language: the language
this app resolves for the request. Besides the set's copy, the initial state MUST carry
`passwordLabel`, `rememberLabel` and `deviceLabel` in this app's translation of "Password",
"Remember me" and "Log in with a device", and `js/login-copy.js` MUST write them into the password
label, the Remember me switch and the device login button. A language this app has no translation
for MUST leave Nextcloud's own words; English MUST always get the English words. A set's
`password_label`, `remember_label` and `device_label` MUST win over these.

#### Scenario: A Dutch browser on Zuiddrecht
@e2e exclude Rendered on a local Nextcloud 34 with Accept-Language nl-NL; unit: PHPUnit LoginCopyServiceTest::testTheCardWordsFollowTheLanguage and vitest tests/vitest/loginCopy.spec.js
- GIVEN the set `zuiddrecht` and a browser asking for Dutch
- WHEN the login page renders
- THEN the password label MUST read "Wachtwoord", the switch "Onthoud mij" and the device login "Inloggen met een apparaat"

#### Scenario: A language without a translation
@e2e exclude Unit: PHPUnit LoginCopyServiceTest::testTheCardWordsFollowTheLanguage
- GIVEN a request in a language this app has not translated those words in
- WHEN the copy is provided
- THEN it MUST carry no `passwordLabel`, `rememberLabel` or `deviceLabel`

### Requirement: The login card may list the parts of the workplace
A `login` block MAY carry `sso_hint`, a line drawn under the SSO button and above the divider, and
`parts`, a list of `{label, icon}` with an optional `parts_label` naming the list. A part MUST be
drawn only when its label resolves in the page's language and its icon is one SVG path of commands
and numbers; at most eight parts MUST be drawn. `js/login-copy.js` MUST draw them under the card as
a `nav` with a list, each part a 40px tile with the icon and the label under it, once, and MUST
write every label as text.

#### Scenario: La Frankendesk's six parts
@e2e exclude Rendered on a local Nextcloud 34 under La Frankendesk; unit: PHPUnit LoginPartsTest and LoginCopyServiceTest::testLaFrankendeskShipsTheBoardsCopy, vitest tests/vitest/loginCopy.spec.js
- GIVEN the set `frankendesk` and a Dutch browser
- WHEN the login page renders
- THEN under the card MUST be Launchpad, Bestanden, Docs, Element, OpenProject and XWiki
- AND the SSO button MUST read "Inloggen met je account" with "Via Keycloak, het inlogsysteem van je organisatie" under it

#### Scenario: An icon that is not a path
@e2e exclude Unit: PHPUnit LoginPartsTest and vitest tests/vitest/loginCopy.spec.js
- GIVEN a part whose icon holds markup
- WHEN the parts are resolved
- THEN that part MUST be left out
