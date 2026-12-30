## ADDED Requirements

### Requirement: A person collapses the app navigation to icons
With a workplace header style (`workplace`, `hairline` or `dark`), `js/navigation-collapse.js` and
`css/navigation-collapse.css` MUST load, and the script MUST put one button on the edge of every app navigation drawn
by NcAppNavigation (`.app-navigation` with a child `#app-navigation-vue`), from 1024 px wide, also when the app draws
its navigation later or again. The button MUST collapse the navigation to a 68 px column of icons and open it again,
and MUST carry `aria-controls="app-navigation-vue"`, `aria-expanded`, and the name "Collapse menu" ("Menu inklappen")
or "Expand menu" ("Menu uitklappen") as its label and title. The choice MUST hold for every app and be kept per browser
(`localStorage` key `thematiq-navigation`), MUST be on the root as `data-thematiq-navigation="collapsed"` before the app
draws, and other tabs of the browser MUST follow it. Without storage the choice MUST hold for the page. The collapsed
navigation MUST stay collapsed under the pointer and with keyboard focus: it is the person's choice and wins over the
rail an app folds itself (REQ-TQSS-004). Names MUST be hidden from view only, so a screen reader reads them, and MUST
show as a tooltip. Counters MUST stay visible at the corner of their icon. An entry without a page of its own that
unfolds others, and the settings at the bottom of the navigation, MUST open the navigation first. The shared sheet MUST
name no app and no set; what one app needs MUST be in that app's sheet under `css/workplace-apps/`. Below 1024 px
Nextcloud's own button and panel MUST stay as they are. With Nextcloud's own header neither file MUST load.

#### Scenario: Collapsed in one app, collapsed in the next
@e2e exclude covered by tests/vitest/navigationCollapse.spec.js::collapses, says so on the button and remembers it (vitest) and tests/vitest/navigationCollapse.spec.js::is collapsed before the app draws its navigation (vitest)
- GIVEN Files in a 1440 px window
- WHEN the person collapses the navigation and opens Calendar
- THEN Calendar's navigation MUST be the column of icons from its first draw
- AND the button MUST say "Expand menu" with `aria-expanded="false"`

#### Scenario: Settings open the navigation
@e2e exclude covered by tests/vitest/navigationCollapse.spec.js::opens first for an entry that only unfolds others and for the settings (vitest)
- GIVEN a collapsed navigation with settings at the bottom
- WHEN the person clicks the settings icon
- THEN the navigation MUST open and show the settings

#### Scenario: The pointer does not unfold it
@e2e exclude covered by tests/vitest/navigationCollapse.spec.js::stays collapsed under the pointer while Mail folds its own rail (vitest)
- GIVEN Mail with a conversation open, whose navigation folds to the shared rail, and the person collapsed the navigation
- WHEN the pointer rests on the column
- THEN the column MUST stay 68 px wide

#### Scenario: A screen reader still reads the names
@e2e exclude covered by tests/vitest/navigationCollapse.spec.js::keeps the names for assistive technology and gives a tooltip (vitest)
- GIVEN a collapsed navigation in Files
- WHEN the accessibility tree is read
- THEN every entry MUST keep its name
- AND pointing at an entry without a title MUST show its name as a tooltip

#### Scenario: Other tabs follow
@e2e exclude covered by tests/vitest/navigationCollapse.spec.js::follows a change made in another tab (vitest)
- GIVEN two tabs of the same browser
- WHEN the person collapses the navigation in one
- THEN the other MUST collapse too

#### Scenario: A narrow window keeps Nextcloud's panel
@e2e exclude covered by tests/vitest/navigationCollapse.spec.js::draws no button below 1024 px (vitest)
- GIVEN a collapsed choice and an 800 px window
- WHEN Files renders
- THEN no collapse button MUST show and Nextcloud's own navigation toggle MUST work as before

#### Scenario: Nextcloud's own header
@e2e exclude covered by tests/Unit/Service/LayoutStylesheetsTest.php and tests/Unit/Service/HeaderUserServiceTest.php (phpunit)
- GIVEN a set under Nextcloud's own header
- WHEN a page renders
- THEN neither `navigation-collapse` file MUST load
