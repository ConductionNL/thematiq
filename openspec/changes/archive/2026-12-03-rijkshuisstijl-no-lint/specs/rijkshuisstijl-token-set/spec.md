## REMOVED Requirements

### Requirement: The Lint Is The Source's Logo Size
**Reason**: brand decision of 2 December 2026: no blue lint or ribbon anywhere in the rijkshuisstijl set. The source's Logo component draws its image area on a white ground; the lintblauw ribbon is a token it leaves to the Rijksoverheid.
**Migration**: the override layer leaves `--nldesign-size-lint`, `--nldesign-size-lint-height` and `--nldesign-color-logo-background` unset; the nldesign defaults (0px, 0px, transparent) apply.

## ADDED Requirements

### Requirement: The Set Hangs No Lint
`css/token-overrides/rijkshuisstijl.css` MUST NOT set `--nldesign-color-logo-background`,
`--nldesign-size-lint` or `--nldesign-size-lint-height`, in the light block or in either dark scope,
so the three tokens keep the nldesign defaults (transparent, 0px, 0px) and the header shows the logo
at the left of the header row on the white ground, as every other set does.

#### Scenario: No ribbon tokens
@e2e exclude Static file check: Vitest tests/vitest/rijkshuisstijlTokenSet.spec.js
- GIVEN the override layer
- WHEN the declarations of the light block and of both dark scopes are read
- THEN none of them MUST be `--nldesign-color-logo-background`, `--nldesign-size-lint` or `--nldesign-size-lint-height`

#### Scenario: The header
- GIVEN a Nextcloud with the rijkshuisstijl set active
- WHEN the header renders
- THEN no coloured strip MUST appear behind or beside the logo, in the light or in the dark
- AND the logo MUST stand at the left of the header in core's own geometry (12px from the left, the header's height)
