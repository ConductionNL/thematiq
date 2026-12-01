## ADDED Requirements

### Requirement: La Frankendesk Draws Its Illustration Behind The Content
The frankendesk token set MUST declare `layout.page_watermark` `"1"`, and its override file MUST name
`img/illustrations/frankendesk-trio-tone.svg` as `--thematiq-page-watermark-image` with a 480x320 box at
`right bottom`, insets of -32px and -20px and an opacity of 0.55, so every signed-in page draws the
tone-on-tone trio bottom right behind its content the way the LpToday and DqCases boards draw it. The
colour variant `img/illustrations/frankendesk-trio.svg` MUST ship next to it. Both files MUST be original
SVG with a title, a desc and an SPDX header, and MUST be listed in `img/ICONS.md`.

#### Scenario: A signed-in La Frankendesk page shows the mark on its ground
- GIVEN the frankendesk token set is active
- WHEN a signed-in page is drawn in a light theme
- THEN the page loads `page-watermark.css`
- AND the content panel's ground shows the tone-on-tone trio bottom right at 55%
- AND every card and list row paints over it

#### Scenario: Dark mode and paper hide it
- GIVEN the frankendesk token set is active
- WHEN the page is drawn in a dark theme or printed
- THEN the mark is not drawn (the set names no `--thematiq-page-watermark-opacity-dark`)

#### Scenario: Other sets are untouched
- GIVEN any other token set is active
- WHEN the page's stylesheets are resolved
- THEN `page-watermark.css` is not loaded and no `--thematiq-page-watermark-*` token is set
