# Design

`fold()` already rounds the total up with `Math.ceil`, so it only needs the fractional widths as input. The larger
of the two values keeps the existing behaviour where a test or an engine reports `offsetWidth` but a zero rect
(jsdom), and takes the drawn width in a browser. The fold test (`box.right > row.right + 0.5`) is unchanged.

Alternatives: a tolerance of 1px per pin on the row width would leave visible slack and still be wrong for many pins;
`white-space`/`flex-wrap: nowrap` would remove the wrap the fold relies on to detect a pin that no longer fits.
