# The kvk set's greeting on the page ground

## Why
Board kvk/Dashboard opens with the date line (15px, muted) and the greeting as a 40px heading in the heading face and
colour, on the page ground. The header widget's ground look draws a 32px heading in the body face.

## What changes
- `css/token-overrides/kvk.css`: a ground header (`.cn-header-widget--ground`, not in greeting-line mode) gets a 40px
  title in `--kvk-basis-heading-font-family` / `--kvk-basis-heading-color` and a 15px date line in
  `--color-text-maxcontrast`.
- The kvk set only. The plain greeting bands (LpStart, LpTeamLead) are not ground headers and keep theirs; Zuiddrecht's
  own ground rule (32px) is untouched.
