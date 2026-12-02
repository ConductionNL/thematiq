# Design
The look container is already `isolation: isolate` with the ground as `::before` (z -1). Its `::after` at z -1 comes
later in tree order, so it paints over the ground and under the grid items. It is `position: fixed` with the same
inset/size/background/opacity variables as `css/page-watermark.css`; no ancestor of the container sets a transform, so
the box resolves against the window exactly like the panel's mark and the two coincide where the ground ends.
Its `display` reads `--thematiq-page-watermark-display` (default `none`), which only `css/page-watermark.css` sets, so the
kvk mark follows the `page_watermark` option without a new PHP path.
