# Design: page watermark

The mark is `#app-content-vue::before` (or `#content::before` / `#content-vue::before` when the page
has no `#app-content-vue`, via `:not(:has(#app-content-vue))`, so it is never drawn twice).

- The host gets `isolation: isolate`, so it is its own stacking context. The pseudo-element is
  `position: fixed; z-index: -1`: it paints after the host's own background and before every
  in-flow child, which is "behind the content, never over a widget". Isolation does not change the
  containing block, so `fixed` stays relative to the window.
- The isolation is only applied while the option is on (the sheet is not loaded otherwise), so no
  other set's stacking changes.
- `content: var(--thematiq-page-watermark-text, '') / ''` gives an empty alternative text.
- Contrast: the mark is at most `opacity` (6% for KVK) of the darkest logo colour over the ground, so
  the ground under text moves by at most a few percent of luminance; on white with #00526e at 6% the
  darkest point is about #f0f5f7, and the 4.5:1 / 7:1 body-text ratios hold.
- Sizes are pixels, as the SignIn board's panel mark (520px square, 140/120px past the edges), so the
  login panel's mark and the page mark look the same.
