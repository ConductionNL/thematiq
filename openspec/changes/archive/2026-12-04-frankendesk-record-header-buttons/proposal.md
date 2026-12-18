# La Frankendesk record header buttons follow board DqCase

## Why
Measured 4 Dec (report frankendesk/20261204-0636, board DqCase): the case page's header buttons draw with
8px corners, the Nextcloud violet (#5e5cd0, #534fc2), 14px words and an icon each, where the v2 board draws
square 40px buttons in #000091 with 15px words and no icon (.f-btn, .f-btn-2, .f-btn-3).

## What changes
The frankendesk override layer styles the buttons in `.cn-detail-page__header-actions` (board look only):
square, 40px, 16px in, 15px medium, icon hidden; primary filled blue, secondary white with a blue edge and
blue words, tertiary bare with blue words. The list stepper's icon-only buttons are excluded.
Only `css/token-overrides/frankendesk.css` changes; no other set is touched.
