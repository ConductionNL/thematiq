---
kind: code
---

## Why

compdiff after #2462 and #2463 (kvk-demo run 46641891368, PX now measures the chrome): four kvk
rules lose to stronger ones. The header's "Nieuwe zaak" label is petrol (board white), the
navigation box has no 1px end rule, the navigation's create label is 600 (board 500) and the footer
rows (Hulp, Geavanceerd) are square where the board draws 4px.

## What changes

KVK only (css/token-overrides/kvk.css): the create label white at four-id strength, the end rule on
the `.app-navigation` box itself, the create label weight on its text span, the 4px corner on the
footer rows' link as well as the entry. No shared file changes.
