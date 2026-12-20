## ADDED Requirements

### Requirement: The conduction-new shell is full bleed
Under conduction-new the app navigation and the app content MUST sit flush under the top bar with no outer margin and no rounded app container, the content MUST NOT have a max-width, and the page MUST scroll rather than an inner box.

#### Scenario: An app page
@e2e exclude covered by tests/vitest/conductionNewShellAndDialogs.spec.js::is full bleed: no body container margin or radius (vitest)
- GIVEN the conduction-new set
- WHEN any app page is open
- THEN `--body-container-margin` and `--body-container-radius` MUST be 0px

### Requirement: The app navigation's primary button follows the Sidebar board
The primary button (`.app-navigation-new`) MUST be inset 12px from the sidebar edge, 16px under the bar with 24px below, 44px tall, with radius 6.

#### Scenario: Pipelinq navigation
@e2e exclude covered by tests/vitest/conductionNewShellAndDialogs.spec.js::insets the primary button 12px and makes it 44px tall and tests/vitest/conductionNewShellAndDialogs.spec.js::draws navigation entries with a 6px corner and 12px in, through the shared row rule (vitest)
- GIVEN conduction-new and Pipelinq open
- WHEN the navigation renders
- THEN "Nieuw verzoek" MUST be as wide as the rows and 44px tall

### Requirement: Dialogs follow the Dialog board
Dialogs MUST dim the page with a cobalt-900 layer at 0.6 opacity, draw a 10px card with a 1px hairline and no shadow, and show a 36px square close button (radius 6) whose focus ring is the kit's ring. Contrast pairs are those of tokens/README.md in the design system (close cross 13.45:1 rest, 11.97:1 hover, 7.04:1 active).

#### Scenario: Closing a dialog
- GIVEN a dialog open under conduction-new
- WHEN the close button takes keyboard focus
- THEN a 2px outline with a cobalt-900 halo MUST show
