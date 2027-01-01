## REMOVED Requirements

### Requirement: App-Theming Dropdown Exposes Combobox Semantics and Closes on Escape

**Reason**: the dropdown is gone; the Brand per app board draws the list open, so there is no trigger to open and nothing to close.
**Migration**: the open list is covered by "App-Theming List Is Operable from the Keyboard" below.

## ADDED Requirements

### Requirement: App-Theming List Is Operable from the Keyboard

The per-app theming list built by `renderAppThemingList()` is drawn open. Its search field MUST have
an accessible name, every app checkbox MUST have a label naming the app, and the Show more button
MUST say through `aria-expanded` whether it has expanded the list and through `aria-controls` which
list it expands. Show more MUST be hidden, and so out of the tab order, while every app is already
shown.

#### Scenario: Keyboard user reaches every app and expands the list
@e2e exclude covered by tests/vitest/admin-a11y.spec.js::names its search field and labels every app checkbox, ::keeps Show more out of the tab order until there are more apps than shown, ::tells assistive technology whether Show more has expanded the list and ::collapses the list again and says so (vitest)

- GIVEN the Brand per app panel with more apps than the list shows at first
- WHEN a keyboard user moves through the list
- THEN the search field MUST be named "Search apps" and every app checkbox MUST have a label with the app's name
- WHEN the user activates Show more
- THEN `aria-expanded` on Show more MUST become `"true"` and every app MUST be shown
- WHEN the user activates it again
- THEN `aria-expanded` MUST become `"false"` and the button MUST read Show more again

#### Scenario: Show more stays out of the way when nothing more is hidden
@e2e exclude covered by tests/vitest/admin-a11y.spec.js::keeps Show more out of the tab order until there are more apps than shown (vitest)

- GIVEN the Brand per app panel with no more apps than the list shows at first
- WHEN the list is drawn
- THEN Show more MUST be hidden
