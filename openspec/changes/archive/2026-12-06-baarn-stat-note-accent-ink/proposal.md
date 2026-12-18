# Baarn: the stat tile's alert note in the accent ink

## Why
Board LpStart "My work" (`&ds=baarn`) writes the dossiq tile's second caption line ("3 deadlines this week") in the
set's accent ink, the gold ink #7A4F00 (`--sc-accent-deep`), bold. Live drew the note with `noteVariant: 'error'` in
the error text colour, which reads as dark ink in this set (compdiff run 47640850667).

## What changes
In `css/token-overrides/baarn.css` only, on the launchpad app: a stat tile note with the error variant takes
`--baarn-color-gold-ink`. Other widgets' error captions and every other set keep their colour.
