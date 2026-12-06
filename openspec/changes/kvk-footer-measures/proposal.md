# The Mijn KVK footer takes the board's brand column and text

## Why
compdiff 20261206-0643 flags the footer on every kvk Pt board: the board draws a 116x32 logo without the portal's name and a light 17px line in the row of the contact lines; live shows "Mijn KVK" under a 96x26 logo (first row inset 566 against 114).

## What changes
- public-bridge: `--conduction-logo-footer-block-size/-inline-size` read `--nldesign-website-footer-logo-height/-width` first, falling back to the header logo's size as today.
- kvk set: footer logo 116x32, name size 0, `--nldesign-website-footer-text: on` with description 300, contact 15px 300, links 15px, bottom line 300 and gutter 48px, button 48 high without vertical padding in 500 (portaliq footer-brand-column-measures).

## Impact
Only the kvk set names the tokens; every other set's footer logo keeps the header logo's size.

## Also
The greeting's organisation button label in #343434 (portaliq greeting-organisation-color; compdiff 20261206-0707 flagged black).
