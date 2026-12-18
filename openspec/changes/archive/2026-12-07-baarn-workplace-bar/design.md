# Design: Baarn wears the workplace bar of its boards

The bar's brand block can draw a set's shipped emblem (`emblem`) or Nextcloud theming's uploaded
header logo (`wordmark`). Baarn may not ship its arms, so it takes `wordmark`, and the demo
uploads the arms alone as the header logo (the full logo stays the login logo). The wordmark box is
sized by tokens that already existed (88 by 24 by default); Baarn sets 34 by 34, the board's
emblem. The board puts 10px between the arms and the organisation, the block's own gap, so the
extra 4px of the wordmark box becomes a token with today's value as its default.

The watermark token takes `var(--image-logoheader, none)`: Nextcloud theming defines that
variable on every page when a header logo is uploaded, and the fallback draws nothing.

Decision to confirm: the board's watermark is a grey drawing of the arms; the live page shows the
uploaded colour arms at the watermark's 7% opacity, which reads as a faint tint.
