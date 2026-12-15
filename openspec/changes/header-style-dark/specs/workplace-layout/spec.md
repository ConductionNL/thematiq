## MODIFIED Requirements

### Requirement: The header style is a layout option
The app MUST store a header style in the app config under `header_style`: `default`, `workplace`,
`hairline`, `dark` or the empty value for "follow the theme". `POST /settings/layout` MUST store it with the other
layout options, MUST refuse an unknown value with HTTP 400 and store nothing, and MUST audit a
change. A token set's `layout` block MAY name it; with nothing stored the set's value applies, and
a set that names none resolves to `default`. `css/header-workplace.css` MUST be emitted only while
the workplace layout resolves to `light` and the header style to `workplace`. The configuration
bundle MUST carry it as `config.layoutOptions.headerStyle`. The style `hairline` MUST also emit
`css/header-workplace.css`, with `css/header-hairline.css` right after it, under the same condition.
The style `dark` MUST also emit `css/header-workplace.css`, with `css/header-dark.css` right after it,
under the same condition. `css/header-dark.css` MUST draw the bar on the set's header colour and MUST
keep the page's own colours in the search field and in every menu that opens from the bar.

#### Scenario: Zuiddrecht wears the workplace bar
- GIVEN no stored choice and the active set `zuiddrecht`
- WHEN the stylesheets are resolved
- THEN `header-workplace` MUST be among them, after `workplace-layout`

#### Scenario: The workplace bar needs the light layout
- GIVEN the header style `workplace`
- WHEN the workplace layout resolves to `default`
- THEN `header-workplace` MUST NOT be emitted

#### Scenario: La Frankendesk wears the hairline bar
- GIVEN no stored choice and the active set `frankendesk`
- WHEN the stylesheets are resolved
- THEN they MUST be `workplace-layout`, `header-workplace`, `header-hairline`, `navigation-width` and `navigation-active-soft`, in that order

#### Scenario: The dark bar loads its differences after the workplace bar
@e2e exclude Stylesheet resolution only: tests/Unit/Service/LayoutOptionsServiceTest testTheDarkBarNeedsTheLightLayout
- GIVEN the stored header style `dark`
- WHEN the stylesheets are resolved for a set with the light workplace layout
- THEN `header-workplace` MUST be among them with `header-dark` right after it
- AND for a set with the default workplace layout neither MUST be emitted

#### Scenario: Every other shipped set keeps Nextcloud's bar
- GIVEN no stored choice
- WHEN the header style is resolved for every shipped set except `zuiddrecht` and `frankendesk`
- THEN it MUST be `default`
