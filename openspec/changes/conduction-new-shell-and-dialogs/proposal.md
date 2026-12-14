# conduction-new: full-bleed shell, navigation button, dialog chrome

## Why
Ruben's review of the local Conduction demo (Nextcloud 34, conduction-new, 13 Dec 2026): the app content sat in a rounded "well" with an outer margin, the primary button at the top of the app navigation was cramped, and dialogs carried the generic round close button. The design-system boards (PR #1511: Shell, Sidebar, Dialog) are the canon and draw none of these.

## What changes
- css/token-overrides/conduction-new.css: the full-bleed shell (no body container margin or radius, flush navigation and content, as baarn.css does), the navigation primary button (`margin: 16px 12px 24px`, 44px, radius 6) and the dialog chrome (cobalt-900 backdrop layer at 0.6 opacity, 10px card with a hairline, 36px square close button with the kit's focus ring).
- tests/vitest/conductionNewShellAndDialogs.spec.js.
- Decisions follow the PR: square close button (a hex would clip its own focus ring), the kit's focus ring unchanged, no `workplace_shell` option yet.
