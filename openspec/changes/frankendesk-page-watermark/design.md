# Design: the La Frankendesk page watermark

- Configuration, not code: the set's `layout` block turns the existing option on; the override file sets the
  `--thematiq-page-watermark-*` tokens the sheet reads. No PHP, no new sheet.
- Box 480x320 (the drawing's own viewBox), `right bottom`, inset -32/-20px, opacity 0.55: the values the boards
  draw, so compdiff pairs board and live.
- Contrast: the darkest tint is brand-200 #bec5f0; at 55% on #f4f4f8 it blends to about #d6d9f4, where the muted
  text #69697d still measures 4.6:1. Only the ground carries the mark; cards keep white.
- The image path is relative to the override file's served URL, like `--nldesign-logo-url` in the token file.
- The illustrations are documented in `img/ICONS.md`; `IconAssetsTest` counts `img/icons` and `img/logos` only.
