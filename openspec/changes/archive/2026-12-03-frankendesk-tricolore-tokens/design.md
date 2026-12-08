## Decisions

- **Keep `design_system: lasuite`, replace its palette.** v2 is La Suite's structure with another palette, so the
  bundle (bridge, element layer) stays and the set redirects the ramp steps it reads. A new design system would
  duplicate 3,700 lines of lasuite CSS for a colour change.
- **Redirect the ramp in the token file.** The bridge paints `--color-primary*` from `--lasuite-color-brand-*` with
  `!important` on `body`; those custom properties inherit from `:root`, where the set file (loaded after the
  bundle) wins. No new selector, and the token file stays one flat `:root` block (TokenCssShapeTest).
- **`--nldesign-color-border-dark` is `#3a3a3a`**, not the bridge's muted step: the record draws field underlines
  and the table-head line in the text grey.
- **Public Sans in the override, not a shared fonts layer**, so no other set gets a new `@font-face`.
