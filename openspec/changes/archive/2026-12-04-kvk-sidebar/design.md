## Board measurement (kvk/Sidebar, ds=kvk)

| Part | Board | Token |
| --- | --- | --- |
| Create button | `#aa418c`, 42px, radius 4, 15px 500, white | `--nldesign-color-action`, `-hover`, `-text` |
| Entry | min-height 40px, 15px, `#343434` | (sizes only) |
| Selected entry | `#e6f2f5`, `#00526e` 500, `box-shadow: inset 3px 0 0 #00526e` | `--nldesign-color-primary-light`, `--nldesign-color-primary` |
| Count badge | 22px circle, `#ff9300`, `#343434`, 12px 700 | `--nldesign-component-badge-background-color`, `-color` |
| Section label | 12px 500, 0.06em, uppercase, `#757575` | `--kvk-basis-color-default-color-subtle` |

## Why the override file and not a layout option

The light layout's `soft` selected-entry style draws a wash without a line and a 600 label (the
Zuiddrecht boards); the KVK board wants the line and 500. A second style would be a new layout
value through PHP, admin UI and goldens for one set. The set's override file is where per-set
drawing already lives (corners, widget cards), and it is loaded only for that set.

Nextcloud 34 draws its own leading bar on the selected entry (`::before`); it is hidden so the
straight full-height line is the only one. The selectors carry `#app-navigation-vue` and
`:is(#content, #content-vue)` so they outrank `workplace-layout.css` and the component's scoped
styles.
