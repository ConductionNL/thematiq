# The kvk set draws launchpad's "Widgets aanpassen" button as the board does

## Why
Board kvk/Dashboard ends its greeting row with a bordered white "Widgets aanpassen" button. Launchpad can now make its
More button read that way (title option `menuButton: customize`, class `lp-more-menu__trigger--customize`); without a
style it keeps launchpad's secondary button look and compdiff flags its colours and border.

## What changes
`css/token-overrides/kvk.css` styles `.lp-more-menu__trigger--customize` only: 40px high, 1px border in the set's
read-only control border (#bebebe, as the board), white ground, 4px corners, 16px side padding, a 16px pencil 8px before a
15px 500 label in the text colour. The plain More button and every other set are unchanged.
