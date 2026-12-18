# Baarn draws the neutral status tag in the light grey with the ink

## Why
Board LpToday with `&ds=baarn` draws a new work package's status ("New") in the light grey #F0F1F3 with the ink.
Launchpad now gives that status the `default` badge (launchpad `statusVariants`, zuiddrecht seed), which the library
paints on `--color-background-dark` with the main text (compdiff zuiddrecht-baarn 20261205-2327).

## What changes
`css/token-overrides/baarn.css` section 13: in a launchpad status list, a non-solid `default` badge is filled
`--nl-color-grey-light` with `--baarn-color-ink`. Other sets and other apps are untouched.
