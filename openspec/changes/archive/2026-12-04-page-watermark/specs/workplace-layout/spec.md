## ADDED Requirements

### Requirement: A Set May Draw A Watermark Behind The Content Of Every Page
The layout option `page_watermark` (`1` or `0`) MUST default to `0`. A token set MAY declare it in
its `layout` block; a stored administrator value MUST win over the set's. While it resolves to `1`,
every page MUST load `css/page-watermark.css`; while it resolves to `0`, no page MUST load it.

#### Scenario: A set that says nothing loads nothing
- GIVEN a token set whose `layout` block has no `page_watermark`
- WHEN the page's stylesheets are resolved
- THEN `pageWatermark` MUST be false
- AND the stylesheets MUST NOT contain `page-watermark`

#### Scenario: A set switches it on
- GIVEN a token set with `layout.page_watermark` `"1"`
- WHEN the page's stylesheets are resolved
- THEN `pageWatermark` MUST be true
- AND the stylesheets MUST end with `page-watermark`

### Requirement: The Page Watermark Sits Behind The Content
The sheet MUST draw at most one decorative mark per signed-in page, fixed to the window, inside the
content panel: over the panel's ground and under every element in it. It MUST read its image or
text, size, insets, opacity and colour from `--thematiq-page-watermark-*` tokens, draw nothing when
neither an image nor a text is named, expose no text to assistive technology, be hidden on paper,
and be hidden in a dark theme unless `--thematiq-page-watermark-opacity-dark` is named. The login
page MUST NOT draw it.

#### Scenario: Cards keep their own background
- GIVEN the option is on and a page shows a white card over the mark's area
- WHEN the page is drawn
- THEN the card MUST paint over the mark
- AND the mark MUST show only on the panel's ground
