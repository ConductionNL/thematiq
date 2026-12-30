# workplace-header-brand Specification

## Purpose
The brand block at the start of the workplace top bar for apps that draw none of their own, as the DqHeader board draws it, and the fallback Mail, Calendar and Deck show before it is drawn.

## Requirements

### Requirement: Every app gets the brand block in the workplace bar (REQ-TQWH-001)
While the header style resolves to `workplace`, every page that draws no brand of its own MUST show the
brand block at the start of the top bar, as the DqHeader board draws it: a 237 px link (or the set's
`--thematiq-brand-width`, such as `auto` to end at the page's name) with the set's
emblem (the capability `nldesign.logos.emblem`), the organisation (Nextcloud's theming name) over the
page's name, then a thin divider in the border colour. The page's name MUST be the open app's
(Nextcloud's own navigation entry), else the active settings section's (Nextcloud's settings navigation
entry, such as "Personal settings"), as Nextcloud translates it. Without either, the block MUST show
the emblem and the organisation alone and MUST NOT draw an empty name. The page MUST load
`js/header-brand.js` only with the workplace header. The script MUST write text only and MUST mark the
bar `data-thematiq-brand` while the block is in it.

#### Scenario: Files gets the brand block
@e2e exclude covered by tests/vitest/headerBrand.spec.js::draws the block first in the bar and marks the bar and tests/vitest/headerBrand.spec.js::links to the open app and shows the emblem, the organisation and the divider (vitest)
- GIVEN the Zuiddrecht set with the workplace header
- WHEN a Files page renders
- THEN the bar MUST start with the Zuiddrecht emblem, "Gemeente Zuiddrecht" over "Files" and a divider
- AND the bar MUST carry `data-thematiq-brand`

#### Scenario: Settings names its section
@e2e exclude covered by tests/vitest/headerBrand.spec.js::names the active settings section on a page without an open app and tests/vitest/headerBrand.spec.js::draws the block first in the bar and marks the bar (vitest)
- GIVEN the Zuiddrecht set with the workplace header
- WHEN the personal settings page renders
- THEN the bar MUST start with "Gemeente Zuiddrecht" over the name of the personal settings
- AND the bar MUST carry `data-thematiq-brand`

#### Scenario: No name to show
@e2e exclude covered by tests/vitest/headerBrand.spec.js::shows the emblem and the organisation alone, no name element, with %s (vitest, the 'no open app' case)
- GIVEN a page with neither an open app nor an active settings section
- WHEN the script runs
- THEN the block MUST show the emblem and the organisation and no name element

#### Scenario: Another header style loads nothing
@e2e exclude covered by tests/Unit/Service/HeaderUserServiceTest.php::testWithoutTheWorkplaceBarNothingLoads (phpunit)
- GIVEN the default header style
- WHEN a page renders
- THEN `js/header-brand.js` MUST NOT be loaded

### Requirement: One top bar brand on every page (REQ-TQWH-002)
The brand block MUST be the one top bar brand on every page (decision 28 Nov same-shell). A brand in the
app's navigation (`.cn-app-nav__brand`, brand placement 'nav') MUST NOT keep the block out of the bar.
Only while the bar holds an older nextcloud-vue's own brand (`#header > .cn-brand-bar-host`, which
nextcloud-vue no longer mounts under thematiq's light layout) the block MUST NOT be drawn, and a block
already drawn MUST be taken out when that host appears later, so the bar never shows two brands. The
script MUST sync the block again only when a change touches the bar or an app's brand, not on every
change to the page.

#### Scenario: An app with its brand in the navigation keeps the top bar brand
@e2e exclude covered by tests/vitest/headerBrand.spec.js::draws the block when the app navigation carries its own brand (vitest)
- GIVEN a page whose navigation carries `.cn-app-nav__brand`
- WHEN the script runs
- THEN the `thematiq-brand-host` MUST be first in the bar

#### Scenario: An older nextcloud-vue draws its own
@e2e exclude covered by tests/vitest/headerBrand.spec.js::does not draw the block when an older nextcloud-vue mounts its brand in the bar (vitest)
- GIVEN a page whose bar holds `.cn-brand-bar-host`
- WHEN the script runs
- THEN no `thematiq-brand-host` MUST be in the bar

#### Scenario: Unrelated changes do not resync
@e2e exclude covered by tests/vitest/headerBrand.spec.js::does not re-check the style or rewrite the bar when the page changes elsewhere (vitest)
- GIVEN a page with the brand block drawn
- WHEN the app adds rows to its own content
- THEN the block MUST NOT be built again

### Requirement: The block waits for its stylesheet (REQ-TQWH-003)
The script MUST draw the block only while `css/header-workplace.css` styles it (the sheet sets
`--thematiq-brand-block: 1` on the bar), so a browser that holds an older cached sheet keeps the bar it
had instead of an unstyled emblem.

#### Scenario: An old sheet in the cache
@e2e exclude covered by tests/vitest/headerBrand.spec.js::takes the block out again when the sheet does not style it (vitest)
- GIVEN the bar without `--thematiq-brand-block: 1`
- WHEN the script runs
- THEN no block MUST be drawn

### Requirement: Every page falls back to Nextcloud's logo and name (REQ-TQWH-005)
With the workplace header, `css/header-workplace.css` MUST show Nextcloud's logo and the current app's
name in bold, a hairline, then the apps grid, as MlHeader, ClWeek, TbBoard and DqHeader draw the bar's
start, on every page until the brand block is drawn. The rules MUST step back while the bar carries
`data-thematiq-brand` and while it holds an older nextcloud-vue's own brand
(`#header > .cn-brand-bar-host`); a brand in the page's navigation MUST NOT make them step back; a browser without `:has()` MUST keep the bar's
start hidden, as before this change, and MUST NOT show two brands. The rules MUST write no colour
literal.

#### Scenario: Files before the script runs
@e2e exclude covered by tests/vitest/headerWorkplace.spec.js::draws the logo and the bold app name before the apps grid until the brand script ran (vitest)
- GIVEN a Files page with the workplace header before `js/header-brand.js` ran
- WHEN the bar renders
- THEN it MUST show the logo and "Files" in bold before the apps grid

#### Scenario: dossiq keeps one brand
@e2e exclude covered by tests/vitest/headerWorkplace.spec.js::keeps Nextcloud's logo and app name hidden when the bar holds nextcloud-vue's brand (vitest)
- GIVEN a dossiq page whose bar holds `.cn-brand-bar-host`
- WHEN the bar renders
- THEN Nextcloud's logo and current-app name MUST stay hidden

### Requirement: Which Logo The Brand Block Draws Is A Layout Option
The app MUST store the choice in the app config key `workplace_bar_logo`: `emblem`, `wordmark`,
`none`, or empty for "follow the theme". A token set MAY name it in its `layout` block. `emblem`
MUST be what a set that names nothing gets, and MUST load no extra stylesheet. While the light
layout and a workplace header style are on, `wordmark` MUST load `css/header-bar-logo-wordmark.css`
and `none` MUST load `css/header-bar-logo-none.css`, after the workplace header's own sheet. The
wordmark sheet MUST hide the emblem of both brand blocks and draw `--image-logoheader` (falling
back to `--image-logo`) at the start of the block, scaled to fit 88 by 24 pixels without cropping,
followed by a divider in the border colour; it MUST use theme variables only, no colour literals.
The option MUST travel in the configuration bundle as `config.layoutOptions.workplaceBarLogo`.

#### Scenario: A set names the wordmark
@e2e exclude covered by tests/Unit/Service/LayoutOptionsServiceTest.php::testKvkWearsTheTopBand (phpunit)
- GIVEN a set whose layout block names `workplace_layout: "light"`, `header_style: "workplace"` and `workplace_bar_logo: "wordmark"`
- AND no stored choice
- WHEN the stylesheets are resolved
- THEN they MUST include `header-workplace` followed by `header-bar-logo-wordmark`

#### Scenario: A set that names nothing keeps the emblem
@e2e exclude covered by tests/Unit/Service/LayoutOptionsServiceTest.php::testZuiddrechtWearsTheNewerDefaults (phpunit)
- GIVEN a set without `workplace_bar_logo`
- WHEN the options are resolved
- THEN `workplaceBarLogo` MUST be `emblem` and no `header-bar-logo-*` sheet MUST load

#### Scenario: Without the workplace header the option loads nothing
@e2e exclude covered by tests/Unit/Service/LayoutOptionsServiceTest.php::testTheBarLogoNeedsTheWorkplaceHeader (phpunit)
- GIVEN `workplace_bar_logo: "wordmark"` and the default header style
- WHEN the stylesheets are resolved
- THEN no `header-bar-logo-*` sheet MUST load

#### Scenario: The wordmark sheet draws the theming header logo
@e2e exclude covered by tests/vitest/layoutOptions.spec.js::the wordmark: hides both emblems and draws the theming header logo, never cropped (vitest)
- GIVEN `css/header-bar-logo-wordmark.css`
- WHEN it is read
- THEN it MUST hide `.thematiq-brand__emblem` and `.cn-brand-bar__emblem`
- AND it MUST draw `var(--image-logoheader` with `contain` sizing
- AND it MUST hold no hex or rgb colour literal

#### Scenario: An unknown logo choice is refused
@e2e exclude an API refusal: the settings form offers only the known logo choices, so no browser path sends an unknown one; tests/Unit/Controller/LayoutControllerTest.php
- GIVEN a save request with `workplaceBarLogo: "banner"`
- WHEN it is handled
- THEN the answer MUST be HTTP 400 and nothing MUST be stored

### Requirement: The brand caption can name the organisation from theming's slogan
The brand block's caption MUST show Nextcloud theming's name, unless the active sheets set
`--thematiq-brand-caption: slogan` on the brand host and theming has a non-empty slogan: then it MUST show the
slogan. The `frankendesk` set MUST set the property.

#### Scenario: A set asks for the slogan
@e2e exclude covered by tests/vitest/headerBrand.spec.js::shows the slogan when the sheets ask for it (vitest)
- GIVEN theming name "La Frankendesk" and slogan "Joint Office for Shared Workplaces"
- AND the host carries `--thematiq-brand-caption: slogan`
- WHEN the block is drawn
- THEN the caption MUST read "Joint Office for Shared Workplaces"

#### Scenario: Without the property the caption is the theming name
@e2e exclude covered by tests/vitest/headerBrand.spec.js::keeps the theming name without the property (vitest)
- GIVEN theming name "Zuiddrecht" and any slogan
- AND no `--thematiq-brand-caption` on the host
- WHEN the block is drawn
- THEN the caption MUST read "Zuiddrecht"

#### Scenario: Without a slogan the caption is the theming name
@e2e exclude covered by tests/vitest/headerBrand.spec.js::keeps the theming name when theming has no slogan (vitest)
- GIVEN the property set to `slogan` and an empty slogan
- WHEN the block is drawn
- THEN the caption MUST read the theming name

### Requirement: The Brand Block May Take Its Name From The Page Or The Apps Menu
For a set that sets `--thematiq-brand-name: menu`, the workplace brand block MUST show, in this order: the
name the page gives itself in `data-page-name` on the root element; the title the apps menu gives the open
app; Nextcloud's navigation name for the open app. Every other set MUST show Nextcloud's navigation name.
A name the set gives the open app in `app_titles` MUST come before Nextcloud's navigation name, with and
without the property, so the block says what the app's pin and tile say.

#### Scenario: KVK start page
@e2e exclude covered by tests/vitest/headerBrand.spec.js::shows the apps menu title when the sheets ask for it (vitest)
- GIVEN the kvk set and an apps menu that titles launchpad "Intranet"
- WHEN /apps/launchpad/start is drawn
- THEN the brand block MUST read "Intranet"

#### Scenario: A page that names itself
@e2e exclude covered by tests/vitest/headerBrand.spec.js::prefers the name the page gives itself and tests/vitest/headerBrand.spec.js::follows the page name when the app moves between its pages (vitest)
- GIVEN the kvk set and an app that sets `data-page-name="Dashboard"` on the root element
- WHEN the page is drawn or the app moves to that page without a reload
- THEN the brand block MUST read "Dashboard"
- AND when the app removes the attribute the block MUST read the name it had before

#### Scenario: A set that names an app
@e2e exclude covered by tests/vitest/headerBrand.spec.js::shows the name the set gives the app (vitest)
- GIVEN a set whose `app_titles` name dossiq "Cases"
- WHEN a page of Dossiq is drawn
- THEN the brand block MUST read "Cases"

#### Scenario: Another set
@e2e exclude covered by tests/vitest/headerBrand.spec.js::keeps the navigation name without the property, even when the menu renames the app and tests/vitest/headerBrand.spec.js::ignores the page name without the property (vitest)
- GIVEN the zuiddrecht set and an apps menu that renames an app
- WHEN that app's page is drawn, with or without a page name
- THEN the brand block MUST keep Nextcloud's navigation name
