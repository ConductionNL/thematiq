# apps-menu-opening Specification

## Purpose
How the workplace apps menu opens and closes: a short pause on the pointer opens it, a click keeps it open, and the keyboard opens and closes it as before. With reduced motion asked for, it opens without animation.

## Requirements

### Requirement: The apps menu opens on hover and pins on click
In the workplace header, pointing a fine pointer at the grid button or the current-app button MUST
open the apps menu after a pause of about 150 ms, in a focused window only, and MUST show within 350 ms. A menu opened this way
MUST close about 180 ms after the pointer has left both the buttons and the menu. A click on a
button while the menu is open by hover MUST pin it: it MUST stay open when the pointer leaves, until
a click outside it, Escape or another click on the button. A menu opened by a click or by the
keyboard MUST behave as pinned. On a Nextcloud that opens the menu on hover by itself, the script
MUST NOT open it a second time. With `prefers-reduced-motion: reduce`, the menu MUST open and close
without a transition.

#### Scenario: Pointing opens, leaving closes
@e2e exclude covered by tests/vitest/appMenuOpening.spec.js::opens after a pause and closes when the pointer leaves (vitest): the hover timing is driven with fake timers in jsdom
- GIVEN a page with the workplace header
- WHEN the pointer rests on the grid button
- THEN the apps menu MUST open
- WHEN the pointer moves away from the button and the menu
- THEN the apps menu MUST close

#### Scenario: A click pins the menu
@e2e exclude covered by tests/vitest/appMenuOpening.spec.js::a click during a look pins the menu, and another click closes it and tests/vitest/appMenuOpening.spec.js::after a pinning click, Escape reaches the popover and the closed menu stays closed (vitest): closing on Escape is Nextcloud's own popover, the tests prove the script pins the menu and leaves Escape to it
- GIVEN the apps menu opened by pointing
- WHEN the grid button is clicked and the pointer moves away
- THEN the apps menu MUST stay open
- WHEN Escape is pressed
- THEN the apps menu MUST close

#### Scenario: Passing over the button does nothing
@e2e exclude a pointer passing within 150 ms is a timing detail; proven by tests/vitest/appMenuOpening.spec.js (a short pass does not open)
- GIVEN a page with the workplace header
- WHEN the pointer crosses the grid button in less than 150 ms
- THEN the apps menu MUST NOT open

#### Scenario: The keyboard opens and closes the menu
@e2e exclude covered by tests/vitest/appMenuOpening.spec.js::Enter on the grid button opens the menu as pinned, and Escape is left to the popover (vitest): moving focus into the menu and back to the button is Nextcloud's own popover, the test proves the script keeps a keyboard open and does not take Enter or Escape
- GIVEN focus on the grid button
- WHEN Enter is pressed
- THEN the apps menu MUST open with focus inside it
- WHEN Escape is pressed
- THEN the apps menu MUST close and focus MUST return to the grid button

#### Scenario: Reduced motion
@e2e exclude covered by tests/vitest/appMenuOpening.spec.js::the stylesheet turns transitions off under reduced motion (vitest)
- GIVEN `prefers-reduced-motion: reduce`
- WHEN the apps menu opens
- THEN it MUST appear without a transition

### Requirement: A set can move the apps menu sideways
The apps menu MUST open at Nextcloud's place unless the active set declares `--thematiq-app-menu-shift-x`; then the panel MUST move by that length, the popover's own placement unchanged.

#### Scenario: Default place
@e2e exclude covered by tests/vitest/appMenuShift.spec.js::moves the wrapper by the variable, default 0 (vitest)
- GIVEN a set that declares no `--thematiq-app-menu-shift-x`
- WHEN the apps menu opens
- THEN it MUST open where Nextcloud places it

#### Scenario: KVK opens the menu where board kvk/AppMenu draws it
@e2e exclude a stylesheet value, no page of its own; covered by tests/vitest/appMenuShift.spec.js::is set by the kvk, rijkshuisstijl and baarn sets only (vitest), which asserts the kvk set shifts the panel by -42px through the shift variable the menu stylesheet reads
- GIVEN the `kvk` set
- WHEN the apps menu opens
- THEN the panel MUST move 42px to the start (the board draws its left edge 124px left of the apps button, Nextcloud 82px) and the brand block MUST end at its caption
