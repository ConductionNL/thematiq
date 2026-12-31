# Design: navigation-collapse

## How it stays generic

- **Across apps.** The script targets `.app-navigation:has(> #app-navigation-vue)`, the markup of nc-vue's NcAppNavigation, not an app list. Any app drawing it gets the button, including the fleet apps. An app that draws no NcAppNavigation gets nothing. The collapsed rules in the shared sheet name only NcAppNavigation and nc-vue classes (`.app-navigation-entry`, `.app-navigation-entry__name`, `.app-navigation-entry-icon`, `.app-navigation-entry__utils`, `.app-navigation-caption`, `.app-navigation__search`, `.app-navigation__body`, `.app-navigation__footer`, `.app-navigation-new`, `.button-vue*`, `.list-item*`, `.counter-bubble__counter`, and the library's `.cn-app-nav__*`).
- **Per app.** What only one app draws (Mail's new-message and refresh pair, Talk's new conversation, Calendar's month picker and datepicker buttons, Contacts' settings) goes into that app's existing sheet in `css/workplace-apps/<app>.css`, under `:root[data-thematiq-navigation='collapsed']`. Gina's prototype put those selectors in the shared sheet; moving them to the app sheets keeps the shared sheet brand and app neutral and makes every other page pay less.
- **Across sets.** The sheet uses only Nextcloud and nldesign variables with fallbacks (`--color-text-maxcontrast`, `--color-background-hover`, `--color-main-text`, `--border-radius-element`, `--nldesign-color-primary-light` falling back to `--color-primary-element-light`). No set file changes. A set that wants another look sets tokens, never a copy of the rules.
- **Across header styles.** Loaded with `workplace`, `hairline` and `dark` (where the workplace header scripts load); never with Nextcloud's own header.

## Behaviour

- Root attribute `data-thematiq-navigation="collapsed"`, set synchronously when the script runs if `localStorage['thematiq-navigation'] === 'collapsed'` (try/catch: without storage the choice holds for the page only).
- The button (`.thematiq-nav-collapse`, `type="button"`, `aria-controls="app-navigation-vue"`, `aria-expanded`, `aria-label` and `title` "Collapse menu" or "Expand menu") is appended to the navigation by `place()`, re-run through a `MutationObserver` on `document.body` throttled to one animation frame, because apps draw (and redraw) their navigation after the script.
- It sits on the navigation's inline end edge, vertically a little below the middle, 24 x 40, a 16 px chevron that points to the inline start when open and mirrors when collapsed and in RTL.
- Toggling writes the root attribute, updates every button's labels, stores or removes the key, and dispatches a `resize` event so calendars and lists measure again. A `storage` event with that key makes other tabs follow without storing again.
- Collapsed: navigation width 68 px (`flex`, `width`, `min-width`, `max-width`), content 8 px in from both edges, entries centred, labels visually hidden (clip pattern, still in the accessibility tree), captions become 18 px gaps, child lists and entry actions hidden, the open child's parent entry carries the active background, counters 16 px at the icon's top inline-end corner.
- A pointer over a control without a `title` gets the control's visible name as its `title`, so the column has tooltips.
- A click (capture phase) on an entry link that only unfolds others (inside `.app-navigation-entry--collapsible` with no `href`, `''` or `#`), or on the settings header button at the bottom of the navigation, first opens the navigation and stores that.
- The person's collapse wins over the app's own rail (REQ-TQSS-004): while collapsed, the pointer and focus do not unfold the column. With the navigation open, the app's rail works as before.

## Budget

`css/navigation-collapse.css` loads on every workplace page, so REQ-TQSS-007 grows by its comment-free weight (Gina's prototype: 4,925 bytes raw, 1,287 gzipped, with the app-specific rules inside; less once those move to the app sheets). thematiq#4042 is cutting the same budget toward Mail's old weight. The story adds the sheet to the budget's measured list and raises the caps by exactly the measured weight of the shared sheet, written in REQ-TQSS-007 and in `tests/vitest/layoutBudget.spec.js`, unless Ruben decides otherwise (open question in the hand-back).

## Design canon

There is no Nextcloud board of the collapsed navigation. The OpenProject twin boards are the canon for the look of the collapsed column; Nextcloud draws its own icons in it.

- `screens/op-navigation-open.png`: OpenProject project page with the side menu open (board openproject/OpProjectOverview).
- `screens/op-navigation-collapsed.png`: the same page after "Collapse the project menu": the column of icons.
- `screens/nc-app-navigation.png`: the Nextcloud app navigation as the boards draw it open (board werkplek/AppZijbalk); the collapsed state keeps these icons and drops the names from view.
