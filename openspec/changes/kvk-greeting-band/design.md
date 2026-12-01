# Design

- The item content clips its overflow (GridStack), so the band is drawn on `.grid-stack-item` (selected with
  `:has(.cn-header-widget--with-figures)`): `box-shadow: 0 0 0 100vmax <bg>, 0 1px 0 100vmax <border>` and
  `clip-path: inset(-100vmax -100vmax -1px -100vmax)`. The second shadow shows only as the 1px line under the band.
- Upwards the band fills the space between the header bar and the grid, as the board's band starts under the bar.
- Colours are the set's tokens: `--kvk-basis-color-accent-1-bg-subtle`, `--kvk-basis-color-default-border-subtle`,
  `--kvk-basis-heading-color`.
- The golden hash of kvk.css in `css-parser-declarations.golden.json` was stale since kvk-ground-greeting (#2434);
  it is recorded again.
