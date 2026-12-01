## ADDED Requirements

### Requirement: The KVK Set Draws Its Pinned Apps As Text Tabs
With the KVK set active, a pinned app in the top bar MUST show the app's name as a text tab 40px high without the
icon tile, also when top bar titles are off; the open app MUST show the set's light petrol background, petrol
text and a 3px magenta line along its foot. The rules MUST live in the set's own override file and use the set's
tokens, so other sets keep their icon pins.

#### Scenario: A pin is a text tab
@e2e exclude Static file check: tests/vitest/kvkHeader.spec.js reads the sheet
- GIVEN `css/token-overrides/kvk.css`
- WHEN it is read
- THEN the pin rule MUST set `width: auto`, `height: 40px` and `padding: 0 12px`, and hide `.thematiq-app-pins__icon`
- AND a pin without `data-thematiq-titled` MUST write `attr(data-thematiq-name)`
- AND the `aria-current='page'` pin MUST use `--kvk-basis-color-accent-1-bg-subtle`, `--kvk-basis-color-accent-1-color-default` and an inset 3px `--kvk-basis-color-action-1-bg-default` line

#### Scenario: Other sets keep their icon pins
@e2e exclude Static file check: tests/vitest/kvkHeader.spec.js reads the shared sheet
- GIVEN `css/app-menu.css`
- WHEN it is read
- THEN a pin MUST still be 40px wide and no shared rule writes the pin's name from the attribute

## MODIFIED Requirements

### Requirement: The Wordmark Bar Logo Leaves The Divider To The Brand Block
With `workplace_bar_logo` set to `wordmark`, the brand block MUST draw the theming header logo, then the organisation
over the app's name, then the block's own divider. The logo MUST NOT draw a divider of its own.

#### Scenario: One divider, after the label
@e2e exclude Static file check: tests/vitest/kvkHeader.spec.js reads the sheet
- GIVEN `css/header-bar-logo-wordmark.css`
- WHEN the logo rule is read
- THEN its background MUST be the header logo only, with no `linear-gradient` layer
