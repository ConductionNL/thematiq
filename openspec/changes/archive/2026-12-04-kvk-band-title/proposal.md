# kvk: the greeting band drawn by launchpad's title widget

## Why
launchpad #2916 lets the title widget carry figures; kvk/LpStart's band (date line, greeting, sentence, figures) is now
that title. #2451 scoped the kvk/Dashboard card look (18px titles, chevron links) to any page whose title greets as its
heading, which now also caught kvk/LpStart.

## What changes (css/token-overrides/kvk.css)
- The Dashboard card look excludes a page whose title has figures (`:not(:has(.lp-title-widget__figures))`).
- A title with figures: date line 15px in the heading colour, its sentence 17px 300 in the text colour (board LpStart).
