## ADDED Requirements

### Requirement: The role layer's logo slots read the set's own logo
The shared role layer (`css/tokens/vng.css`) MUST declare the three public-site logo slots
`--conduction-logo-header-background-image`, `--conduction-logo-navbar-background-image` and
`--conduction-logo-footer-background-image` as references to the set's own logo:
`var(--nldesign-logo-url, none)` for the header and the navbar, and
`var(--nldesign-logo-inverse-url, var(--nldesign-logo-url, none))` for the footer, which stands on
a dark band and takes the light mark when the page names one (`css/public-bridge.css` reads the
same name), else the set's logo. The role layer itself MUST NOT declare `--nldesign-logo-inverse-url`:
the fill never copies an `--nldesign-*` name, so a value there would reach only the VNG set while
every filled set kept a reference to a name it does not declare. The role layer MUST NOT carry an organisation's mark as an inline `data:` image in
those slots: the partial fill (`scripts/lib/partial-role-fill.mjs`) copies them into every converted
set that does not declare them, and a converted set MUST NOT show another organisation's logo. A
shipped set MAY name its own mark in those slots, as a file or inline, so an inline payload in a
logo slot MUST be unique to the set that carries it. A set without `--nldesign-logo-url` resolves
the slots to `none`.

#### Scenario: A converted set's public site shows its own logo
@e2e exclude Static file check: tests/vitest/roleLayerLogoSlots.spec.js resolves the slots the way a page does
- GIVEN `amsterdam`, a converted set that names `--nldesign-logo-url: url('../../img/logos/amsterdam.svg')`
- WHEN its header logo slot is resolved
- THEN it MUST be the set's own logo file
- AND no logo slot of any shipped set MUST carry an inline image another set also carries

#### Scenario: A converted set without a logo shows none
@e2e exclude Static file check: tests/vitest/roleLayerLogoSlots.spec.js
- GIVEN `kvk`, a converted set that declares no `--nldesign-logo-url`
- WHEN its header, navbar and footer slots are resolved
- THEN each MUST be `none`

#### Scenario: The VNG set keeps its own mark
@e2e exclude Static file check: tests/vitest/roleLayerLogoSlots.spec.js
- GIVEN the `vng` set
- WHEN its slots are resolved
- THEN the header, the navbar and the footer MUST be `img/logos/vng.svg`
- AND a page that names `--nldesign-logo-inverse-url` MUST get that light mark on the footer instead

#### Scenario: The partial fill carries references, not images
@e2e exclude Regeneration logic: tests/vitest/roleLayerLogoSlots.spec.js over partialRoleFill()
- GIVEN a converted set that declares none of the three slots
- WHEN the partial role-layer fill is computed
- THEN the three slots MUST be filled with the `var()` references above
- AND no filled logo slot MUST contain `data:`
