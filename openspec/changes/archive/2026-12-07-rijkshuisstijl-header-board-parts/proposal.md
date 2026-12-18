# The top bar's rule, bell, contacts and search as board Header in the Rijkshuisstijl set

## Why
Measured on the ministry demo (workspace-demo run 47335266243), compdiff flags four parts of
board `rijkshuisstijl/Header`: the bar carries its 2px lintblauw 300 rule as a border where the
board draws a line under the bar; the bell and the contacts are 44px tall with a 22px icon in the
ink colour where the board has 44 by 48 buttons with a 24px lintblauw icon; the search field is
196px where the board's is 247px at 1440.

## What changes
- `css/token-overrides/rijkshuisstijl.css` section 7: the rule as a 2px band at the foot of the
  bar's background (padding 2px at the end, no border), so the 72px row and the line look as before.
- Section 7c2: the bell and contacts triggers 48px tall in the primary, their icon 24px; from
  1280px the search field keeps 247px (`flex: 0 0 247px`).
- Only the rijkshuisstijl set loads the file: KvK, Zuiddrecht, La Frankendesk and the default do
  not change.
