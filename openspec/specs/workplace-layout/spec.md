# workplace-layout Specification

## Purpose
The workplace layout is the light layout option that draws Nextcloud the way the workplace designs show it: content as cards on a quiet surface and a top bar of its own. This capability covers the header style option, the workplace header that shows the signed-in person's name and role, and the standard apps (Dashboard, Files and Settings) drawn as cards on that surface. Each part is a layout option an administrator turns on, and none of it applies while the option is off.

## Requirements

### Requirement: The header style is a layout option
The app MUST store a header style in the app config under `header_style`: `default`, `workplace`,
`hairline`, `dark` or the empty value for "follow the theme". `POST /settings/layout` MUST store it,
MUST refuse an unknown value with HTTP 400 and store nothing, and MUST audit a change. A token
set's `layout` block MAY name it; with nothing stored the set's value applies, and a set that names
none resolves to `default`. The configuration bundle MUST carry it as `config.layoutOptions.headerStyle`.

#### Scenario: Zuiddrecht wears the workplace bar
@e2e exclude covered by tests/Unit/Service/LayoutOptionsServiceTest.php::testZuiddrechtWearsTheWorkplaceBarWithNothingStored (phpunit)
- GIVEN no stored choice and the active set `zuiddrecht`
- WHEN the stylesheets are resolved
- THEN `header-workplace` MUST be among them, after `workplace-layout`

#### Scenario: The workplace bar needs the light layout
@e2e exclude covered by tests/Unit/Service/LayoutOptionsServiceTest.php::testTheWorkplaceHeaderNeedsTheLightLayout (phpunit)
- GIVEN the header style `workplace`
- WHEN the workplace layout resolves to `default`
- THEN `header-workplace` MUST NOT be emitted

#### Scenario: La Frankendesk wears the hairline bar
@e2e exclude the list is resolved by the service, not drawn by a page; covered by tests/Unit/Service/LayoutOptionsServiceTest.php::testLaFrankendeskWearsTheHairlineBar (phpunit)
- GIVEN no stored choice and the active set `frankendesk`
- WHEN the stylesheets are resolved
- THEN they MUST be `workplace-layout`, `header-workplace`, `header-hairline`, `navigation-width`, `navigation-active-rail`, `navigation-entry-flat`, `navigation-settings-icon-filled`, `surface-corners-square` and `page-watermark`, in that order

#### Scenario: Every other shipped set keeps Nextcloud's bar
@e2e exclude the values are read from the stylesheet and token-sets.json, not from a rendered page; vitest tests/vitest/workplaceLayoutSheet.spec.js::Scenario: Every other shipped set keeps Nextcloud's bar, only the sets with the newer layout defaults name a header style
- GIVEN no stored choice
- WHEN the header style is resolved for every shipped set except those that carry the newer layout defaults (`frankendesk`, `zuiddrecht`, `conduction-new`, `baarn`, `zeeland`, `kvk`, `zuidwaard`, `rijkshuisstijl`, `commonground`, `officeeu` and `proxyservices`)
- THEN it MUST be `default`

### Requirement: The workplace header shows the name and the role
While `header-workplace` is emitted for a signed-in person, the page MUST carry the initial state
`thematiq/header-user` with the person's display name and the value of their profile's `role`
property (empty when none), and MUST load `js/header-user.js`. The script MUST write both as text,
MUST mark the label `aria-hidden`, MUST leave Nextcloud's menu button and its name in place, and
MUST show the name alone when the role is empty. With nobody signed in, nothing MUST be emitted. A
failure MUST be logged and MUST leave the bar with Nextcloud's avatar. The label's words MUST sit
in a column of 150px at most, the name and the role each ending in an ellipsis, so a long role never
pushes the search field under 160px or folds a pin; the menu button's `title` MUST carry the full
name and, when there is one, the role. The profile holds one role in one language: when the
person's user setting `thematiq/role_translations` (a JSON map of language code to role) names the
page's language, or its base language, the bar MUST show that role instead.

#### Scenario: The board's person
@e2e tests/e2e/spec-coverage/workplace-header-user.spec.ts; also tests/vitest/headerUser.spec.js::'puts the initials, the name and the role first in the account menu, hidden from assistive technology' and tests/Unit/Service/HeaderUserServiceTest.php::testTheNameAndTheRoleAreHandedToTheScript (vitest, phpunit)
- GIVEN Pieter Jansen, whose profile role is "Woo-coördinator"
- WHEN a page renders with the workplace bar
- THEN the bar MUST show "PJ", "Pieter Jansen" and "Woo-coördinator"

#### Scenario: No role
@e2e tests/e2e/spec-coverage/workplace-header-user.spec.ts; also tests/vitest/headerUser.spec.js::'shows the name alone when the profile names no role' and tests/Unit/Service/HeaderUserServiceTest.php::testWithoutARoleTheNameStandsAlone (vitest, phpunit)
- GIVEN a person without a profile role
- WHEN the bar renders
- THEN it MUST show the initials and the name only

#### Scenario: The role in the page's language
@e2e tests/e2e/spec-coverage/workplace-header-user.spec.ts; also tests/Unit/Service/HeaderUserServiceTest.php::testTheRoleTranslationsNameTheRoleInThePagesLanguage (phpunit)
- GIVEN Sanne Verhoeven, whose profile role is "Registratiemedewerker" and whose role translations are `{"en": "Registration officer"}`
- WHEN a page renders with the workplace bar in English, and later in Dutch
- THEN the bar MUST show "Registration officer" in English and "Registratiemedewerker" in Dutch

#### Scenario: A long role
@e2e tests/e2e/spec-coverage/workplace-header-user.spec.ts; also tests/vitest/headerUser.spec.js::"carries the full name and role as the menu button's title, for a label the sheet cuts at 150px" and tests/vitest/headerWorkplace.spec.js::'keeps the words of the person in a 150px column, the name and the role each ending in an ellipsis' (vitest)
- GIVEN Ellen Vink, whose profile role is "Kantoor en personeelszaken", on a bar with six titled pins and the written button Nieuwe medewerker
- WHEN the bar renders at 1440
- THEN the label's words MUST be cut at 150px with an ellipsis, the search field MUST keep 160px and no pin MUST fold, and the menu button's title MUST read "Ellen Vink, Kantoor en personeelszaken"

### Requirement: The Light Layout Draws The Standard Apps As Cards On The Surface
While the layout is `light`, the dashboard's panels MUST be cards: the container radius, a 1px border
in the scheme's border colour, the cards' shadow colour, and a title in the card title size
(`--nldesign-component-heading-3-font-size`). The Files list MUST be one card on the surface: its
header and footer rows and the README block MUST take the card's background, its header labels MUST
be 14px, semibold and muted. The settings sections, the personal settings block and the profile
section MUST be cards. The layout MUST NOT size the theme picker's token set select: it MUST keep the
Theming page's shared field style, as every other dropdown there (#2549).

#### Scenario: The dashboard's panels are cards
@e2e exclude covered by tests/vitest/dashboardPanelsAreCards.spec.js (vitest): the panel rule carries the container radius, a 1px border and the card shadow colour, and the panel title rule the card title size

- GIVEN `css/workplace-layout.css`
- WHEN the dashboard panel rules are read
- THEN the panel MUST carry the container radius, a 1px border and the card shadow colour, and its title the card title size

#### Scenario: The Files list is one card
@e2e tests/e2e/spec-coverage/workplace-light-surface.spec.ts
- GIVEN `css/workplace-layout.css`
- WHEN the Files list rules are read
- THEN the list MUST carry the main background, a 1px border and the container radius, its header and footer rows the main background, and its header labels 14px

#### Scenario: Settings sections are cards
@e2e tests/e2e/spec-coverage/workplace-light-surface.spec.ts
- GIVEN `css/workplace-layout.css`
- WHEN the settings rules are read
- THEN every section MUST carry the main background, a 1px border and the container radius

### Requirement: The light layout draws Mail, Calendar and Deck as the boards
While the layout is `light`, a page of Mail, Calendar or Deck MUST load the app's own sheet
`css/workplace-apps/<app>.css` after the other conditional stylesheets, and no other page MUST load it.
`css/workplace-apps/brand.css` and `css/workplace-apps/common.css` MUST NOT exist: what they drew is
part of every page (REQ-TQSS-001 to REQ-TQSS-005, and workplace-header-brand REQ-TQWH-005). An app's
sheet MUST hold only what REQ-TQSS-006 lists for that app. The sheets MUST write no colour literal.
Every rule MUST start at the app's content element, at the header, at a panel another app mounts on
that page (OpenRegister's `#openregister-mail-sidebar`), or at Calendar's event popover
(`.event-popover`), which Calendar mounts at the end of the body. `:has()` MAY only be used inside a
rule that already starts at the app's content element, to read the app's own state (Mail: a
conversation is open); a browser without `:has()` MUST keep the app as it ships. The boards are
MlInbox, MlThreadList and MlThread for Mail, ClWeek, ClMonth and ClEventPopover for Calendar, TbBoard
and TbCard for Deck. The theme MUST NOT change the apps themselves; what a board draws that an app
cannot show is left out.

#### Scenario: Deck loads its sheets
@e2e exclude covered by tests/Unit/Service/CssInjectionServiceTest.php::testTheRenderedAppLinksItsOwnWorkplaceStylesheet (phpunit)
- GIVEN the light layout and the workplace header
- WHEN a Deck page renders
- THEN `workplace-apps/deck` MUST be linked after `workplace-layout` and `header-workplace`
- AND neither `workplace-apps/brand` nor `workplace-apps/common` MUST be linked

#### Scenario: Another app loads none
@e2e tests/e2e/spec-coverage/workplace-layout-app-sheets.spec.ts
- GIVEN the light layout
- WHEN a Files page renders
- THEN no `workplace-apps/` sheet MUST be linked

#### Scenario: The sheets use tokens only
@e2e tests/e2e/spec-coverage/workplace-layout-options-and-sheets.spec.ts
- GIVEN the files under `css/workplace-apps/`
- WHEN their declarations are read
- THEN no value MUST hold a hex, rgb() or hsl() colour, except in the declaration of a custom property of the sheet's own (`--tl-danger: #8d1720`), because a token has to hold its value once; a colour inside a `var()` fallback is a token reference and is allowed
- AND every selector MUST start at `:is(#content, #content-vue)`, at `body:not(#body-login) #header`, at `#openregister-mail-sidebar`, at `.event-popover`, at `:root` (the sheet's own tokens, with or without an attribute marker), or at a popup Nextcloud mounts on `<body>`: `.modal-mask`, `.file-picker`, `.calendar-edit-full` or `.action-item__popper`
- AND a selector with `:has(` MUST start at `:is(#content, #content-vue)`

### Requirement: The Workplace Layout Is An Admin Option
The app MUST store the choice in the app config key `workplace_layout`. The value MUST be
`default`, `light`, or empty for "follow the theme". `POST /settings/layout` MUST store it, MUST
be admin only, MUST reject any other value with HTTP 400 and MUST write an audit entry.

#### Scenario: The choice is stored
@e2e tests/e2e/spec-coverage/workplace-layout-default.spec.ts
- GIVEN an administrator
- WHEN `POST /settings/layout` is called with `workplaceLayout=light`
- THEN `workplace_layout` MUST be stored as `light`
- AND the response MUST carry the resolved layout

#### Scenario: An unknown layout is refused
@e2e exclude a request the page never sends: the layout form offers no such value, so only a hand-made request reaches this refusal; proven by tests/Unit/Controller/LayoutControllerTest.php
- GIVEN an administrator
- WHEN `POST /settings/layout` is called with `workplaceLayout=wide`
- THEN the response MUST be HTTP 400 and nothing MUST be stored

### Requirement: A Token Set May Carry Layout Defaults
A `token-sets.json` entry MAY carry a `layout` block with `workplace_layout` and `brand_stripe`.
While the administrator's choice is empty, the option MUST follow the token set the page renders
with. A set without the block MUST resolve to `default` and to no stripe. A stored choice MUST
always win over the set.

#### Scenario: Zuiddrecht wears the light layout
@e2e exclude covered by tests/Unit/Service/LayoutOptionsServiceTest.php::testZuiddrechtWearsTheLightLayoutAndTheStripe (phpunit)
- GIVEN no stored choice and the active set `zuiddrecht`
- WHEN the layout is resolved
- THEN it MUST be `light`

#### Scenario: Every other shipped set stays as it was
@e2e exclude covered by tests/Unit/Service/LayoutOptionsServiceTest.php::testEveryOtherShippedSetKeepsTheDefaultLayout (phpunit)
- GIVEN no stored choice
- WHEN the layout and the stripe are resolved for every shipped set except `zuiddrecht`, `frankendesk` and the four school sets
- THEN the layout MUST be `default` and the stripe MUST be off

#### Scenario: The administrator switches it off
@e2e exclude covered by tests/Unit/Service/LayoutOptionsServiceTest.php::testAStoredChoiceWinsOverTheSet (phpunit)
- GIVEN the stored choice `default` and the active set `zuiddrecht`
- WHEN the layout is resolved
- THEN it MUST be `default`

### Requirement: The Light Layout Is One Conditional Stylesheet
`CssInjectionService` MUST emit `css/workplace-layout.css` after the set layers and the saved
overrides, and only while the resolved layout is `light`. The stylesheet MUST paint the top bar
with the main background and its text with the main text colour, MUST follow the colour scheme,
and its top bar rule MUST leave the login page alone. The stylesheet MUST write no colour literal:
every colour MUST come from a Nextcloud scheme variable or a token.

#### Scenario: The default layout loads nothing
@e2e exclude covered by tests/Unit/Service/CssInjectionServiceTest.php::testLayoutStylesheetsAreAbsentByDefault (phpunit)
- GIVEN the resolved layout `default`
- WHEN a page is rendered
- THEN `workplace-layout` MUST NOT be emitted

#### Scenario: The light layout uses the scheme's own colours
@e2e exclude the values are read from the stylesheet and token-sets.json, not from a rendered page; vitest tests/vitest/workplaceLayoutSheet.spec.js::Scenario: The light layout uses the scheme's own colours, the bar reads the main background and main text and no declaration holds a colour literal
- GIVEN `css/workplace-layout.css`
- WHEN its declarations are read
- THEN the bar and its text MUST read Nextcloud's main background and main text variables, and no rule MUST carry a colour literal

### Requirement: The Light Layout May Draw A Login Watermark
While the layout is `light`, the login page MUST draw the image a set names in
`--nldesign-login-watermark-image` as a large, faint mark in the bottom corner, behind the login
card, at the opacity in `--nldesign-login-watermark-opacity` (0.07 when unset). A set that names no
image MUST get nothing drawn. A set that ships `img/logos/<set>-emblem-grey.svg` MUST get that
file's absolute url in the logo layer, and no other set's logo layer MUST change.

#### Scenario: A set without a watermark draws nothing
@e2e tests/e2e/spec-coverage/workplace-light-surface.spec.ts
- GIVEN the light layout and a set that declares no watermark image
- WHEN the watermark rule is resolved
- THEN its background image MUST be `none`

#### Scenario: Zuiddrecht draws its grey shield
@e2e tests/e2e/spec-coverage/workplace-layout-options-and-sheets.spec.ts
- GIVEN the set `zuiddrecht`, which ships `img/logos/zuiddrecht-emblem-grey.svg`
- WHEN its logo layer is built
- THEN the layer MUST declare `--nldesign-login-watermark-image` with the absolute url of that file

### Requirement: The Light Layout Draws The Login Page As A Workplace Card
While the layout is `light`, the login page MUST show Nextcloud's own guest logo (`#header.header-guest .logo`)
above the login card, 56px high, with the set's logo (`--nldesign-logo-url`, Nextcloud's `--image-logo`
when a set names none), and MUST NOT draw the in-card logo stamp. The card MUST be 420px wide at most,
MUST carry a 1px border in the login card edge token (the scheme's border when unset), the login card
corner token (the container radius when unset), the cards' shadow colour and 32px of padding. The title
MUST be 24px. The controls MUST be 44px high with a 1px edge. The two text actions under the form MUST be
14px, regular, underlined and in the link colour (`--nldesign-color-link`). The footer line MUST be muted text without a plate.

#### Scenario: The logo moves above the card
@e2e exclude covered by tests/vitest/workplaceLayout.spec.js::'shows Nextcloud's own guest logo above the card, 56px high, with the set's logo in it' and 'retires the in-card stamp and the room the NL Design sheet keeps for it' (vitest)
- GIVEN `css/workplace-layout.css`
- WHEN the guest logo rule and the stamp rule are read
- THEN the guest logo MUST be shown at 56px with the set's logo and the stamp MUST be hidden

#### Scenario: The card is a workplace card
@e2e exclude covered by tests/vitest/workplaceLayout.spec.js::'draws the card 420px wide with a hairline, the container radius and the card shadow colour' (vitest)
- GIVEN `css/workplace-layout.css`
- WHEN the login card rule is read
- THEN it MUST be at most 420px wide with a 1px border, the container radius and the card shadow colour

### Requirement: A Guest Page Action Keeps Its Label
While the layout is `light`, the "Back to …" action of a guest page (`a.button.primary` inside
`.body-login-container`) MUST take the login button label colour, and the rule MUST outrank the NL
Design link rule `a:not(#header a)…` (one id and three classes at least).

#### Scenario: The label reads on the button
@e2e exclude covered by tests/vitest/workplaceLayout.spec.js::'paints the guest action button label with the login button label colour' (vitest)
- GIVEN `css/workplace-layout.css`
- WHEN the guest action rule is read
- THEN its colour MUST be the login button label colour and every selector MUST carry one id and three classes

### Requirement: The Light Layout Draws The Top Bar Of The Boards
While the layout is `light`, the top bar MUST be 68px high through `--header-height` on the body, the
app grid button MUST be a 40px square on the workspace colour with the controls' radius, said through
`--button-size`, and the search field MUST be a 44px pill on the workspace colour with a 1px border in
the scheme's control border colour (`--color-border-maxcontrast`, 3:1 like every other field edge) and a
regular-weight muted label. The dashboard's panel row MUST stay
transparent.

#### Scenario: The bar, the grid button and the search field
@e2e exclude covered by tests/vitest/workplaceLayout.spec.js::'is 68px high through the variable Nextcloud lays the page out from', 'draws the app grid button as a 40px square on the workspace colour' and 'draws the search field as a 44px pill on the workspace colour with a control edge and a muted regular label' (vitest)
- GIVEN `css/workplace-layout.css`
- WHEN the top bar rules are read
- THEN the body MUST set `--header-height` to 68px, the grid button MUST be 40px square and the search field MUST be a 44px pill with a control border and a muted regular label

### Requirement: The Navigation Width Is An Admin Option
The app MUST store four further layout choices in the app config: `navigation_width` (a whole
number of pixels from 200 to 480), `navigation_active_style` (`default` or `soft`),
`brand_stripe_placement` (`header-and-login`, `header` or `login`) and `login_watermark` (`1` or
`0`), each also accepting the empty value for "follow the theme". `POST /settings/layout` MUST
store them together with the workplace layout and the brand stripe, MUST reject a request with any
value an option does not accept with HTTP 400 and store nothing, and MUST write an audit entry per
option that changed. The admin page MUST show each with the pattern the two older options use.

#### Scenario: The newer choices are stored and audited
@e2e tests/e2e/spec-coverage/workplace-layout-options-and-sheets.spec.ts
- GIVEN an administrator
- WHEN `POST /settings/layout` is called with `navigationWidth=300`, `navigationActiveStyle=soft`, `brandStripePlacement=login` and `loginWatermark=0`
- THEN each MUST be stored under its key
- AND the response MUST carry the resolved options

#### Scenario: A width outside the range is refused
@e2e exclude a request the page never sends: the layout form offers no such value, so only a hand-made request reaches this refusal; proven by tests/Unit/Controller/LayoutControllerTest.php
- GIVEN an administrator
- WHEN `POST /settings/layout` is called with `navigationWidth=50` beside good values
- THEN the response MUST be HTTP 400 and nothing MUST be stored

### Requirement: A Token Set May Carry The Newer Layout Defaults
A `token-sets.json` entry's `layout` block MAY carry `navigation_width` (a number or a numeric
string), `navigation_active_style`, `brand_stripe_placement` and `login_watermark` (a boolean).
While the administrator's choice is empty, each option MUST follow the set. A set that names one
of them with a value the option does not accept, or does not name it, MUST resolve that option to
the behaviour every set had before it existed: Nextcloud's navigation width, the default entry,
the stripe in both places, the watermark drawn. A stored choice MUST always win over the set.

#### Scenario: Zuiddrecht names a 264px navigation and the soft entry
@e2e exclude the options are resolved by the service, not drawn by a page; covered by tests/Unit/Service/LayoutOptionsServiceTest.php::testZuiddrechtWearsTheNewerDefaults (phpunit)
- GIVEN no stored choice and the active set `zuiddrecht`
- WHEN the options are resolved
- THEN the navigation width MUST be 264, the entry style `soft`, the placement `login` (the stripe on the login card only) and the watermark on

#### Scenario: Every other shipped set stays as it was (token Set May Carry The Newer Layout Defaults)
@e2e exclude covered by tests/Unit/Service/LayoutOptionsServiceTest.php::testEveryOtherShippedSetKeepsTheNewerDefaults (phpunit)
- GIVEN no stored choice
- WHEN the four options are resolved for every shipped set except `zuiddrecht` and `frankendesk`
- THEN the width MUST be Nextcloud's, the entry style `default`, the placement `header-and-login` and the watermark on
- AND no newer stylesheet and no inline width MUST be emitted

### Requirement: Each Newer Option Is One Conditional Stylesheet
`CssInjectionService` MUST emit, after the two older layout stylesheets and in this order:
`css/login-watermark-off.css` only while the layout is `light` and the watermark resolves to off;
`css/brand-stripe-header-only.css` or `css/brand-stripe-login-only.css` after `css/brand-stripe.css`
only while the stripe is on and its placement is `header` or `login`; `css/navigation-width.css`
only while a width resolves, followed by one inline `<style id="thematiq-navigation-width">`
declaring `--thematiq-navigation-width` on `:root`; `css/navigation-active-soft.css` only while
the entry style is `soft`. The width stylesheet MUST carry no width of its own. The soft style
MUST read the accent tint and the accent text, falling back to the primary tint and the primary,
and MUST write no colour literal. The admin page MUST add and drop each of them, and replace the
inline width, when a choice or the set changes.

#### Scenario: A set carrying every newer default loads each stylesheet and the inline width
@e2e exclude covered by tests/Unit/Service/CssInjectionServiceTest.php::testTheNewerLayoutDefaultsEmitTheirStylesheetsAndTheInlineWidth (phpunit)
- GIVEN a set whose `layout` block names the light layout, the stripe, a 264px width, the soft entry, the `login` placement and the watermark off
- WHEN a page is rendered
- THEN the links MUST be `workplace-layout`, `login-watermark-off`, `brand-stripe`, `brand-stripe-login-only`, `navigation-width`, `navigation-active-soft`, then the inline width `264px`

#### Scenario: The width stylesheet reads the inline variable only
@e2e exclude read from the stylesheets, not the page; covered by tests/vitest/workplaceLayoutSheets.spec.js (navigation width) (vitest)
- GIVEN `css/navigation-width.css`
- WHEN its declarations are read
- THEN every value MUST read `--thematiq-navigation-width` and none MUST be a pixel literal

#### Scenario: The soft entry is the accent on its tint, the primary otherwise
@e2e exclude read from the stylesheets, not the page; covered by tests/vitest/workplaceLayoutSheets.spec.js (soft entry) (vitest)
- GIVEN `css/navigation-active-soft.css`
- WHEN its rules are read
- THEN the entry's ground MUST be `--nldesign-color-accent-light` with the primary tint as fallback, its label `--nldesign-color-accent-text` in 600 with the primary as fallback, and no colour literal
- AND for `zuiddrecht` the pair MUST be #A30000 on #FCEDEC, 7.22:1

#### Scenario: The watermark switch takes the mark off the layout sheet's pseudo-element
@e2e exclude read from the stylesheets, not the page; covered by tests/vitest/workplaceLayoutSheets.spec.js (watermark switch) (vitest)
- GIVEN `css/login-watermark-off.css` and the watermark rule in `css/workplace-layout.css`
- WHEN both are read
- THEN the switch MUST address the same pseudo-element and declare `content: none` and `background-image: none`, both `!important`

### Requirement: A token set may carry the login copy
A token set's manifest entry MAY carry a `login` block with the keys `title`, `subtitle`,
`sso_label`, `username_label`, `divider`, `footer`, `footer_hint`, `footer_link_label` and
`footer_link_url`. Each value MUST be either one string or a map from a language code to a string.
For a map, the request's language MUST be used, else its primary subtag; a language the map does
not name MUST leave Nextcloud's own words. An administrator MAY store the same shape in the app
config key `login_copy`; its keys MUST win over the set's, key by key. A value that is not text,
is empty, is longer than 300 characters, or (for `footer_link_url`) is not an http(s) address or a
path on this server MUST be dropped.

#### Scenario: Zuiddrecht ships the board's copy
@e2e exclude covered by tests/Unit/Service/LoginCopyServiceTest.php::testZuiddrechtShipsTheBoardsCopy (phpunit: the shipped zuiddrecht entry resolved for a Dutch request gives the title, subtitle, SSO label and footer the scenario names)
- GIVEN the token set `zuiddrecht` and a Dutch request
- WHEN the login copy is resolved
- THEN the title MUST be "Inloggen bij de werkplek"
- AND the subtitle MUST be "Voor medewerkers van Gemeente Zuiddrecht."
- AND the SSO label MUST be "Inloggen met uw gemeenteaccount"
- AND the footer MUST be "Gemeente Zuiddrecht · werkplek op Nextcloud"

#### Scenario: A language the copy does not name keeps Nextcloud's words
@e2e exclude covered by tests/Unit/Service/LoginCopyServiceTest.php::testALanguageMapPicksTheRequestsLanguage (phpunit: a title given in nl and en resolves for nl_NL and en, and for de no title is returned)
- GIVEN a title given in `nl` and `en` only
- WHEN the copy is resolved for a German request
- THEN no title MUST be returned

#### Scenario: The administrator's override wins key by key
@e2e exclude covered by tests/Unit/Service/LoginCopyServiceTest.php::testTheOverrideWinsKeyByKey (phpunit: the override's title and link replace the set's, the set's subtitle stays)
- GIVEN a set with a title and a subtitle, and an override with a title and a footer link
- WHEN the copy is resolved
- THEN the title and the link MUST come from the override and the subtitle from the set

#### Scenario: A link off this server without a scheme is dropped
@e2e exclude a pure data rule on the set's declared values: which values are kept or dropped before any page uses them; proven by tests/Unit/Service/LoginCopyServiceTest.php
- GIVEN `footer_link_url` is `javascript:alert(1)` or `//elders.example/`
- WHEN the copy is resolved
- THEN the link MUST be dropped

### Requirement: The light workplace draws the login card of the board
On the login page, while the workplace layout resolves to `light`, the page MUST carry the initial
state `thematiq/login-copy` with the resolved copy and a `divider` (the set's, else this app's
translation of "or"), and MUST load `js/login-copy.js`. On any other layout neither MUST be
emitted. The script MUST write text only, never markup. It MUST put the title (the copy's, else
Nextcloud's headline) and the subtitle at the top of the card. It MUST move the alternative logins
above the form in the DOM, followed by the divider, and MUST mark the card so the password button
is drawn as the secondary action. With exactly one alternative login it MUST label it with the SSO
label. It MUST label the username field with the username label, and MUST replace the footer's
name and slogan with the footer line while keeping Nextcloud's legal links. A footer link MUST be
shown only with both a label and an accepted address. A failure MUST be logged and MUST leave
Nextcloud's login page.

#### Scenario: Zuiddrecht's login page
@e2e exclude covered by tests/Unit/Service/LoginCopyServiceTest.php::testZuiddrechtShipsTheBoardsCopy (phpunit)
- GIVEN the token set `zuiddrecht` and a Dutch browser
- WHEN the login page renders
- THEN the card MUST show "Inloggen bij de werkplek" and "Voor medewerkers van Gemeente Zuiddrecht."
- AND the field label MUST read "Gebruikersnaam of e-mail"
- AND the footer MUST read "Gemeente Zuiddrecht · werkplek op Nextcloud"

#### Scenario: An SSO button comes first
@e2e exclude covered in part by tests/vitest/loginCopy.spec.js::moves a single SSO button above the form, labels it and adds the divider (vitest on the real login script: the button comes before the form, reads the set's label and is followed by "of"; that the password button is drawn outlined is a paint check that needs the login page in a browser)
- GIVEN a login app registers one alternative login
- WHEN the login page renders
- THEN the button MUST come before the form in the DOM, read "Inloggen met uw gemeenteaccount", and be followed by "of"
- AND the password button MUST be drawn outlined

#### Scenario: Remember me and Log in with a device stay on the card
@e2e tests/e2e/spec-coverage/workplace-light-options.spec.ts
- GIVEN the light workplace
- WHEN the login page renders
- THEN Remember me MUST show under the password, before the login button, with its box on the fields' left edge and its words in regular 14px
- AND Forgot your password? MUST come before Log in with a device
- AND Log in with a device MUST carry a phone icon in a strip of its own, under a hairline, at the foot of the card

#### Scenario: Only the login page asks for the copy
@e2e exclude covered by tests/Unit/Listener/ThemeInjectionListenerTest.php::testTheLoginCopyRunsOnAThemedLoginPageOnly (phpunit)
- GIVEN the light workplace
- WHEN a user page or a guest page renders
- THEN the login copy MUST NOT be asked

#### Scenario: The default layout keeps Nextcloud's login page
@e2e exclude covered by tests/Unit/Service/LoginCopyServiceTest.php::testTheDefaultLayoutLoadsNothing (phpunit; on the default layout no initial state is provided and no script is loaded)
- GIVEN a set on the default layout that carries a `login` block
- WHEN the login page renders
- THEN no login copy state and no script MUST be emitted

### Requirement: A token set may carry the not-found copy
A token set's manifest entry MAY carry a `not_found` block with the text keys `eyebrow`, `title`,
`text`, `links_heading` and `hint`, and `links`, a list of `{label, url}`. Every text MUST follow
the login copy's rules: one string or a map from a language code to a string, empty or longer
than 300 characters dropped, and a language the map does not name keeping Nextcloud's words. A
link MUST be dropped without a label, or when its address is not an http(s) address or a path on
this server. At most six links MUST be shown. An administrator MAY store the same shape in the app
config key `not_found_copy`; its keys MUST win over the set's, key by key.

#### Scenario: Zuiddrecht ships the board's copy (token set may carry the not-found copy)
@e2e tests/e2e/spec-coverage/workplace-not-found.spec.ts
- GIVEN the token set `zuiddrecht` and a Dutch request
- WHEN the not-found copy is resolved
- THEN the eyebrow MUST be "Foutcode 404" and the title "Pagina niet gevonden"
- AND the links MUST be "De homepage" to `/`

#### Scenario: A link the page may not show is dropped
@e2e exclude a pure data rule on the set's declared values: which values are kept or dropped before any page uses them; proven by tests/Unit/Service/NotFoundCopyServiceTest.php
- GIVEN an override with links to `javascript:alert(1)`, to `//elders.example/` and one without a label
- WHEN the copy is resolved
- THEN none of those links MUST be returned

### Requirement: The light workplace draws the not-found page of the board
While the workplace layout resolves to `light`, Nextcloud's 404 page MUST NOT show its empty icon
block. For the core `404` template on a themed context, the page MUST carry the initial state
`thematiq/not-found-copy` and MUST load `js/not-found.js`; on any other template, context or
layout it MUST NOT. The script MUST write text only. It MUST put the eyebrow above the title, write
the title and the text, and add the links heading, the links (each with a chevron hidden from
assistive technology) and the hint. With at least one link, Nextcloud's "Back to …" button MUST
give way to them; without links it MUST stay. A failure MUST be logged and MUST leave Nextcloud's page.

#### Scenario: Zuiddrecht's not-found page
@e2e tests/e2e/spec-coverage/workplace-not-found.spec.ts
- GIVEN the token set `zuiddrecht` and a Dutch browser
- WHEN a page that does not exist is opened
- THEN the card MUST show "Foutcode 404", "Pagina niet gevonden", the explanation, "Of ga verder naar" and "De homepage"
- AND no empty block MUST stand above the title

#### Scenario: Only Nextcloud's own 404 page asks for the copy
@e2e exclude covered by tests/Unit/Listener/ThemeInjectionListenerTest.php::testTheNotFoundCopyRunsOnTheCore404Only (phpunit)
- GIVEN the light workplace
- WHEN another core guest page, an app template named `404`, or an unthemed 404 page renders
- THEN the not-found copy MUST NOT be asked

#### Scenario: Without links the back button stays
@e2e tests/e2e/spec-coverage/workplace-not-found.spec.ts
- GIVEN a copy without links
- WHEN the page renders
- THEN Nextcloud's "Back to …" button MUST stay

### Requirement: A token set may group the apps menu
A token set's manifest entry MAY carry an `app_menu` block with `groups`, `others_title`, `hint`,
`manage_label` and `external_title`. Each group MUST have a `title` and at least one app; an app is an id of lower
case letters, digits and underscores, with an optional `title` and an optional `description`; a group MAY carry a `link`
`{label, url}`, kept only with an http(s) address or a path on this server. Texts MUST follow the
login copy's rules (one string or a map per language). At most four groups of 24 apps MUST be
kept. An administrator MAY store the same shape in the app config key `app_menu_config`; its keys
MUST win over the set's, key by key. The groups MUST give the apps menu its default order (the
groups' apps first, in group order) and each app its second line (the `description`). A resolved
`external_title` MUST replace the title of the external apps section and MUST NOT appear in the page
state as a key of its own; without it the section keeps its own title. A resolved app `title` MUST replace the
app's own name on its tile in the apps menu and on its pin in the top bar; without it both keep the app's own name.

#### Scenario: Zuiddrecht ships the board's section
- GIVEN the token set `zuiddrecht` and a Dutch request
- WHEN the menu is resolved
- THEN the first group MUST be "Werk" with eight apps, dossiq described as "Zaken en Woo"
- AND its link MUST be "Mijn werkdag in launchpad" to `/apps/launchpad/`

#### Scenario: What may not be shown is dropped
@e2e exclude a pure data rule on the set's declared values: which values are kept or dropped before any page uses them; proven by tests/Unit/Service/AppMenuServiceTest.php
- GIVEN an override with an app id `Bad-Id`, a group without a title, an empty group and a `javascript:` link
- WHEN the menu is resolved
- THEN none of those MUST be returned

#### Scenario: The external section takes the configured title
@e2e exclude covered by tests/Unit/Service/AppMenuServiceTest.php::testTheExternalAppsSectionTakesTheConfiguredTitle (phpunit)
- GIVEN `external_title` `{"nl": "KVK-systemen", "en": "KVK systems"}`, one external app and an English request
- WHEN the menu is injected
- THEN the external section's title MUST be "KVK systems" and its note "opens in a new tab"
- AND the page state MUST NOT carry `externalTitle`

#### Scenario: An app carries the organisation's name for it
@e2e exclude covered by tests/vitest/appMenuAppTitle.spec.js::replaces the app’s own name on its tile and its pin and ::keeps every app’s own name without a configured one (vitest on the real apps menu script)
- GIVEN `app_menu_config` with launchpad titled "Intranet" and launchpad pinned to the top bar
- WHEN the apps menu opens
- THEN launchpad's tile MUST read "Intranet"
- AND its pin in the top bar MUST be named "Intranet"
- AND an app without a title MUST keep its own name

### Requirement: The workplace header draws the apps menu of the board
While the header style resolves to `workplace`, the open apps menu MUST be 640px wide (never wider
than the window), MUST NOT scroll inside its grid, MUST NOT underline or break an app's name
mid-word, and MUST draw each icon in a chip. The page MUST carry the initial state
`thematiq/app-menu` and MUST load `js/app-menu.js`; without the workplace header neither MUST be
emitted. The script MUST write text only and MUST NOT move the tiles in the DOM.

The menu MUST be one list in three columns, in the order of the apps-menu-order capability. Each
app MUST show its name and, when its group gives one, its description as a second line (hidden
from assistive technology). No group heading MUST be drawn. The first nine entries MUST show. With
more than nine, a button "All apps" MUST follow them; it MUST unfold the rest under a line, carry
`aria-expanded`, and then read "Hide apps". Without more than nine, no button MUST be drawn. The
rest MUST list the Nextcloud apps first, then the external apps under their own heading. A footer
MUST follow with the drag hint, the hint and, when Nextcloud shows a "more apps" tile,
`manage_label` linking to that tile's address, which then hides.

#### Scenario: Zuiddrecht's apps menu
@e2e exclude covered by tests/vitest/appMenu.spec.js::'puts the group apps first, shows nine and folds the rest', 'adds the description, hidden from assistive technology, and hands each icon to its circle' and 'turns the outlined tile into the footer link, with the hints' (vitest)
- GIVEN the token set `zuiddrecht`, a signed-in administrator with more than nine apps and no stored order
- WHEN the grid button opens the apps menu
- THEN the eight apps of "Werk" MUST come first with their descriptions, then one other app
- AND every app after the ninth MUST be hidden
- AND a button "All apps" with `aria-expanded="false"` MUST follow the nine
- AND the footer MUST end with "Apps beheren"

#### Scenario: All apps unfolds the rest
@e2e exclude covered by tests/vitest/appMenu.spec.js::'unfolds the rest under a line, and folds it again' (vitest)
- GIVEN the open apps menu of the previous scenario
- WHEN "All apps" is activated
- THEN every app MUST show, the rest under a line
- AND the button MUST read "Hide apps" with `aria-expanded="true"`
- WHEN it is activated again
- THEN only the first nine MUST show

#### Scenario: Nine apps or fewer
@e2e exclude covered by tests/vitest/appMenu.spec.js::'draws no toggle with nine entries' (vitest)
- GIVEN a user who sees nine apps
- WHEN the apps menu opens
- THEN every app MUST show and no "All apps" button MUST be drawn

#### Scenario: The arrow keys follow the screen
@e2e exclude covered by tests/vitest/appMenu.spec.js::'moves focus in screen order and skips the folded rest' (vitest)
- GIVEN the open apps menu, focus on its first app
- WHEN Arrow right, then End is pressed
- THEN focus MUST move to the second app on screen, then to the last visible entry
- AND an app past the nine MUST NOT receive focus while the rest is folded

#### Scenario: The layer asks with the page's set
@e2e exclude no page state of its own: which set the server consults for a request is internal; its effect is the set's look on that page, its own scenario; proven by tests/Unit/Service/CssInjectionServiceTest.php and AppMenuServiceTest.php
- GIVEN a page without the workplace header style
- WHEN it renders
- THEN no apps menu state and no script MUST be emitted

### Requirement: The workplace header lays the bar out as DqHeader

While the header style resolves to `workplace`, the bar MUST be padded 14px at the start and 20px at
the end with no gap between its parts. The search field MUST be 560px wide and centred in the bar's
content box; below 1240px it MUST follow the grid button and shrink. With apps pinned in the bar, the
field MUST instead stay in the flow of the bar's end, centred in the room between the last pin and the
bell, at least 16px after the last pin, and only the field MUST shrink (to 160px at most, or to the set's `--thematiq-bar-search-titled-min` while pins are named, 120px at
800px or narrower) so every part of the bar stays inside the window; below 1240px a named pin MUST draw
its icon only. Once the field is at that minimum the pins MUST fold from the end: a pin that no longer
fits MUST leave the bar's view, the tab order and the accessibility tree, and stays in the apps menu. The bell and the contacts menu
MUST be 44px round buttons with 22px icons, 6px apart, and a 1px by 28px divider in the border
colour MUST stand before the person. A brand block an app draws at the start of the bar MUST show its
caption in the muted text colour and its divider in the border colour. Every colour MUST read a
token.

#### Scenario: The bar of DqCases
- GIVEN the workplace header style and a 1440px window
- WHEN a dossiq page renders
- THEN the search field MUST start at 437px, and the bell, the contacts menu, the divider and the person MUST follow at the end of the bar

#### Scenario: A narrow window
@e2e tests/e2e/spec-coverage/workplace-light-shell.spec.ts
- GIVEN a window of 1200px
- WHEN the bar renders
- THEN the search field MUST follow the grid button instead of being centred

#### Scenario: Named pins keep their room before the search field
@e2e tests/e2e/spec-coverage/top-bar-named-pins-room.spec.ts; static file check: tests/vitest/sameShellCompdiff.spec.js
- GIVEN the workplace header style, a 1440px or 1280px window and the pinned apps shown with their names
- WHEN any page renders
- THEN the search field MUST be at most 352px wide, centred in the room between the last pin and the bell, and start at least 16px after the last pin
- AND no part of the bar MUST overlap another or reach past the window's edge

#### Scenario: Icon pins keep their room before the search field
@e2e tests/e2e/spec-coverage/top-bar-named-pins-room.spec.ts; static file check: tests/vitest/sameShellCompdiff.spec.js
- GIVEN the workplace header style, a window of 1024px to 1920px and four pinned apps shown as icons
- WHEN any page renders
- THEN the search field MUST be at most 560px wide and start at least 16px after the last pin
- AND no part of the bar MUST overlap another or reach past the window's edge

#### Scenario: A narrow bar draws named pins as icons
@e2e tests/e2e/spec-coverage/top-bar-named-pins-room.spec.ts; static file check: tests/vitest/sameShellCompdiff.spec.js
- GIVEN the pinned apps shown with their names and a window of 1240px or narrower
- WHEN the bar renders
- THEN each pin MUST draw its icon only, keep its name as accessible name and show it in the tooltip
- AND no part of the bar MUST overlap another or reach past the window's edge

#### Scenario: A tablet bar folds the pins that do not fit
@e2e tests/e2e/spec-coverage/top-bar-named-pins-room.spec.ts; static file check: tests/vitest/sameShellCompdiff.spec.js
- GIVEN the workplace header style, four pinned apps and a window of 768px to 900px
- WHEN any page renders
- THEN the pins that do not fit MUST be hidden and inert, every shown pin MUST end at least 16px before the search field
- AND no part of the bar MUST overlap another or reach past the window's edge

#### Scenario: An app's own search takes the field's place
@e2e exclude covered in part by tests/vitest/headerWorkplace.spec.js::'hides the global field while the local search bar is open' and "lets the open local search bar take the field's width" (vitest on css/header-workplace.css); that a normal click on 'Search everywhere' reaches its button needs a browser and is not asserted
- GIVEN the workplace header style and an app with its own search (Deck)
- WHEN the user opens the search and Nextcloud shows the local search bar
- THEN the global field MUST be hidden while the local bar is open, the local bar MUST take the field's width, and a normal click on 'Search everywhere' MUST reach that button and open the global search

### Requirement: An app or the theme words the search field

Thematiq SHALL show, in the unified search field of a page of an app, the theme's text for that app, else the app's own
`search_placeholder`, else the theme's default, each translated through the owning catalogue; and SHALL leave
Nextcloud's words when none is set or a failure occurs. A theme entry MAY be a map of language code to words, of which
the person's language is shown as written, else its base language, else the map's first entry.

#### Scenario: DqHeader
@e2e exclude covered by tests/Unit/Service/SearchPlaceholderServiceTest.php::testTheAppsOwnTextThroughItsCatalogue (phpunit): the app's text is translated through the app's own catalogue, where the Dutch words live

- **WHEN** dossiq declares `search_placeholder` "Search cases, documents or contacts" and a Dutch user opens a dossiq page
- **THEN** the search field reads "Zoek zaken, documenten of contacten"

#### Scenario: A theme entry per language
@e2e exclude covered by tests/Unit/Service/SearchPlaceholderServiceTest.php::testALanguageMapEntryGivesThePersonsLanguage (phpunit)

- **WHEN** `search_placeholders` holds `{"launchpad": {"nl": "Zoek op het intranet", "en": "Search the intranet"}}`
- **THEN** an English user reads "Search the intranet" on a launchpad page and a Dutch user "Zoek op het intranet"

#### Scenario: The theme overrides an app
@e2e exclude covered by tests/Unit/Service/SearchPlaceholderServiceTest.php::testTheThemesEntryWins (phpunit)

- **WHEN** `search_placeholders` holds an entry for dossiq
- **THEN** that entry is shown instead of dossiq's own text

### Requirement: Every app's navigation is drawn as the boards draw it (REQ-TQSS-001)
While the layout is `light`, `css/workplace-layout.css` MUST draw the standard app navigation of every
app (`#app-navigation-vue`) as MlNav, ClNav and TbNav draw it: entries 34 px high in 14 px regular
text, the active entry's label 600, a 16 px icon, a 10 px gap, the control radius and 1 px between
entries, with 34 px action buttons; captions on one line with the name in 12 px semibold capitals in
the muted text colour, cut with an ellipsis, and the caption's actions at the end; the new-item button
of `NcAppNavigationNew` as the filled primary, 34 px high in 14 px semibold. The selected entry MUST be
drawn the same in every app, by the navigation entry style the layout resolves
(`navigation-active-soft` when it is `soft`), the administrator's option, in Mail, Calendar, Deck and
Conduction's own apps alike; no app MUST redeclare the accent or navigation tokens for its own pages.
The rules MUST start at `:where(body:not(#body-login)) :is(#content, #content-vue)` and MUST NOT name
an app's class. The rules MUST apply to Conduction's own apps wherever they use these structures.
Nextcloud's legacy navigation (`#app-navigation` without the Vue component) MUST be
left alone.
The entry height MUST be the custom property `--tq-row` (default 34 px), so an app sheet
loaded for one app can set another board's height on its own scope without `!important` and without a higher-specificity override.

#### Scenario: Files has the boards' navigation
@e2e tests/e2e/spec-coverage/same-shell-every-page.spec.ts
- GIVEN the Zuiddrecht set and a 1440 px window
- WHEN a Files page renders
- THEN every entry of `#app-navigation-vue` MUST be 34 px high with a 14 px label
- AND no entry's text MUST be cut below its baseline

#### Scenario: The same selected entry in Files and Mail
@e2e exclude covered by tests/vitest/workplaceApps.spec.js::the app sheets hold no shared rule no app sheet redeclares the accent or the selected entry, so every app shows the administrator's entry style and tests/vitest/workplaceLayout.spec.js::workplace layout: every app's standard structures leaves the selected entry to the navigation entry style: no accent or navigation token redeclared (vitest)
- GIVEN the light layout with the soft entry style
- WHEN a Files page and a Mail page render
- THEN the selected entry MUST carry the same background and text colour on both

#### Scenario: Mail follows the administrator's entry style
@e2e exclude covered by tests/vitest/workplaceApps.spec.js::the app sheets hold no shared rule no app sheet redeclares the accent or the selected entry, so every app shows the administrator's entry style (vitest)
- GIVEN the Zuiddrecht set, whose entry style is `soft`
- WHEN a Mail page renders
- THEN the selected folder MUST be the accent on its tint, as in Files and dossiq

#### Scenario: dossiq takes the shared rows
@e2e exclude covered in part by tests/vitest/workplaceLayout.spec.js::draws 34px navigation rows and the 20px sidebar title, and leaves the legacy navigation alone (vitest: the shared rule gives every app-navigation entry the `--tq-row` height, 34px in the workplace sheet, and names no app). Not asserted: the rendered 34px row and 14px text on a dossiq page in the Zuiddrecht set, which need a browser.
- GIVEN the Zuiddrecht set and a dossiq page
- WHEN its navigation renders
- THEN its entries MUST be 34 px high in 14 px text

#### Scenario: The shared rules name no app
@e2e exclude a property of the stylesheet, not of a page; covered by tests/vitest/workplaceLayoutSheet.spec.js::Scenario: The shared rules name no app, every selector starts at the content element and tests/vitest/workplaceLayoutSheet.spec.js::Scenario: The shared rules name no app, no selector holds an .app-<id> class of one app (vitest), seen failing when a rule named .app-mail
- GIVEN the section "Every app's standard structures" of `css/workplace-layout.css`
- WHEN its selectors are read
- THEN every selector MUST start at `:where(body:not(#body-login)) :is(#content, #content-vue)`
- AND no selector MUST contain `.app-mail`, `.app-calendar`, `.app-deck` or any other `.app-<id>` class

### Requirement: Every app's list rows are drawn as the boards draw them (REQ-TQSS-002)
While the layout is `light`, `NcListItem` rows in every app MUST be one column of rows with a hairline
in the border colour between them, not rounded tiles; the selected row MUST be the primary's light
tint with a 3 px primary edge at its start; an initials avatar in a row (`.list-item
.avatardiv__initials`) MUST be 32 px in the primary's light tint, and a picture avatar MUST keep its
picture and size. A link that is a row (a navigation entry, a list row, a table row, a card) MUST show
no underline and take the text colour. A link in running text MUST keep its underline. The rules MUST
set size, border and colour only, never `display`, `overflow` or `visibility` of an app's element.

#### Scenario: Contacts' list rows
@e2e exclude covered by tests/vitest/workplaceLayout.spec.js::draws list rows as one column with a hairline, the selected row in the light tint with a 3px primary edge (vitest)
- GIVEN the Zuiddrecht set and a contact selected in Contacts
- WHEN the list renders
- THEN the rows MUST be separated by a hairline
- AND the selected row MUST carry the primary's light tint and a 3 px primary edge

#### Scenario: A help link in Settings keeps its underline
@e2e exclude covered by tests/vitest/workplaceLayout.spec.js::takes the underline off rows only, so a link in running text keeps it (vitest)
- GIVEN the Zuiddrecht set
- WHEN the personal settings page renders
- THEN a link inside a settings section's text MUST be underlined

#### Scenario: Talk keeps its unread counter
@e2e exclude covered by tests/vitest/workplaceLayout.spec.js::workplace layout: every app's standard structures gives list rows geometry and colour only: no display, overflow or visibility (vitest)
- GIVEN a Talk conversation with unread messages
- WHEN the conversation list renders
- THEN its unread counter MUST stay visible

### Requirement: Every app's panels, buttons and empty states are drawn as the boards draw them (REQ-TQSS-003)
While the layout is `light`, in every app: the sidebar panel's title (`#app-sidebar-vue
.app-sidebar-header__mainname`) MUST be 20 px bold on a 26 px line, Deck's card panel included, with no
app drawing another size, and its tabs a strip of folder
tabs in text, the selected one joined to the panel; an icon-only button that is not large MUST be a
square of the default clickable area; a heading an app focuses itself (the sidebar title) MUST show no
focus ring while the root carries `data-thematiq-pointer`, and MUST show it from the keyboard; an
empty state (`NcEmptyContent`) MUST show its icon centred in a 64 px circle of the main background with
a hairline, over its title in 20 px bold. Every colour MUST read a token.

#### Scenario: The Files sidebar
@e2e tests/e2e/spec-coverage/same-shell-every-page.spec.ts
- GIVEN the Zuiddrecht set
- WHEN the sidebar of a file is opened
- THEN its title MUST be 20 px bold and its tabs a strip of folder tabs

#### Scenario: Deck's card title is the shared 20 px
@e2e exclude covered by tests/vitest/workplaceLayout.spec.js::workplace layout: every app's standard structures draws 34px navigation rows and the 20px sidebar title, and leaves the legacy navigation alone and tests/vitest/workplaceApps.spec.js::the app sheets hold no shared rule Deck's card panel title has no size of its own (vitest)
- GIVEN the Zuiddrecht set and an open Deck card
- WHEN the card panel renders
- THEN its title MUST be 20 px bold, as in the Files sidebar

#### Scenario: The keyboard keeps the ring
@e2e tests/e2e/spec-coverage/workplace-light-shell.spec.ts
- GIVEN a sidebar whose title the app focuses
- WHEN the person reached it with the keyboard
- THEN the title MUST show the focus ring

#### Scenario: An empty folder
@e2e tests/e2e/spec-coverage/workplace-light-shell.spec.ts
- GIVEN an empty folder in Files
- WHEN it renders
- THEN its icon MUST sit in a 64 px circle over a 20 px bold title

### Requirement: The navigation rail is one mechanism (REQ-TQSS-004)
`css/workplace-layout.css` MUST carry the navigation rail once: one registered property
`--thematiq-rail`, and the folded rules under `@container style(--thematiq-rail: 1)` on
`.app-navigation`: from 1024 px wide a 64 px column of icons with a small label under each; keyboard
focus in the column or an open menu MUST unfold it at once, the pointer after 200 ms; an entry without
an icon MUST NOT show in the rail; with reduced motion the pointer MUST unfold it at once; a browser
without style queries MUST keep the column unfolded. Whether an app's navigation folds is the app's
own declaration, never a list of app names in the shared sheet: an app that declares
`--thematiq-nav-fold: sidebar` (on `:root` from its sheet, or on the body) MUST fold while its sidebar
(`#app-sidebar-vue`) is open, by one shared rule under `@container style(--thematiq-nav-fold: sidebar)`
(Deck declares it: a card is open); an app's sheet MAY instead set `--thematiq-rail: 1` on its content
element, the navigation's ancestor the shared rules read, in another state its board folds it (Mail: a
conversation is open). An app sheet MUST NOT declare a rail property or the folded rules of its own. An
app that declares nothing MUST keep its full navigation.

#### Scenario: Mail folds through the shared rail
@e2e exclude covered in part by tests/vitest/workplaceLayout.spec.js::carries the rail once: one registered property, folded rules under its style query, switched on only for an app that declares the fold and tests/vitest/workplaceApps.spec.js (vitest: the rail is one shared mechanism and Mail's sheet reads it); the 64 px width with a label per folder needs Mail and a conversation in a browser
- GIVEN Mail in a 1440 px window
- WHEN a conversation is opened
- THEN the navigation MUST be 64 px wide with an icon and a label per folder

#### Scenario: Deck declares the fold
@e2e exclude covered by tests/vitest/workplaceApps.spec.js::Deck declares the fold while its sidebar is open and sets no rail itself and tests/vitest/workplaceLayout.spec.js::carries the rail once: one registered property, folded rules under its style query, switched on only for an app that declares the fold (vitest)
- GIVEN Deck in a 1440 px window
- WHEN a card is opened in the sidebar
- THEN the navigation MUST be 64 px wide through the shared declared-fold rule

#### Scenario: An app that declares nothing never folds
@e2e exclude covered by tests/vitest/workplaceLayout.spec.js::carries the rail once: one registered property, folded rules under its style query, switched on only for an app that declares the fold (vitest: the rail is switched on only under the declared-fold query and the shared rules name no app) and tests/vitest/workplaceApps.spec.js (vitest: mail.css sets no rail property)
- GIVEN a Files page with the sidebar open, Files declaring no fold
- WHEN it renders
- THEN the navigation MUST keep its full width

### Requirement: The light layout's script acts on every page (REQ-TQSS-005)
While the layout is `light`, every page MUST load `js/workplace-apps.js`, whatever the header style.
`css/workplace-layout.css` MUST set `--thematiq-light-layout: 1` on the root, and the script MUST do
nothing while it is missing. On every page it MUST mark the root `data-thematiq-pointer` while the
person uses a pointer and clear it on a key press, and it MUST offer the words mechanism: a translated
word set as a quoted CSS variable on the root. It MUST write text only.

#### Scenario: Files gets the input mode
@e2e exclude covered by tests/vitest/workplaceApps.spec.js::marks pointer use and clears the mark on a key press (vitest) and tests/vitest/workplaceApps.spec.js::marks pointer use on a Files page and asks nothing of Deck there (vitest)
- GIVEN the light layout and a Files page
- WHEN the person clicks and then presses a key
- THEN the root MUST carry `data-thematiq-pointer` after the click and not after the key

#### Scenario: Without the light layout
@e2e tests/e2e/spec-coverage/workplace-layout-app-sheets.spec.ts
- GIVEN the default layout
- WHEN a page renders
- THEN `js/workplace-apps.js` MUST NOT be loaded, and run on its own it MUST change nothing

### Requirement: Every app's content panel has one ground
While the layout is `light`, one rule in `css/workplace-layout.css` MUST give the content panel
(`#app-content-vue`) of every app the scheme's main background, read from the body's
`--thematiq-global-color-main-background`; core Dashboard, the admin and personal settings pages
(`.app-settings`, whose boards draw their cards on the page ground) and a page nextcloud-vue draws on
the page ground (`.cn-app-root--page-ground`) MUST keep the page ground. No sheet under `css/workplace-apps/`
MUST set the content panel's ground.

#### Scenario: Calendar, Deck and Files share the panel ground
@e2e exclude covered by tests/vitest/contentGround.spec.js::the shared rule paints the panel with the body's main background and tests/vitest/contentGround.spec.js::the %s sheet sets no ground of the content panel (vitest)
- GIVEN the light layout
- WHEN Calendar, Deck or Files renders
- THEN its content panel MUST carry the main background from the shared rule, and neither app sheet MUST set it

#### Scenario: Dashboard canvases and settings pages keep the page ground
@e2e tests/e2e/spec-coverage/workplace-light-shell.spec.ts
- GIVEN the light layout
- WHEN core Dashboard, a Conduction dashboard page on the page ground, or an admin or personal settings page renders
- THEN the shared rule MUST NOT match its content panel

### Requirement: Every app's sidebar has one width
While the layout is `light`, one rule set in `css/workplace-layout.css` MUST give the sidebar
(`#app-sidebar-vue`) of every app the same width, 400 px unless `--thematiq-sidebar-width` says
otherwise, with a hairline at its start, the same header padding, a 13 px muted subtitle and a tab's
content 16 px in. The rules MUST outrank nextcloud-vue's board look, so a Conduction index page's
sidebar is the same panel. No sheet under `css/workplace-apps/` MUST set the sidebar's width or inner
padding.

#### Scenario: Files, Deck and a Conduction index page share the sidebar
@e2e exclude covered by tests/vitest/sidebarWidth.spec.js::the shared rule sets one width for every app and tests/vitest/sidebarWidth.spec.js::the %s sheet sets no sidebar width or inner padding (vitest)
- GIVEN the light layout
- WHEN a sidebar opens in Files, in Deck (cards in the sidebar) or on a Conduction index page
- THEN it MUST be 400 px wide with the shared padding, and no app sheet MUST set its width

### Requirement: What stays app-specific is listed (REQ-TQSS-006)
An app's sheet under `css/workplace-apps/` MUST hold only content that exists in that app:
- Mail: its New message button mapped to the shared new-item button with a pencil and no refresh
  button; the 410 px list column and the list search field's inset; the date groups for screen readers
  only; the paperclip as the only attachment mark; the 8 px unread dot; the conversation as cards under
  a 20 px subject bar; attachment rows; Reply first; the empty reading pane with the envelope and
  "Select a conversation"; the rail's trigger; the account fold; `#openregister-mail-sidebar`.
- Calendar: the date picker and the navigation head's order; the grid; entries, past entries and
  unanswered or tentative entries; the month view's numbers, badge and chips; week day labels;
  "New event"; the event popover.
- Deck: the board's canvas and title row; the columns and their headings; card faces with labels,
  number, initials, short due date, project and mail lines and the priority mark; the card mid-move;
  the rail's trigger. Deck's card panel title MUST NOT have a size
  of its own: it is the shared 20 px of REQ-TQSS-003.
Each sheet MUST set `--thematiq-app-layer` to its app on the root. The script MUST set an app's words
and run an app's redraw only on that app's page (`#content.app-<app>` or `#content-vue.app-<app>`) while
`--thematiq-app-layer` names it; the Deck API MUST be asked on a Deck page only.

#### Scenario: Files asks nothing of Deck
@e2e exclude covered by tests/vitest/workplaceApps.spec.js::marks pointer use on a Files page and asks nothing of Deck there (vitest)
- GIVEN the light layout and a Files page
- WHEN the script runs
- THEN the Deck API MUST NOT be asked and no Deck or Calendar redraw MUST start

#### Scenario: Mail's sheet holds no shared rule
@e2e exclude covered by tests/vitest/workplaceApps.spec.js::the app sheets hold no shared rule mail.css styles no navigation row, caption, panel title or tab on its own and tests/vitest/workplaceApps.spec.js::the app sheets hold no shared rule Mail names the caption only inside the account fold, and sets nothing there but order or display (vitest)
- GIVEN `css/workplace-apps/mail.css`
- WHEN its selectors are read
- THEN none MUST style `.app-navigation-entry`, `.app-navigation-caption` or `.app-sidebar-tabs__tab` on its own
- AND a rule that names `.app-navigation-caption` MUST be part of the account fold: on a Mail page, it MUST
  use the caption only to tell one account's rows from the next and MUST set nothing but `order` or `display`

### Requirement: No page pays more layout CSS than Mail paid (REQ-TQSS-007)
For every page, the stylesheets `LayoutStylesheets` gives it under the Zuiddrecht and La Frankendesk sets MUST together
weigh no more than 76,165 bytes, and 13,777 bytes gzipped at level 9, measured with their comments stripped. Adding a
comment to a sheet MUST NOT change the measured weight. This holds for Files, Mail, Calendar, Deck and a page without an
open app.

#### Scenario: Deck under the cap
@e2e exclude covered by tests/vitest/layoutBudget.spec.js::%s stays under the budget, raw and gzipped (vitest)
- GIVEN the Zuiddrecht set
- WHEN the stylesheets of a Deck page are summed without their comments
- THEN they MUST weigh at most 76,165 bytes and 13,777 bytes gzipped

#### Scenario: Files under the cap
@e2e tests/e2e/spec-coverage/workplace-light-shell.spec.ts
- GIVEN the Zuiddrecht set
- WHEN the stylesheets of a Files page are summed without their comments
- THEN they MUST weigh at most 76,165 bytes and 13,777 bytes gzipped

#### Scenario: Comments do not count against the budget
@e2e exclude covered by tests/vitest/layoutBudget.spec.js::what the budget measures does not change when a sheet gains a comment and no rule (vitest)
- GIVEN a layout sheet that a page loads gains a comment and no rule
- WHEN the budget measures that page
- THEN the measured bytes for that page MUST NOT change

### Requirement: Apps without a layer keep their layout (REQ-TQSS-008)
Under the light layout and the workplace header, Files, the personal and the administration settings,
Talk and Contacts MUST open with no horizontal scroll of the page at 1440 px and at 390 px, with every
navigation entry's text inside its entry, with the content beside the navigation and not under it at
1440 px, and with the brand start in the bar.

#### Scenario: The four apps in the light layout
@e2e tests/e2e/spec-coverage/same-shell-every-page.spec.ts
- GIVEN the Zuiddrecht set
- WHEN Files, the personal settings, the administration settings, Talk and Contacts are opened at 1440 px and at 390 px
- THEN no page MUST scroll sideways
- AND every navigation entry's text MUST sit inside its entry
- AND the bar MUST start with the organisation and the page's name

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
@e2e exclude covered by tests/Unit/Service/LoginCopyServiceTest.php::testTheCardWordsFollowTheLanguage (phpunit)
- GIVEN the set `zuiddrecht` and a browser asking for Dutch
- WHEN the login page renders
- THEN the password label MUST read "Wachtwoord", the switch "Onthoud mij" and the device login "Inloggen met een apparaat"

#### Scenario: A language without a translation
@e2e exclude covered by tests/Unit/Service/LoginCopyServiceTest.php::testTheCardWordsFollowTheLanguage (phpunit)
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
@e2e exclude covered by tests/Unit/Service/LoginCopyServiceTest.php::testLaFrankendeskShipsTheBoardsCopy (phpunit)
- GIVEN the set `frankendesk` and a Dutch browser
- WHEN the login page renders
- THEN under the card MUST be Launchpad, Bestanden, Docs, Element, OpenProject and XWiki
- AND the SSO button MUST read "Inloggen met je account" with "Via Keycloak, het inlogsysteem van je organisatie" under it

#### Scenario: An icon that is not a path
@e2e exclude covered by tests/Unit/Service/LoginPartsTest.php::testOnlyAPathAndALabelInTheLanguagePass (phpunit)
- GIVEN a part whose icon holds markup
- WHEN the parts are resolved
- THEN that part MUST be left out

### Requirement: The Login Logo Has Its Own Width
With the light layout, the guest header MUST stretch across the guest column and the logo above
the login card MUST be sized independently of its parent: `min(var(--thematiq-login-logo-width,
320px), calc(100vw - 32px))` wide, 56px high, `max-width: none`, its image drawn with `contain`
and centred, so a wordmark is never cropped and the box never collapses in a flex-centred column.

#### Scenario: A wordmark above the card
@e2e exclude covered by tests/Unit/LoginLogoAndCardRadiusSheetTest.php::testTheLogoBoxIsSizedByMinAndDrawnWithContain and ::testTheGuestHeaderStretches (phpunit: the logo rule's min() width, contain and the stretching guest header read from css/workplace-login.css)
- GIVEN `css/workplace-login.css`
- WHEN the rule for `#header.header-guest .logo` is read
- THEN its width MUST be the `min()` above, not a percentage, and its background size `contain`
- AND the guest header rule MUST stretch the header

### Requirement: A Guest Page's Card Follows The Login Card Radius
`.body-login-container` on a guest page MUST read `--nldesign-component-login-box-border-radius`,
falling back to `--border-radius-container-large`.

#### Scenario: A set pins its login card radius
@e2e exclude covered by tests/Unit/LoginLogoAndCardRadiusSheetTest.php::testAGuestPagesCardReadsTheLoginCardRadius (phpunit: the guest page card's radius reads the login box radius token with the container radius as fallback)
- GIVEN a set whose tokens name `--nldesign-component-login-box-border-radius: 8px`
- WHEN a guest page draws its card
- THEN the card's radius MUST read that token

### Requirement: The SSO button may carry an icon from the login copy
A token set's `login` block (or the administrator's login copy) MAY carry `sso_icon`, one SVG path in a 24px box.
A value that is not one SVG path MUST be dropped. With exactly one alternative login, the login page MUST draw the
icon once, 18px, `aria-hidden`, before the button's words. Without the key the button MUST be drawn as before.

#### Scenario: The La Frankendesk set's shield
@e2e exclude covered by tests/Unit/Service/LoginCopyServiceTest.php::testLaFrankendeskShipsTheBoardsCopy (phpunit: the shield path is the copy's ssoIcon) and tests/vitest/loginCopy.spec.js::"draws the SSO icon once before the button's words" (vitest)
- GIVEN the `frankendesk` set with `sso_icon` set to the shield path
- WHEN the login page loads with one alternative login
- THEN the SSO button MUST show one icon before "Inloggen met je account"

#### Scenario: A value that is not a path is dropped
@e2e exclude a pure data rule on the set's declared values: which values are kept or dropped before any page uses them; proven by LoginCopyServiceTest::testSsoIconTakesOneSvgPathOnly
- GIVEN `sso_icon` set to `<svg onload="x">`
- WHEN the copy resolves
- THEN it MUST NOT carry `ssoIcon`

### Requirement: A token set may give an app its own icon in the apps menu
An `app_menu` block (the set's manifest entry or the administrator's `app_menu_config`) MAY carry `app_icons`, a map
of app id, or of external app key `external-<id>`, to `{path, stroke?}`: `path` 24px SVG path data, `stroke` a width
from 0.5 to 4. The override MUST win app by app and MUST NOT drop the set's icon of an app it does not name. An entry
with an invalid key or with anything but SVG path data in `path` MUST be dropped; a stroke out of range MUST be left
out. A kept icon MUST replace the app's own icon on its tile in the apps menu and on its pin in the top bar, drawn as
an outline at the stroke width or filled without one, in the colour the set gives that icon. Without `app_icons` every
app MUST keep its own icon.

#### Scenario: KvK draws the board's outline glyphs for its external systems
@e2e exclude covered by tests/vitest/appMenuAppIcons.spec.js::'draws a configured path on an external app’s tile in place of its own icon' and 'the kvk set gives the UBO register the board outline of two people at stroke 1.6' (vitest)
- GIVEN the token set `kvk`, whose `app_icons` give `external-ubo-register` the board's two-person outline at 1.6
- AND an external app `ubo-register` with the library icon `key`
- WHEN the apps menu opens
- THEN the UBO-register tile MUST draw the outline at stroke 1.6, not the key
- AND an external app without a configured glyph MUST keep its own icon

### Requirement: The selected navigation entry may be drawn as a rail
`navigation_active_style` MUST also accept `rail`. With `rail` resolved, the page MUST load
`navigation-active-rail` after `navigation-width` and MUST NOT load `navigation-active-soft`. The stylesheet MUST
draw the selected entry on the primary's light tint with a straight inset rail in the primary on its inline start,
`--thematiq-navigation-rail-width` wide (2px when unset), square corners and a 700 label in the primary, and MUST
write no colour literal.

#### Scenario: The rail is a value of the option
@e2e exclude a pure data rule on the set's declared values: which values are kept or dropped before any page uses them; proven by tests/Unit/Service/LayoutOptionValuesTest.php
- GIVEN the option `navigation_active_style`
- WHEN the value `rail` is checked
- THEN it MUST be accepted
- AND `header_style` MUST NOT accept it

#### Scenario: La Frankendesk names the rail
@e2e exclude covered by tests/Unit/Service/LayoutOptionsServiceTest.php::testLaFrankendeskWearsTheHairlineBar (phpunit)
- GIVEN no stored choice and the active set `frankendesk`
- WHEN the stylesheets are resolved
- THEN they MUST be `workplace-layout`, `header-workplace`, `header-hairline`, `navigation-width`, `navigation-active-rail` and `page-watermark`, in that order

#### Scenario: Other sets keep their entry
@e2e exclude a pure data rule on the set's declared values: which values are kept or dropped before any page uses them; proven by tests/vitest/layoutOptions.spec.js
- GIVEN the shipped sets other than `frankendesk`
- WHEN their layout blocks are read
- THEN none MUST name `rail`

### Requirement: A Set May Show The Number Of Unread Notifications On The Bell
With the workplace header, a token set that sets `--thematiq-bell-count: 1` MUST show the number of the
signed-in person's unread notifications on the bell; every other set MUST keep the plain dot and the
page MUST NOT ask the notifications API for it.

#### Scenario: KVK with three unread notifications
@e2e tests/e2e/spec-coverage/workplace-bell-count.spec.ts
- GIVEN the kvk set and a person with three unread notifications
- WHEN any page is drawn
- THEN the bell's button MUST carry `data-thematiq-bell-count="3"`
- AND the badge MUST show "3" in 11px bold white figures on the unread red, at least 18px wide

#### Scenario: More than 99
@e2e tests/e2e/spec-coverage/workplace-bell-count.spec.ts
- GIVEN 120 unread notifications
- THEN the badge MUST show "99+"

#### Scenario: Another set
@e2e tests/e2e/spec-coverage/workplace-bell-count.spec.ts
- GIVEN the zuiddrecht set
- WHEN any page is drawn
- THEN no request for the number MUST be made and the bell MUST keep its dot

#### Scenario: The dot goes
@e2e tests/e2e/spec-coverage/workplace-bell-count.spec.ts
- GIVEN the badge shows a number
- WHEN the notifications app drops its dot (everything read)
- THEN the number MUST be removed

### Requirement: The Unread Mark On The Bell Is Red In Every House Style
While the signed-in person has an unread notification, the mark on the header's bell (the dot, or
the count where a set shows one) MUST be filled with `--thematiq-bell-unread`, which MUST default to
the set's error red (`--nldesign-color-error`), and a count's figures MUST use
`--thematiq-bell-unread-text`, defaulting to the error button's label colour. A set MAY name another
red for the token; no set MUST paint the mark in its accent or badge colour.

#### Scenario: A set without a count
@e2e tests/e2e/spec-coverage/workplace-bell-count.spec.ts
- GIVEN the vaartveld set and a person with an unread notification
- WHEN any page is drawn
- THEN Nextcloud's dot on the bell MUST be filled with #B30000

#### Scenario: A set with a count
@e2e tests/e2e/spec-coverage/workplace-bell-count.spec.ts
- GIVEN the kvk set and a person with two unread notifications
- WHEN any page is drawn
- THEN the badge MUST show "2" in white on #d70d0d

### Requirement: A grouped app without a navigation entry may link a tile of its own
An app of `app_menu.groups` MAY carry `href`, a path on this server (a leading slash; letters, digits, `_`, `-`, `.`
and `/`; no `//` and no `..`). Any other `href` MUST be dropped. When Nextcloud draws no tile for the app id, the apps
menu MUST add one tile linking to `href`, named by the app's `title` (else its id), with its description, configured
glyph and place in the groups. An app Nextcloud draws a tile for MUST NOT get a second one. Without `href` the menu
MUST add nothing.

#### Scenario: KvK shows Thema
@e2e exclude covered by tests/vitest/appMenuAppIcons.spec.js::'draws a tile of its own for a grouped app with an href that Nextcloud draws none for' and 'the kvk set gives thematiq a Thema link tile with its glyph (KvK shows Thema)' (vitest)
- GIVEN the kvk set, whose groups give thematiq the href `/index.php/settings/user/theming` and the title Thema
- AND thematiq has no navigation entry
- WHEN the apps menu opens
- THEN a Thema tile MUST link to `/index.php/settings/user/theming` with the thematiq glyph

#### Scenario: Only a local path is kept
@e2e exclude a pure data rule on the set's declared values: which values are kept or dropped before any page uses them; proven by tests/Unit/Service/AppMenuServiceTest.php
- GIVEN group apps with the hrefs `https://example.org/`, `//example.org/` and `/index.php/../x`
- WHEN the menu is resolved
- THEN none of them MUST carry an href

### Requirement: A token set may shape the apps menu's sections and footer
A token set's `app_menu` block, and the administrator's `app_menu_config`, MAY carry `external_title`,
`settings_label` and `count` (texts by the login copy's rules), `hint_place` (only "title" acts) and `external_open`
(a JSON boolean; any other value MUST be ignored). Without them the apps menu MUST be drawn as before. With
`external_open` true, the external apps MUST NOT fold, MUST follow the apps under the section heading, and the fold
MUST count the apps only. `external_title` MUST replace the heading's text. With `hint_place` "title" the drag hint
(the block's `hint`, else the built-in one) MUST sit beside the title, the keyboard hint MUST stay available to
assistive technology only, and the footer MUST NOT show the hints. `settings_label` MUST replace the footer's menu
settings label. `count` MUST be shown at the footer's end with `{apps}` and `{systems}` filled with the shown apps and
external apps, and MUST follow a change of the shown entries.

#### Scenario: The KVK set ships the board's menu
@e2e exclude covered by tests/Unit/Service/AppMenuServiceTest.php::testKvkShipsTheBoardsMenuOptions (phpunit)
- GIVEN the token set `kvk` and a Dutch request
- WHEN the menu is resolved
- THEN `externalTitle` MUST be "KVK-systemen", `externalOpen` true, `hintPlace` "title", `settingsLabel` "Appmenu
  instellen" and `count` "{apps} apps, {systems} systemen"
- AND the first group MUST list launchpad first and dossiq described as "zaken Handelsregister"

#### Scenario: A switch that is not a boolean is ignored
@e2e exclude a pure data rule on the set's declared values: which values are kept or dropped before any page uses them; proven by tests/Unit/Service/AppMenuServiceTest.php
- GIVEN an override with `external_open` "yes"
- WHEN the menu is resolved
- THEN `externalOpen` MUST NOT be returned

#### Scenario: The external apps stay open with a count
@e2e exclude covered by tests/vitest/appMenuBoardOptions.spec.js::keeps the external apps open under the set heading and counts the entries (vitest)
- GIVEN the open menu with eleven apps, four external apps, `externalOpen`, `externalTitle` "KVK-systemen" and `count`
  "{apps} apps, {systems} systemen"
- WHEN it is arranged
- THEN no external app MUST be folded, the heading MUST read "KVK-systemen" and the footer MUST end with
  "11 apps, 4 systemen"

#### Scenario: Zuiddrecht's menu is unchanged
@e2e exclude covered by tests/vitest/appMenuBoardOptions.spec.js::arranges the menu as before without the options (vitest on the real apps menu script)
- GIVEN a menu without the keys
- WHEN it is arranged
- THEN the external apps MUST fold behind the toggle, the hints MUST be in the footer and no count MUST be drawn

### Requirement: The KVK Chrome Keeps Its Board Colours Against Stronger Rules
With the kvk set, the header's written create button MUST draw its label white, and the app
navigation MUST draw a 1px rule on its end, a 500 create label and 4px footer rows.

#### Scenario: Dossiq's work queue
@e2e exclude covered in part by tests/vitest/headerCreate.spec.js (vitest: the dossiq set's create button carries the written label "Nieuwe zaak") and tests/vitest/kvkSidebar.spec.js::draws the column rule once and the labels 42px into the row (vitest: the kvk set switches on the 1px rule at the navigation's end); the white-on-magenta colour at 1440px needs the page in a browser
- GIVEN the kvk set
- WHEN the work queue is drawn at 1440px
- THEN "Nieuwe zaak" in the bar MUST be white on magenta
- AND the navigation box MUST have a 1px end border

### Requirement: The Search Field Never Lies Under A Written Create Button
With a written create button in the workplace bar, the search field MUST stay in the flow of the
bar's end, so the button and the field never overlap.

#### Scenario: The KVK bar at 1440px
@e2e exclude covered by tests/vitest/kvkHeader.spec.js::spaces the bar's end 4px apart and ends the field 16px before the create button (vitest: the field ends 16px before the create button, whose 8px margin the 4px gap adds to, and the field is static in the flow, at most 420px); the box comparison at 1440px needs the page in a browser
- GIVEN the kvk set (a written create button) and no pinned apps
- WHEN an app page is drawn at 1440px
- THEN the search field's box MUST NOT intersect the create button's box

#### Scenario: A set with the round plus
@e2e exclude covered in part by tests/vitest/kvkHeader.spec.js::leaves the shared bar alone: other sets keep 68px and the round plus (vitest on the shared sheets: the round plus stays the default and the labelled create flag is only the kvk set's); the centred field at 1440px needs the page in a browser
- GIVEN the zuiddrecht set
- WHEN an app page is drawn at 1440px
- THEN the search field MUST stay centred in the bar as before

### Requirement: The Search Field Fills The Bar Without A Create Button
On a page without a create button of its own, with titled pinned apps, the kvk set's search field
MUST fill the room between the last pin and the bell, up to 420px, as the board's flex field does.

#### Scenario: The KVK start page at 1440px
@e2e exclude covered by tests/vitest/kvkHeader.spec.js::lets the search field fill the bar beside titled pins without a create button (vitest: the field flexes from 200px up to 420px with no start margin on a bar with titled pins); the 16px gaps to the last pin and the bell at 1440px need the page in a browser
- GIVEN the kvk set, titled pins and no create button (the start page)
- WHEN the page is drawn at 1440px for a user with a short name
- THEN the search field MUST start 16px after the last pin and end 16px before the bell

### Requirement: The KVK Set Carries The Copy Of Its Sign-in Board
The kvk token set MUST carry a `login` block with the words board kvk/SignIn writes, in Dutch and
English: the title, the intro line, the SSO label, the divider, the field and remember labels, the
submit, reset and device labels and the footer line.

#### Scenario: The Dutch copy resolves from the set
@e2e tests/e2e/spec-coverage/workplace-kvk-login.spec.ts
- GIVEN the kvk set's `login` block from `token-sets.json`
- WHEN the login copy is resolved for `nl`
- THEN the title MUST be "Inloggen op de werkplek"
- AND the SSO label MUST be "Inloggen met je KVK-account"
- AND the footer MUST be "KVK · werkplek op Nextcloud"

### Requirement: The KVK Navigation Column Follows kvk/Sidebar
With the kvk set, the app navigation MUST draw its column as board kvk/Sidebar: 20px top and 14px
side padding, 42px square entries 10px in from the column, and every count orange with dark figures.

#### Scenario: Dossiq's work queue (kVK Navigation Column Follows kvk/Sidebar)
@e2e exclude covered in part by tests/vitest/kvkSidebar.spec.js::draws the column rule once and the labels 42px into the row and tests/vitest/kvkSidebar.spec.js::draws counts in the set badge colours, 22px round (vitest: the column inset, the entry inset and the set's badge colours); the 14px and 20px positions of the create button at 1440px need the page in a browser
- GIVEN the kvk set and Dossiq's navigation in nextcloud-vue's board look
- WHEN the work queue is drawn at 1440px
- THEN the create button MUST start 14px from the column's edge and 20px from its top
- AND "Mijn werk" and "Werkvoorraad" MUST show their counts on the set's badge colour

### Requirement: The Login Panel's Feature Block May Have Its Own Corner
The login aside's feature block MUST read `--thematiq-login-feature-radius` first, then
`--thematiq-login-aside-radius`, then `--border-radius-container`.

#### Scenario: KVK's panel
@e2e exclude covered in part by tests/vitest/kvkLoginPanelCorners.spec.js (vitest on the files the login page loads: the kvk set gives the panel radius 0 and the feature radius 8px, and the login sheet reads the feature radius first, then the panel radius; the rendered corners at 1440px need the login page in a browser)
- GIVEN the kvk set (panel radius 0, feature radius 8px)
- WHEN the login page is drawn at 1440px
- THEN the figure cards MUST be square and the Werkplek block MUST have an 8px corner

### Requirement: The Login Panel Starts Under The Band On Its Own Ground
The login aside MUST start `--thematiq-login-band-height` (default 0) below the window top and MUST
carry `--thematiq-login-aside-ground` (default `--color-primary-element-light`) as its background
colour under its gradient.

#### Scenario: A set with a 6px band
@e2e tests/e2e/spec-coverage/workplace-kvk-login.spec.ts
- GIVEN a set that sets `--thematiq-login-band-height` to 6px
- WHEN the login page is drawn at 1440px with an aside
- THEN the aside MUST start at y=6
- AND a set that sets nothing MUST keep the aside at y=0

### Requirement: The Login Panel May Show A Named Watermark
Without a shipped `<set>-emblem-grey.svg`, the panel's watermark MUST read
`--thematiq-login-aside-watermark`, centred in its square.

#### Scenario: The theming logo as the watermark
@e2e exclude covered by tests/Unit/LoginAsideWatermarkSheetTest.php::testTheNamedMarkIsTheWatermarkImage and tests/Unit/LoginAsideWatermarkSheetTest.php::testTheMarkIsCentredInAFiveHundredTwentyPixelSquare and tests/Unit/LoginAsideWatermarkSheetTest.php::testTheSetsWatermarkOpacityApplies (phpunit), which read css/workplace-login.css: the aside's watermark takes the mark the set names, centred and contained in a 520px square at the set's opacity
- GIVEN a set that names `var(--image-logo)` as the panel watermark
- WHEN the login page is drawn with an aside
- THEN the logo MUST be drawn centred in the 520px square at the set's watermark opacity

### Requirement: The Device Login Sits In The Footer Of The Two-column Page
With an aside, the login page MUST show the device login as a link at the top of the footer that
presses Nextcloud's device login button, and MUST hide that button in the card. Without an aside
the card's button MUST stay and the footer link MUST NOT show.

#### Scenario: Pressing the footer link
@e2e tests/e2e/spec-coverage/workplace-login-aside.spec.ts
- GIVEN a login card with a device login
- WHEN the reader presses "Inloggen met een apparaat" in the footer
- THEN Nextcloud's device login button MUST be pressed

### Requirement: A Footer Link Without A Hint Closes The Footer Line
When the login copy has a footer line and a footer link but no footer hint, the link MUST follow the
footer line after " · ", in the same paragraph.

#### Scenario: KVK's footer
@e2e exclude covered by tests/vitest/loginCopy.spec.js::closes the footer line with a link that has no hint (vitest on the real login script; the kvk set's own words are asserted in tests/Unit/Service/LoginCopyServiceTest.php::testKvkShipsTheSignInBoardsCopy)
- GIVEN footer "KVK · werkplek op Nextcloud" and link "Storing en onderhoud" to `/status.php`
- WHEN the login page is drawn
- THEN the footer line MUST read "KVK · werkplek op Nextcloud · Storing en onderhoud"

### Requirement: A Set May Untick Remember Me By Default
The login copy key `remember_default` MUST accept only `on` and `off`. With `off`, the login page
MUST untick Remember me once when the form first shows it ticked, and MUST NOT untick it again.

#### Scenario: KVK's form
@e2e exclude covered by tests/vitest/loginCopy.spec.js::unticks Remember me once when the set says off (vitest; the box starts unticked and stays ticked once a reader ticks it; the kvk set carrying remember_default off is asserted in tests/Unit/Service/LoginCopyServiceTest.php::testKvkShipsTheSignInBoardsCopy)
- GIVEN the kvk set with `remember_default: off`
- WHEN the login form is shown
- THEN Remember me MUST be unticked
- AND a reader who ticks it MUST keep it ticked

### Requirement: A Login Block May Carry An Aside Drawn Beside The Form
A token set's `login` block (or the administrator's override) MAY carry `aside` with `figures` (a
list of `{label, value, caption}`) and `feature` (`{eyebrow, title, text}`). With an aside, the light
workplace MUST draw the login page in two columns from 1024px wide: the form in a start-aligned
column without a card, the aside filling the rest of the window. Below 1024px the aside MUST NOT be
drawn. Every value MUST be written as text.

#### Scenario: The aside resolves in the page's language
@e2e exclude covered by tests/Unit/Service/LoginAsideTest.php::testFiguresAndFeatureFollowTheLanguage (phpunit)
- GIVEN a `login` block with two figures, one without a value, and a feature with a title
- WHEN the copy is resolved for `en`
- THEN `aside.figures` MUST hold only the figure with a value, in English
- AND `aside.feature` MUST hold the English title

#### Scenario: The page is drawn in two columns
@e2e tests/e2e/spec-coverage/workplace-login-aside.spec.ts
- GIVEN the resolved copy has an aside
- WHEN the login page loads with the light workplace
- THEN an `aside.thematiq-login-aside` MUST be the last child of the body, drawn once
- AND the body MUST carry `data-thematiq-login-aside`

#### Scenario: No aside, no change
@e2e tests/e2e/spec-coverage/workplace-login-aside.spec.ts
- GIVEN the resolved copy has no aside, or one with neither a figure value nor a feature title
- WHEN the login page loads
- THEN no aside MUST be drawn and the body MUST NOT carry `data-thematiq-login-aside`

### Requirement: A Page Address May Word The Search Field
A key of `search_placeholders` that starts with `/` MUST name the start of a page address. On a page whose address
(without the web root and `/index.php`) starts with such a key, the search field MUST show that key's words, the
longest matching key first, over the app's words. Without a matching key the app's words MUST stay.

#### Scenario: KVK dashboard
@e2e exclude covered by tests/vitest/searchPlaceholder.spec.js::'KVK dashboard: the address key wins on a dashboard, also after moving there without a reload, and the app words stay on the start page' (vitest) and tests/Unit/Service/SearchPlaceholderServiceTest.php::testPageEntries (phpunit)
- GIVEN `search_placeholders` `{"launchpad": "Zoek op het intranet", "/apps/launchpad/dashboards/": "Zoek in alle apps"}`
- WHEN /index.php/apps/launchpad/dashboards/<id> is drawn, or LaunchPad moves there without a reload
- THEN the search field MUST read "Zoek in alle apps"
- AND on /apps/launchpad/start it MUST read "Zoek op het intranet"

#### Scenario: A map without address keys
@e2e exclude covered by tests/vitest/searchPlaceholder.spec.js::'a map without address keys: a dashboard address keeps the app words' (vitest) and tests/Unit/Service/SearchPlaceholderServiceTest.php::testInjectProvidesAndLoads (phpunit)
- GIVEN a map with app ids and `*` only
- WHEN any page is drawn
- THEN the words MUST be the same as before this change

### Requirement: A Named Page May Mark No Pinned App Current
For a set that puts `--thematiq-pin-current-on-named-page: none` on the pin row, the open app's pin MUST NOT carry
`aria-current` (nor its look) while the root element carries a non-empty `data-page-name`. Every other set MUST mark
the open app's pin current as before.

#### Scenario: KVK dashboard (named Page May Mark No Pinned App Current)
@e2e exclude covered by tests/vitest/appMenuPins.spec.js::'takes the current mark off the open app on a page that names itself, only when the sheets ask' and tests/vitest/namedPagePinCurrent.spec.js::'the kvk set asks for it on its pin row' (vitest)
- GIVEN the kvk set, Intranet (launchpad) pinned, and LaunchPad showing a dashboard with `data-page-name="Dashboard"`
- WHEN the bar is drawn or the attribute appears without a reload
- THEN no pin MUST be current
- AND when the attribute is removed the Intranet pin MUST be current again

#### Scenario: Another set (named Page May Mark No Pinned App Current)
@e2e exclude covered by tests/vitest/namedPagePinCurrent.spec.js::'no other sheet sets it, so zuiddrecht keeps the open app current' and tests/vitest/appMenuPins.spec.js::'takes the current mark off the open app on a page that names itself, only when the sheets ask' (vitest)
- GIVEN the zuiddrecht set and a dashboard with `data-page-name`
- WHEN the bar is drawn
- THEN the open app's pin MUST stay current

### Requirement: The page watermark is not hidden by a ground inside the content panel
While the page watermark is on, a set MAY draw the same mark on an opaque ground inside the content panel, reading
`--thematiq-page-watermark-display`, which the page watermark sheet sets to `flex` and which is unset otherwise. The kvk
set MUST draw it on a launchpad dashboard region with a look background, over that ground and under the cards.

#### Scenario: the KCC page in the kvk set
@e2e exclude the placement is read from the kvk sheet, not measured on a rendered launchpad page; covered by tests/vitest/kvkWatermarkOverLookGround.spec.js::'draws the mark after the ground, under the cards, as the panel does' (6%, over the ground, under the cards) and ::'sits at the window's bottom right, past its edges, so the window crops it' (vitest)
- GIVEN the kvk set with page_watermark on and the KCC dashboard with look background #efefef
- WHEN it is drawn at 1440 by 1280
- THEN the KVK wordmark shows at 6% bottom right over the grey ground, cropped by the window's edge, and the cards keep
  their white background over it

#### Scenario: page watermark off
@e2e exclude covered by tests/Unit/Service/LayoutOptionsServiceTest.php::testAnAdministratorSwitchesTheKvkPageWatermarkOff (phpunit) and tests/vitest/kvkWatermarkOverLookGround.spec.js::'is switched on by the page watermark sheet only' (vitest)
- GIVEN the kvk set with page_watermark switched off by an administrator
- WHEN the KCC dashboard is drawn
- THEN no watermark is drawn

#### Scenario: another set (page watermark is not hidden by a ground inside)
@e2e exclude covered by tests/vitest/kvkWatermarkOverLookGround.spec.js::'is read by the kvk sheet only, so another set such as zuiddrecht draws nothing new' (vitest)
- GIVEN the zuiddrecht set
- WHEN any page is drawn
- THEN nothing changes: the variable is not read by its sheets

### Requirement: A Set May Draw A Watermark Behind The Content Of Every Page
The layout option `page_watermark` (`1` or `0`) MUST default to `0`. A token set MAY declare it in
its `layout` block; a stored administrator value MUST win over the set's. While it resolves to `1`,
every page MUST load `css/page-watermark.css`; while it resolves to `0`, no page MUST load it.

#### Scenario: A set that says nothing loads nothing
@e2e tests/e2e/spec-coverage/workplace-login-brand.spec.ts
- GIVEN a token set whose `layout` block has no `page_watermark`
- WHEN the page's stylesheets are resolved
- THEN `pageWatermark` MUST be false
- AND the stylesheets MUST NOT contain `page-watermark`

#### Scenario: A set switches it on
@e2e tests/e2e/spec-coverage/workplace-login-brand.spec.ts
- GIVEN a token set with `layout.page_watermark` `"1"`
- WHEN the page's stylesheets are resolved
- THEN `pageWatermark` MUST be true
- AND the stylesheets MUST end with `page-watermark`

### Requirement: The Page Watermark Sits Behind The Content
The sheet MUST draw at most one decorative mark per signed-in page, fixed to the window, inside the
content panel: over the panel's ground and under every element in it. It MUST read its image or
text, size, insets, opacity and colour from `--thematiq-page-watermark-*` tokens, draw nothing when
neither an image nor a text is named, expose no text to assistive technology, be hidden on paper,
and be hidden in a dark theme unless `--thematiq-page-watermark-opacity-dark` is named. The login
page MUST NOT draw it.

#### Scenario: Cards keep their own background
@e2e exclude covered by tests/vitest/pageWatermarkUnderCards.spec.js (vitest on css/page-watermark.css: the content panel is its own stacking context and the mark is a fixed, pointer-transparent child at z-index -1 with no background of its own, so a card with a background paints over it and the mark shows only on the panel's ground)
- GIVEN the option is on and a page shows a white card over the mark's area
- WHEN the page is drawn
- THEN the card MUST paint over the mark
- AND the mark MUST show only on the panel's ground

### Requirement: The pin fold follows the size of every pin
The fold of the pinned apps in the workplace header MUST run again whenever the pin row or any pin
changes size, so a pin that fits after a late change (a web font, a title) MUST NOT stay folded.

#### Scenario: The web font loads after the first fold
@e2e exclude covered by tests/vitest/appMenuPins.spec.js::'re-folds after a web font narrows the pins: the row asks for less and the last pin unfolds; a settled bar changes nothing' and 're-folds when a pin changes size, not only when the row does' (vitest); the field takes the room through the smaller row width the fold writes
- GIVEN five pinned apps drawn in the fallback font, the last one folded because the row was too narrow
- WHEN the web font loads and every pin narrows so all five fit
- THEN the fold MUST run again, write the row's new width and unfold the last pin
- AND the search field MUST take the room the row gave back

#### Scenario: A settled bar
@e2e exclude covered by tests/vitest/appMenuPins.spec.js::'re-folds after a web font narrows the pins: the row asks for less and the last pin unfolds; a settled bar changes nothing' (vitest)
- GIVEN a bar whose pins do not change size
- WHEN nothing changes
- THEN the fold MUST NOT change the row's width or any pin's folded state

### Requirement: The Hairline Bar Lays Its Start And Search Out As Board Header
With the header style `hairline`, the bar MUST draw the logo with its wordmark, the organisation over
the app's name, then one divider, the apps button and the pinned apps by name; the search MUST be a
field after the pins, 16px on and at most 420px wide, followed by the bell and the person.

#### Scenario: La Frankendesk on Dossiq at 1440px
@e2e exclude covered in part by tests/e2e/spec-coverage/frankendesk-top-bar.spec.ts (Playwright: the 40px field at most 420px wide after the pins, the 40px square pins, the user chip's end) and tests/vitest/frankendeskWorkplaceBar.spec.js (vitest: the logo, the band and the bar's height); the two-notification badge needs a seeded user and a browser
- GIVEN the frankendesk set and Inês with five pinned apps, two unread notifications
- WHEN the cases list is drawn
- THEN no line MUST stand between the logo and the label, and one MUST stand right of the label
- AND the apps button MUST be a 40px square before the first pin
- AND the pins MUST show their names, 36px high, the open one on the light violet
- AND the search MUST be a 40px field after the pins, at most 420px wide
- AND the bell MUST show "2" in an 18px violet badge

#### Scenario: Another set (hairline Bar Lays Its Start And Search Out As)
@e2e exclude covered by tests/Unit/Service/LayoutOptionsServiceTest.php::testZuiddrechtWearsTheNewerDefaults and tests/Unit/Service/LayoutOptionsServiceTest.php::testKvkWearsTheTopBand (phpunit): the exact sheet lists hold no header-hairline
- GIVEN the zuiddrecht or kvk set
- WHEN any page is drawn
- THEN css/header-hairline.css MUST NOT be loaded and their bar MUST be unchanged

### Requirement: A pinned app that fits stays in the bar

The pin row MUST be at least as wide as the drawn widths of its pins and the gaps between them, fractions of a pixel
included, so that a pin is folded only when the bar has no room for it.

#### Scenario: Pins with fractional widths
@e2e exclude covered by tests/vitest/appMenuPins.spec.js::gives the row its pins' drawn widths, fractions included, so the last pin does not fold (vitest)
- GIVEN the workplace header style, a 1440px window and four pinned apps whose names draw fractional widths, the current one bold
- WHEN the bar renders and has room for all four
- THEN every pin MUST be shown, none MUST be hidden or inert

### Requirement: The login copy may name the organisation beside the logo
A token set's `login` block and the administrator's `login_copy` override MAY carry `brand_name` and
`brand_tagline`, each one string or a map from a language code to a string. On a login page drawn by
the light workplace, `js/login-copy.js` MUST draw them as text, once, in a caption
(`.thematiq-login-brand`, the name in `__name`, the tagline in `__tagline`) appended to the guest
header after its logo, and MUST mark the header `data-thematiq-login-brand`. Without either key it
MUST draw nothing and set no attribute. The caption's colour MUST come from
`--thematiq-login-brand-color`, the main text colour when unset.

#### Scenario: A ministry names itself beside the lint
@e2e tests/e2e/spec-coverage/workplace-login-brand.spec.ts
- GIVEN the copy `{brandName: "Ministerie van Voorbeeldzaken", brandTagline: "werkplek voor beleid en wetgeving"}`
- WHEN the login page renders
- THEN the guest header MUST hold the logo and one caption with the two lines as text
- AND the header MUST carry `data-thematiq-login-brand`

#### Scenario: No brand keys, no change
@e2e tests/e2e/spec-coverage/workplace-login-brand.spec.ts
- GIVEN copy without `brandName` and `brandTagline`
- WHEN the login page renders
- THEN no caption MUST be drawn and the header MUST NOT carry `data-thematiq-login-brand`

#### Scenario: The Rijkshuisstijl set carries the Rijk's words only
@e2e exclude covered by tests/Unit/Service/LoginCopyServiceTest.php::testRijkshuisstijlShipsTheRijksWordsAndAnOverrideAddsTheBrand (phpunit: the shipped entry has the light workplace layout and no brand_name or aside, and an override's brand_name resolves as brandName beside the set's words)
- GIVEN the `rijkshuisstijl` entry of token-sets.json
- THEN its layout MUST be the light workplace and its `login` block MUST carry no `brand_name` and no `aside`
- AND an override with `brand_name` MUST resolve as `brandName` beside the set's words

#### Scenario: The SignIn board
@e2e exclude covered by tests/vitest/rijkshuisstijlTokenSet.spec.js::draws the SignIn board on the light workplace: lint and caption in one grid, a flat square panel, no colour of its own and tests/e2e/spec-coverage/workplace-login-brand.spec.ts (vitest on the login sheets and the set; Playwright on the caption beside the logo); the full 1440 px board with the ministry demo's copy needs the demo data in a browser
- GIVEN the ministry demo with the rijkshuisstijl set and its `login_copy` override
- WHEN `/login` renders at 1440 wide
- THEN the lint MUST hang from the top of the form column with the name and tagline beside it in lintblauw, the Dutch heading, the SSO button with its note, "of", the form, and the panel with two square figure cards and the blue Werkplek block on cool-grey 100

### Requirement: The apps menu may carry its own title
The `app_menu` block of a token set and the `app_menu_config` override MAY carry a text `title`
(a string or a per-language map). When it is set, the apps menu panel MUST show it as its heading
instead of "Apps"; when it is not set, the heading MUST stay "Apps". The override MUST win over
the set's value.

#### Scenario: A configured title names the panel
@e2e exclude covered by tests/vitest/appMenuBoardOptions.spec.js::names the panel with the menu title and keeps the hint beside it (vitest)
- GIVEN `app_menu_config` with `title` `{"nl": "Apps van de werkplek"}` and `hint_place` "title"
- WHEN a Dutch reader opens the apps menu
- THEN the panel's heading MUST read "Apps van de werkplek"
- AND the hint MUST sit beside it

#### Scenario: Without a title the panel keeps "Apps"
@e2e exclude covered by tests/vitest/appMenuBoardOptions.spec.js::keeps "Apps" as the title without a menu title (vitest)
- GIVEN no `title` in the set or the override
- THEN the panel's heading MUST read "Apps"

### Requirement: The light workplace joins the guest footer with a middle dot
In the light workplace, the footer line of the login page and of every guest page (403, 404, 500, maintenance, the password reset, a missing public share) MUST join the organisation's name and the slogan with " · " where Nextcloud writes a dash. The slogan, the name's link and Nextcloud's legal links MUST stay as they are, and a dash inside the slogan MUST stay.

#### Scenario: The 403 page in conduction-new
@e2e exclude covered by tests/vitest/guestFooter.spec.js::'swaps the dash between the name and the slogan for a middle dot' (vitest); conduction-new wears the light workplace (token-sets.json layout.workplace_layout light)
- GIVEN the conduction-new set, the name "Conduction" and the slogan "Demo-omgeving, alle gegevens zijn verzonnen"
- WHEN a user opens a page they may not see
- THEN the footer MUST read "Conduction · Demo-omgeving, alle gegevens zijn verzonnen"

### Requirement: A guest page shows no empty icon box
In the light workplace a guest page's big icon (`.icon-big`) MUST NOT show, so no empty box sits above the title. Outside the light workplace the NL Design sheet MUST NOT paint that icon as a card, so it shows Nextcloud's icon or nothing, never a white block.

#### Scenario: The 403 page
@e2e exclude covered by tests/vitest/workplaceLayout.spec.js::"hides every guest page's big icon, so no empty white box sits above the title" (vitest)
- GIVEN the conduction-new set
- WHEN the 403 page is open
- THEN the card MUST start with its title "Toegang verboden", with no box above it

### Requirement: A token set may rename an app without grouping the menu

An `app_menu` block SHALL accept `app_titles`, a map of app id to a name (text, or a map of language code to text).
thematiq SHALL hand the names in the request's language to the apps menu as `appTitles`, the administrator's entry
winning over the set's for the same app, and SHALL leave out an entry with an invalid id or no text. The apps menu SHALL
show that name on the app's pin in the top bar and on its tile, unless a section app's `title` names the app, and SHALL
keep the grid's list of apps.

#### Scenario: Pin title per set
@e2e exclude covered by tests/vitest/appMenuAppTitles.spec.js::names the launchpad pin and tile Vandaag and keeps every app in the grid (vitest, seen failing with app_titles ignored)

- GIVEN the conduction token set pins launchpad in the header and names it "Vandaag" in `app_titles`
- WHEN the header renders
- THEN the pin reads "Vandaag" instead of "Launchpad"
- AND the apps menu still lists every app

#### Scenario: A section title wins
@e2e exclude covered by tests/vitest/appMenuAppTitles.spec.js::lets a section app’s title win over app_titles (vitest)

- GIVEN an `app_menu` whose groups title launchpad "Intranet" and whose `app_titles` name it "Vandaag"
- WHEN the header renders
- THEN the pin and the tile read "Intranet"

### Requirement: The workplace header styles load the workplace bar
`css/header-workplace.css` MUST be emitted only while the workplace layout resolves to `light` and
the header style to `workplace`, `hairline` or `dark`. The style `hairline` MUST emit
`css/header-hairline.css` right after it, and the style `dark` MUST emit `css/header-dark.css`
right after it. `css/header-dark.css` MUST draw the bar on the set's header colour and MUST keep the
page's own colours in the search field and in every menu that opens from the bar.

#### Scenario: The dark bar loads its differences after the workplace bar
@e2e exclude Stylesheet resolution only: tests/Unit/Service/LayoutOptionsServiceTest testTheDarkBarNeedsTheLightLayout
- GIVEN the stored header style `dark`
- WHEN the stylesheets are resolved for a set with the light workplace layout
- THEN `header-workplace` MUST be among them with `header-dark` right after it
- AND for a set with the default workplace layout neither MUST be emitted
