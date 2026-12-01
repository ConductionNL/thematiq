# Design: re-fold when a pin changes size

- One ResizeObserver per bar (`bar.sizes`), created when the bar is wired. Every `render` disconnects it
  and observes the row and its current pins, so removed pins are not kept alive and new pins are watched.
- `fold` writes only the row's width and the folded state of each pin; neither changes a pin's size, so
  the observer cannot loop. Writing the same width again changes nothing.
- Not `document.fonts.ready`: the pin's size is the thing the fold depends on, whatever changed it (a font,
  a translation, a configured title).
