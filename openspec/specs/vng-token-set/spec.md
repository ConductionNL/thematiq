---
status: done
---

# VNG Token Set Specification

## Purpose
Define requirements for adding VNG (Vereniging Nederlandse Gemeenten) as a selectable design token set in the nldesign Nextcloud app.

VNG is not available in the upstream nl-design-system/themes repository. The colours are taken from VNG's own website: the live stylesheets of vng.nl, measured on 12 December 2026 and recorded in ConductionNL/design-system `screens-src/vng/tokens/vng.css`. The component tokens (`--utrecht-*`, `--tilburg-*`) originate from the tilburg-woo-ui project and read their colours from that palette.

## Requirements

### Requirement: VNG Token CSS File
The system MUST provide a `css/tokens/vng.css` file containing VNG design tokens in `:root` scope with `--nldesign-*` semantic tokens and `--vng-*` organization palette tokens.

#### Scenario: VNG token file exists and loads
@e2e exclude covered in part by tests/vitest/vngTokenSet.spec.js::defines the semantic tokens and the whole VNG palette as resolved hex values (vitest); not asserted here: that selecting the set loads the file into the page
- GIVEN the nldesign app is installed
- WHEN the VNG token set is selected in admin settings
- THEN `css/tokens/vng.css` is loaded into the page
- AND all `--nldesign-*` semantic tokens are defined with VNG-specific values

#### Scenario: VNG palette tokens are preserved
@e2e exclude covered by tests/vitest/vngTokenSet.spec.js::defines the semantic tokens and the whole VNG palette as resolved hex values (vitest)
- GIVEN the VNG token file is loaded
- WHEN a developer inspects the CSS custom properties
- THEN `--vng-color-*` tokens exist for the full VNG color palette (blue, red, green, orange, pink, gray shades)
- AND these palette tokens use resolved hex values (not var() references to tilburg tokens)

### Requirement: VNG Semantic Color Mapping
The VNG token file MUST map the VNG color palette to all `--nldesign-*` semantic color tokens.

#### Scenario: Primary colors use VNG blue
@e2e exclude covered by tests/vitest/vngTokenSet.spec.js::uses VNG blue for the primary colours (vitest)
- GIVEN the VNG token set is active
- WHEN the primary color tokens are evaluated
- THEN `--nldesign-color-primary` SHALL be `#004488` (vng.nl's link and button blue)
- AND `--nldesign-color-primary-hover` SHALL be `#3369a0` (vng.nl's blue button hover)
- AND `--nldesign-color-primary-text` SHALL be `#ffffff`
- AND `--nldesign-color-primary-light` SHALL be a light blue from the VNG palette (`#e1f5fe`, vng.nl's light tint)

#### Scenario: Status colors use VNG palette
@e2e exclude covered by tests/vitest/vngTokenSet.spec.js::uses the VNG palette for the status colours (vitest)
- GIVEN the VNG token set is active
- WHEN status color tokens are evaluated
- THEN `--nldesign-color-error` SHALL use VNG red (#d32f2f)
- AND `--nldesign-color-success` SHALL use VNG green (#008542)
- AND `--nldesign-color-warning` SHALL use VNG orange as text (#b85300), which clears 4.5:1 on white where vng.nl's orange #ef6c00 does not
- AND `--nldesign-color-focus` SHALL be VNG orange (#ef6c00)

#### Scenario: Text colors use VNG values
@e2e exclude covered by tests/vitest/vngTokenSet.spec.js::uses the VNG ink and a palette grey for text (vitest)
- GIVEN the VNG token set is active
- WHEN text color tokens are evaluated
- THEN `--nldesign-color-text` SHALL be `#1a1a1a` (vng.nl's ink, VNG black-txt)
- AND `--nldesign-color-text-muted` SHALL be a gray from the VNG palette (`#6a6a6a`)

### Requirement: VNG Typography Tokens
The VNG token file MUST define typography tokens based on VNG's Avenir font family.

#### Scenario: Font family is set to Avenir
@e2e exclude covered by tests/vitest/vngTokenSet.spec.js::sets Avenir as the first font with a sans-serif fallback (vitest)
- GIVEN the VNG token set is active
- WHEN typography tokens are evaluated
- THEN `--nldesign-font-family` (the font token the nldesign design system reads) SHALL include 'Avenir' as the primary font
- AND a sans-serif fallback SHALL be specified

#### Scenario: Font sizes follow VNG scale
@e2e exclude covered by tests/vitest/vngTokenSet.spec.js::defines the VNG type scale and tests/vitest/vngTokenSet.spec.js::resolves the heading and body sizes to that scale (vitest)
- GIVEN the VNG token set is active
- WHEN font size tokens are evaluated
- THEN the VNG typography scale SHALL be defined as `--tilburg-typography-font-size-*` (sm: 14px, md: 16px, lg: 20px, xl: 24px, 2xl: 32px, 3xl: 36px, 4xl: 48px)
- AND the heading sizes `--utrecht-heading-1-font-size` to `--utrecht-heading-6-font-size` and the body size `--utrecht-document-font-size` SHALL resolve to values from that scale

### Requirement: VNG Spacing and Border Tokens
The VNG token file MUST define spacing and border tokens derived from the VNG design system.

#### Scenario: Spacing tokens are defined
@e2e exclude covered by tests/vitest/vngTokenSet.spec.js::defines the animal spacing scale and tests/vitest/vngTokenSet.spec.js::resolves component padding from the spacing scale (vitest)
- GIVEN the VNG token set is active
- WHEN spacing tokens are evaluated
- THEN the VNG spacing scale SHALL be defined as `--tilburg-space-*` tokens (the animal scale, e.g. `--tilburg-space-row-snail: 8px`, `--tilburg-space-row-rat: 16px`)
- AND component padding tokens SHALL resolve from that scale (e.g. `--utrecht-textarea-padding-block-start` resolves to `--tilburg-space-block-snail`)
- AND no `--nldesign-spacing-*` token is required: the nldesign token vocabulary has none, spacing reaches components through the component tokens

#### Scenario: Border radius uses VNG values
@e2e exclude covered by tests/vitest/vngTokenSet.spec.js::uses the VNG medium border radius (vitest)
- GIVEN the VNG token set is active
- WHEN border tokens are evaluated
- THEN `--nldesign-border-radius` SHALL use VNG border-radius-md (8px)

### Requirement: VNG Header and Background Tokens
The VNG token file MUST define header and background tokens using VNG colors.

#### Scenario: Header is white with VNG dark text
@e2e exclude covered by tests/vitest/vngTokenSet.spec.js::has a white header with dark text that reaches WCAG AA (vitest)
- GIVEN the VNG token set is active
- WHEN header tokens are evaluated
- THEN `--nldesign-color-header-background` SHALL be `#ffffff` (VNG white header)
- AND `--nldesign-color-header-text` SHALL be `#1a1a1a` (VNG black-txt)
- AND the pair SHALL provide sufficient contrast (WCAG AA, at least 4.5:1)

### Requirement: Token Set Manifest Entry
The `token-sets.json` manifest MUST include an entry for VNG.

#### Scenario: VNG appears in manifest
@e2e exclude covered by tests/vitest/vngTokenSet.spec.js::is listed in the token set manifest with its name and a description (vitest)
- GIVEN `token-sets.json` is read by TokenSetService
- WHEN the available token sets are listed
- THEN an entry with `"id": "vng"`, `"name": "VNG Vereniging Nederlandse Gemeenten"`, and a description SHALL exist

#### Scenario: VNG appears in admin dropdown
@e2e exclude covered by tests/Unit/Service/TokenSetServiceSelectableTest.php::testVngIsOfferedUnderItsNameOnTheRealCatalogueWhileItIsActive (phpunit: the picker's selection policy offers VNG under its display name on the real catalogue; the dropdown markup is asserted by tests/vitest/adminTokenSetDropdown.spec.js)
- GIVEN the VNG set is selectable (see the token-sets spec, "Only Fully Functional Brands Are Selectable": VNG is not on `SELECTABLE_SHIPPED_SETS` today, so it is offered only while it is active, mapped to a group, or once the vocabulary audit admits it)
- AND the admin opens nldesign settings
- WHEN the token set dropdown is rendered
- THEN "VNG Vereniging Nederlandse Gemeenten" SHALL appear as a selectable option

### Requirement: VNG Supplies the Utrecht Component Tokens the Bridge Reads
The VNG token file MUST supply the `--utrecht-*` component tokens that `utrecht-bridge.css` reads, declared inside its single `:root` block, so component styling on VNG is VNG and not the Rijkshuisstijl-flavoured bridge fallbacks.

#### Scenario: Utrecht component tokens flow through the bridge
@e2e exclude covered by tests/vitest/vngTokenSet.spec.js::supplies the Utrecht component tokens the bridge reads, in one :root block (vitest)
- GIVEN the VNG token file is loaded
- WHEN the CSS custom properties are inspected
- THEN `--utrecht-*` component tokens SHALL be present with VNG values (e.g. `--utrecht-button-border-radius` resolves to VNG border-radius-md, 8px)
- AND the bridged `--nldesign-component-*` token SHALL resolve to the same value (e.g. `--nldesign-component-button-border-radius` is 8px)
- AND the token file SHALL hold exactly one `:root` block
