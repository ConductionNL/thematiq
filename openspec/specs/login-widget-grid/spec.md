# login-widget-grid Specification

## Purpose

TBD - created by archiving change login-widget-grid. Update Purpose after archive.

## Requirements

### Requirement: The Login Page Is A Fixed Form Cell And A Grid Of Public Widgets
A token set's `login` block (or the administrator's override) MAY carry `grid` with `formSide`
(`start` or `end`) and `widgets`, a list of `{id, widgetKey, gridX, gridY, gridWidth, gridHeight,
props}`. With a grid, the light workplace MUST draw the login form as one fixed cell that is always
present and the widgets on a 12-column `CnWidgetGrid` in `public` host mode beside it. A `login`
block with an `aside` and no `grid` MUST resolve to a grid of a `login-figures` and a
`login-feature` widget. A set with neither MUST NOT load the grid bundle.

#### Scenario: An aside keeps working as a grid

@e2e exclude covered by tests/Unit/Service/LoginGridTest.php::testAnAsideKeepsWorkingAsAGrid (phpunit)

- GIVEN a `login` block with an aside of two figures and a feature, and no grid
- WHEN the copy is resolved
- THEN `grid.widgets` MUST hold a `login-figures` widget with the two figures and a `login-feature` widget under it

#### Scenario: No grid, nothing new loads
@e2e exclude covered by tests/Unit/Service/LoginCopyServiceTest.php::testNoGridLoadsNoGridBundle (phpunit)
- GIVEN the zuiddrecht set, which has neither a grid nor an aside
- WHEN the login page loads
- THEN `js/vendor/loginGrid.js` MUST NOT be added and the page MUST be unchanged

#### Scenario: The form cell cannot be configured away
@e2e exclude covered by tests/Unit/Service/LoginGridTest.php::testAGridKeepsOnlyPublicWidgetsOnTheGrid (phpunit) and tests/vitest/loginGrid.spec.js::draws the panel once, with the aside markup, and marks the page (vitest)
- GIVEN an override whose widgets include a `login-form` entry or none at all
- WHEN the grid is resolved
- THEN the form MUST still be drawn once, in its fixed cell, and no widget MUST take its place

### Requirement: Login Widgets Are Public-Safe
Only the widget types `login-text`, `login-notice`, `login-links`, `login-image`, `login-figures`,
`login-feature` and `login-contact` MAY mount on the login page. A widget MUST NOT read user, case or
register data or call an endpoint that needs a session; its content MUST come from thematiq's
configuration only. Every administrator-entered value MUST reach the page as text; markdown MUST be
rendered to DOM nodes without `innerHTML`; link addresses MUST be a web address, a path on the
instance, `mailto:` or `tel:`, and an image source a web address or a path on the instance. An expired `login-text` and a `login-notice` outside its window MUST NOT be drawn.

#### Scenario: Markup is text
@e2e exclude covered by tests/vitest/loginWidgets.spec.js::draws markdown as elements, and HTML and script links as text (vitest)
- GIVEN a `login-text` widget whose markdown holds `<script>alert(1)</script>` and `[x](javascript:alert(1))`
- WHEN the login page draws it
- THEN no script element MUST be created and the link MUST NOT be drawn as a link

#### Scenario: An unknown type is inert
@e2e exclude covered by tests/Unit/Service/LoginGridTest.php::testAGridKeepsOnlyPublicWidgetsOnTheGrid (phpunit) and tests/vitest/loginGrid.spec.js::mounts only the public login widgets, and writes markup as text (vitest)
- GIVEN a widget with `widgetKey` `my-tasks`
- WHEN the grid is resolved
- THEN the server MUST drop it, and the page MUST NOT mount any component for it

#### Scenario: An expired notice disappears
@e2e exclude covered by tests/Unit/Service/LoginWidgetPropsTest.php::testTheGridResolvesTheNewTypes and ::testANoticeShowsInsideItsWindowOnly (phpunit)
- GIVEN a `login-notice` with `until` yesterday
- WHEN the grid is resolved
- THEN it MUST NOT be in `grid.widgets`

### Requirement: An Administrator Edits The Login Grid Per Set
The admin settings MUST offer, per token set, an editor that places, sizes, configures and removes
login widgets on the same grid component in its editable mode. Saving MUST go through an endpoint
that only an administrator may call, checked on the server, and MUST run the same validation as
the resolver. Resetting MUST restore the set's default grid.

#### Scenario: A non-administrator cannot save
@e2e exclude covered by tests/Unit/Controller/LoginGridControllerTest.php::testEveryMethodIsAdminOnly (phpunit; AuthorizedAdminSetting answers 403 before the method runs)
- GIVEN a logged-in user who is not an administrator
- WHEN they call `PUT /apps/thematiq/settings/login-grid/kvk`
- THEN the server MUST refuse with 403 and store nothing

#### Scenario: Refused fields are named

@e2e exclude covered by tests/Unit/Controller/LoginGridControllerTest.php::testUpdateChecksStoresAndDestroyRemoves and tests/Unit/Service/LoginGridValidatorTest.php::testRefusedFieldsAreNamed (phpunit)

- GIVEN an administrator saves a `login-links` widget with the address `javascript:alert(1)`
- WHEN the server validates the grid
- THEN it MUST refuse with 400 naming that field and store nothing

### Requirement: A Set May Ship A Default Login Grid
A token set MAY ship `login.grid` in token-sets.json. kvk MUST ship the kvk/SignIn board as its
default. Sets without a default MUST keep their login page unchanged.

#### Scenario: KvK draws its board
@e2e exclude covered by tests/Unit/Service/LoginGridKvkBoardTest.php (phpunit: the shipped grid, its two figures and the 560px column in the stylesheet; the rendered 1440 by 1020 layout is not measured)
- GIVEN the kvk set and no override
- WHEN the login page loads at 1440 by 1020
- THEN the form column MUST be 560px wide at the start, and the panel MUST hold two figure cards in a row and the Werkplek feature under them
