## MODIFIED Requirements

### Requirement: The workplace header shows the name and the role
While `header-workplace` is emitted for a signed-in person, the page MUST carry the initial state
`thematiq/header-user` with the person's display name and the value of their profile's `role`
property (empty when none), and MUST load `js/header-user.js`. The script MUST write both as text,
MUST mark the label `aria-hidden`, MUST leave Nextcloud's menu button and its name in place, and
MUST show the name alone when the role is empty. With nobody signed in, nothing MUST be emitted. A
failure MUST be logged and MUST leave the bar with Nextcloud's avatar. The label's words MUST sit
in a column of 150px at most, the name and the role each ending in an ellipsis, so a long role never
pushes the search field under 160px or folds a pin; the menu button's `title` MUST carry the full
name and, when there is one, the role.

#### Scenario: The board's person
@e2e exclude Live-checked on :8080 with a role set through `occ user:profile`; unit: PHPUnit HeaderUserServiceTest and vitest tests/vitest/headerUser.spec.js
- GIVEN Pieter Jansen, whose profile role is "Woo-coördinator"
- WHEN a page renders with the workplace bar
- THEN the bar MUST show "PJ", "Pieter Jansen" and "Woo-coördinator"

#### Scenario: No role
@e2e exclude Unit: vitest tests/vitest/headerUser.spec.js
- GIVEN a person without a profile role
- WHEN the bar renders
- THEN it MUST show the initials and the name only

#### Scenario: A long role
@e2e exclude Static file check: tests/vitest/headerWorkplace.spec.js reads the rules; the title: tests/vitest/headerUser.spec.js
- GIVEN Ellen Vink, whose profile role is "Kantoor en personeelszaken", on a bar with six titled pins and the written button Nieuwe medewerker
- WHEN the bar renders at 1440
- THEN the label's words MUST be cut at 150px with an ellipsis, the search field MUST keep 160px and no pin MUST fold, and the menu button's title MUST read "Ellen Vink, Kantoor en personeelszaken"
