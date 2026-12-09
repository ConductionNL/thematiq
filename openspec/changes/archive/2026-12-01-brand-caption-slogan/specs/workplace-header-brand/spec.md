## ADDED Requirements

### Requirement: The brand caption can name the organisation from theming's slogan
The brand block's caption MUST show Nextcloud theming's name, unless the active sheets set
`--thematiq-brand-caption: slogan` on the brand host and theming has a non-empty slogan: then it MUST show the
slogan. The `frankendesk` set MUST set the property.

#### Scenario: A set asks for the slogan
@e2e exclude Unit check: tests/vitest/headerBrand.spec.js sets the property in jsdom
- GIVEN theming name "La Frankendesk" and slogan "Joint Office for Shared Workplaces"
- AND the host carries `--thematiq-brand-caption: slogan`
- WHEN the block is drawn
- THEN the caption MUST read "Joint Office for Shared Workplaces"

#### Scenario: Without the property the caption is the theming name
@e2e exclude Unit check: tests/vitest/headerBrand.spec.js
- GIVEN theming name "Zuiddrecht" and any slogan
- AND no `--thematiq-brand-caption` on the host
- WHEN the block is drawn
- THEN the caption MUST read "Zuiddrecht"

#### Scenario: Without a slogan the caption is the theming name
@e2e exclude Unit check: tests/vitest/headerBrand.spec.js
- GIVEN the property set to `slogan` and an empty slogan
- WHEN the block is drawn
- THEN the caption MUST read the theming name
