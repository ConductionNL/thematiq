## ADDED Requirements

### Requirement: The Login Logo Has Its Own Width
With the light layout, the guest header MUST stretch across the guest column and the logo above
the login card MUST be sized independently of its parent: `min(var(--thematiq-login-logo-width,
320px), calc(100vw - 32px))` wide, 56px high, `max-width: none`, its image drawn with `contain`
and centred, so a wordmark is never cropped and the box never collapses in a flex-centred column.

#### Scenario: A wordmark above the card
@e2e exclude Static file check: tests/vitest/workplaceLayout.spec.js reads the sheet
- GIVEN `css/workplace-login.css`
- WHEN the rule for `#header.header-guest .logo` is read
- THEN its width MUST be the `min()` above, not a percentage, and its background size `contain`
- AND the guest header rule MUST stretch the header

### Requirement: A Guest Page's Card Follows The Login Card Radius
`.body-login-container` on a guest page MUST read `--nldesign-component-login-box-border-radius`,
falling back to `--border-radius-container-large`.

#### Scenario: A set pins its login card radius
@e2e exclude Static file check: tests/vitest/workplaceLayout.spec.js reads the sheet
- GIVEN a set whose tokens name `--nldesign-component-login-box-border-radius: 8px`
- WHEN a guest page draws its card
- THEN the card's radius MUST read that token
