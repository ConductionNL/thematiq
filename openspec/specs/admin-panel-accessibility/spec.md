# admin-panel-accessibility Specification

## Purpose
Every hand-rolled widget on the admin settings page works from the keyboard: dialogs trap and restore focus, the app-theming list is named and its Show more button reports its state, tablists take the arrow keys. Created by archiving change admin-panel-keyboard-accessibility.

## Requirements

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

### Requirement: Confirmation Dialogs Are Modal with Focus Management

The theming-sync dialog (`showThemingSyncDialog()`) and the apply-token-set dialog MUST carry
`role="dialog"` and `aria-modal="true"`, MUST move keyboard focus into the dialog when it opens,
MUST trap `Tab`/`Shift+Tab` within the dialog's focusable elements while open, MUST close on
`Escape`, and MUST restore keyboard focus to the element that triggered the dialog when it closes
by any path (cancel, overlay click, confirm, or Escape).

#### Scenario: Theming-sync dialog traps focus and closes on Escape
@e2e exclude covered by tests/vitest/admin-a11y.spec.js::holds focus as a modal and closes on Escape without writing any theming and ::closes on Escape and restores focus to the element that opened it (vitest; the trap is the native modal <dialog>, which jsdom cannot tab through)


- GIVEN the theming-sync dialog is open (triggered by selecting a token set that changes Nextcloud
  theming values)
- WHEN the user repeatedly presses `Tab`
- THEN keyboard focus MUST cycle only through the dialog's own focusable elements (never landing
  on background page content)
- WHEN the user presses `Escape`
- THEN the dialog MUST close without applying any theming change, and keyboard focus MUST return
  to the control that opened the dialog

#### Scenario: Apply-token-set dialog traps focus and closes on Escape


- GIVEN the apply-token-set dialog is open (triggered by switching the active token set)
- WHEN the user presses `Escape`
- THEN the dialog MUST close via the same rollback path as clicking Cancel (token set selector and
  CSS custom properties revert to their pre-dialog values), and keyboard focus MUST return to the
  control that opened the dialog

### Requirement: Admin Panel Tablists Follow the Tab Pattern

Every `role="tablist"` on the admin settings page MUST contain elements with `role="tab"` and
`aria-selected`. Only the selected tab MUST be in the tab order, and the arrow, Home and End keys
MUST move the selection and focus between tabs.

#### Scenario: The preview switch is operated with the arrow keys


- GIVEN the App/Login preview switch with keyboard focus on the App tab
- WHEN the user presses the right arrow key
- THEN the Login tab MUST be selected and focused, with `aria-selected="true"`
- AND the login preview MUST show and the app preview MUST hide
- AND only the Login tab MUST have tab index 0
