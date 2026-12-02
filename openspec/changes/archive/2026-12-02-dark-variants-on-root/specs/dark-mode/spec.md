## MODIFIED Requirements

### Requirement: Dark Scope Selectors

Generated dark variant files MUST scope all declarations under BOTH activation paths verified in
the NC 34 theming contract: (1) a `@media (prefers-color-scheme: dark)` block whose inner
selector is `body` excluding any explicit theme choice
(`body:not([data-theme-light]):not([data-theme-dark]):not([data-theme-light-highcontrast]):not([data-theme-dark-highcontrast])`),
covering the auto ("System default") theme and anonymous pages; and (2) an unconditional
`body[data-theme-dark], body[data-themes*=dark]` block covering an explicit dark choice.
Each block MUST also apply on `:root` under the same condition, read from `body` through
`:has()` and wrapped in `:is()` so a browser without `:has()` keeps the `body` scope:
`:root:is(:not(:has(> body:is([data-theme-light], [data-theme-dark], [data-theme-light-highcontrast], [data-theme-dark-highcontrast]))))`
inside the media block and `:root:is(:has(> body[data-theme-dark]), :has(> body[data-themes*=dark]))`
beside the explicit one. An alias declared on `:root` (the public bridge's component roles)
resolves there, so a value declared on `body` alone never reaches it.
Declarations MUST NOT use `!important` and MUST NOT restyle a page whose body carries
`data-theme-light`.

#### Scenario: Auto theme follows a dark OS

- GIVEN a user on the "System default" theme (body has `data-theme-default`, no explicit choice)
- AND the OS reports `prefers-color-scheme: dark`
- WHEN the page renders with a generated dark variant loaded
- THEN the media-scoped block MUST apply and nldesign surfaces MUST render dark

#### Scenario: Explicit light choice on a dark OS stays light

- GIVEN a user who explicitly enabled the Light theme (body carries `data-theme-light`)
- AND the OS reports `prefers-color-scheme: dark`
- WHEN the page renders
- THEN neither dark block MUST apply, on `body` or on `:root`
- AND all nldesign surfaces MUST render with the light palette

#### Scenario: Explicit dark choice on a light OS renders dark

- GIVEN a user who explicitly enabled the Dark theme (body carries `data-theme-dark` and
  `data-themes` containing `dark`)
- AND the OS reports `prefers-color-scheme: light`
- WHEN the page renders
- THEN the `body[data-theme-dark]` block MUST apply and nldesign surfaces MUST render dark

#### Scenario: Anonymous login page follows the OS

- GIVEN an anonymous user on the login page (body has no `data-theme-*` attributes and an empty
  `data-themes`)
- AND the OS reports dark
- WHEN the page renders
- THEN the media-scoped block MUST apply (the `:not()` exclusions all match)

#### Scenario: A public portal's roles follow the dark set
@e2e exclude The page belongs to portaliq: its `tests/site-dark-surfaces.spec.mjs` renders it dark; the selector shape is pinned by tests/Unit/Service/DarkPaletteServiceTest.php (testRenderDarkCssSelectorShape)
- GIVEN a page that links `public-bridge.css`, a set and its dark variant, with no `data-theme-*` on its body
- AND the visitor prefers dark
- WHEN the page renders
- THEN `--utrecht-document-background-color` on `:root` MUST resolve to the set's dark background

## ADDED Requirements

### Requirement: The Bands a Portal Paints Pass in the Dark Variant

The repair loop MUST also check, at AA 4.5:1: the hero title and body colours against
`--nldesign-hero-background-color` when the set names it, else against `--nldesign-color-primary`;
`--nldesign-color-footer-text` against the footer's bottom band (`--nldesign-color-footer-background`
mixed 80% with black, as `public-bridge.css` paints it); and `--nldesign-color-primary-hover`
under `--nldesign-color-primary-text`, repairing the hover fill.

#### Scenario: Zuiddrecht's hero, legal band and hover read
@e2e exclude Pure generator logic: tests/Unit/Service/DarkPaletteServiceTest.php (testTheRepairLoopFixesTheHeroGroundTheLegalBandAndThePrimaryHover, testEveryShippedDarkVariantPassesThePortalPairs)
- GIVEN the dark palette v9 wrote for zuiddrecht: hero type #111111 on #13202e, primary text #111111 on hover #234a78, footer text #2e2e2e on a #7fa6d4 footer
- WHEN the repair loop runs
- THEN each of those pairs MUST reach 4.5:1
