# Design: the bar's end for KVK

- Why a custom property and not a layout option: the written button is a look of the set, like its corners; a custom
  property in the set's own sheet keeps every other set's DOM byte for byte the same and needs no setting, migration
  or admin panel. js/header-create.js reads it with `getComputedStyle(document.documentElement)` when it builds the
  button.
- Why the app navigation's create button as the label: the board names the button after what the open app creates.
  The app already says that in its navigation; reading it keeps the words in the app's own catalogue and needs no
  per-app configuration. A MutationObserver on `#content` keeps the label in step when the app draws its navigation
  after the bar.
- The 75px bar: `--header-height` moves the bar and the offset of the content together. The band lies over the
  first 6px (brand-stripe-top), so the bar gets `padding-block-start: 6px` and its row is centred in the 68px below.
