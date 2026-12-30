# App theming list keyboard requirement follows the open list

## Why
The admin-panel-accessibility spec still asks for a per-app theming dropdown that opens on Enter and closes on Escape. That dropdown is gone: since the Brand per app board (TqBrandPerApp), `renderAppThemingList()` in `js/admin.js` draws the list open, with a search field, the apps in a grid and a Show more button under it. There is no trigger to open and nothing to close, so the scenario cannot be tested and describes a widget the page no longer has.

## What changes
- The requirement "App-Theming Dropdown Exposes Combobox Semantics and Closes on Escape" is replaced by one for the open list: the search field has an accessible name, every app checkbox has a label, and Show more says through `aria-expanded` and `aria-controls` whether it has expanded the list, and stays hidden while there is nothing more to show.
- No code changes. The open list already behaves this way, and `tests/vitest/admin-a11y.spec.js` ("theme per app list") proves each part.

## Impact
openspec/specs/admin-panel-accessibility/spec.md (one requirement), tests/vitest/admin-a11y.spec.js (one test added for collapsing the list again).
