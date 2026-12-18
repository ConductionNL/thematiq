# Design: the create button only with the app's own

- A custom property, like `--thematiq-quick-add-labelled`, so the choice lives in the set's sheet and needs no
  new config key. Named by what it does.
- The wrapper gets the `hidden` attribute and `style.display = 'none'` (CSSOM, CSP-safe; not a shared-sheet rule,
  which would raise every set's layout CSS budget), so the element stays
  in the bar: kvk's `#header:has(.thematiq-quick-add--labelled)` search rules keep applying and the field grows
  into the room; the bell keeps its 16px (12px field margin + 4px gap).
- The content observer that already follows the app's own create button for the label also re-checks the
  visibility, so an app that draws its button after this script shows the bar's button.
