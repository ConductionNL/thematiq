# Design: KVK headings

The generic heading pipeline already exists: `css/systems/nldesign/defaults.css` declares
`--nldesign-component-heading-font-family/-font-weight/-color` and derives the six per-level
tokens from them on `:root`; `theme.css` gives every `h1`-`h6` the heading family (!important) and,
outside the board look, the per-level size/weight/colour; `component-scopes.css` sets the heading's
`--font-face` and `--color-main-text` from the same tokens.

The set's override file loads after the design system's defaults (tokens layer, then
token-overrides), so a `:root` declaration there wins and the per-level derivation picks it up.

Dark: `css/tokens/dark/kvk.css` (generated) declares `--nldesign-component-heading(-N)-color:
#cbcbcb` on `body` in the two dark scopes, and `--kvk-basis-heading-color: #91e3ff` in the same
scopes. A `:root` mapping would resolve against the light value, so the override redeclares the
seven colour tokens as `var(--kvk-basis-heading-color)` in those scopes with `:root` in front
inside the two dark blocks this file already has for the page background (with `:root` in
front to outrank the dark file). The light mapping sits in the file's existing `:root` block.

The board-look list title (`.cn-page-header__title` in `.cn-index-page`) is set by the library at
28px (0,4,0 specificity) and has no colour of its own; the kvk rule is (1,3,0) and sets 32px plus
the heading face and colour.

Inside the board look the per-level colour rule in theme.css does not apply (`:not(.cn-look-board *)`);
the heading colour there comes from element-overrides' heading-visibility rule,
`color: var(--nldesign-color-on-surface, var(--nldesign-color-text)) !important`. The kvk title
rule therefore sets `--nldesign-color-on-surface` on the title element to the heading colour.

Navigation captions are `h2` elements, so the theme's typeface rule would draw them in Ciutadella;
the sidebar board draws them in the body face, so the caption rule restores
`var(--nldesign-font-family)`.
