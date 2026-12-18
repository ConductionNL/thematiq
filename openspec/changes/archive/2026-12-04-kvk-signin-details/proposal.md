---
kind: code
---

## Why

compdiff of kvk/SignIn after #2455 (kvk-demo run 46637071833): 1 high, 4 medium. The Werkplek block
is drawn square where the board keeps 8px (only the figure cards are square), the two fields have a
#949494 edge where the board draws #757575, and "Inloggen" is still white on the primary: a rule with
more ids outranks kvk's outline button.

## What changes

- Generic: the panel's feature block reads `--thematiq-login-feature-radius` before
  `--thematiq-login-aside-radius` (no set but kvk names either).
- KVK (css/token-overrides/kvk.css): the feature block 8px; `--nldesign-color-border-dark` on the
  login page is the set's #757575 (`--kvk-basis-color-default-border-hover`); the SSO and submit
  button rules carry four ids.
