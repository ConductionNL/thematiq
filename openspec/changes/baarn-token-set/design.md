## Source

The values are the computed styles of baarn.nl's own custom properties (`--primary`,
`--secondary`, `--bodyColor`, `--contentColor`, `--buttonBackgroundColor`, `--searchBoxBorder`,
the heading variables), measured on 30 November 2026. Where a site value misses WCAG AA the set
takes the same hue one step deeper and says so in the token file header; everything else is the
site's.

## Decisions

- **Square.** baarn.nl draws buttons, cards, images and tiles square, so all radius tokens are
  `0px`; `--nldesign-border-radius-pill` stays `100px` for pills and avatars.
- **Ink on gold.** White on #E0AD10 is 2.07:1, so every label on gold is #333333.
- **Soft selected entry by default.** The pale gold wash with an ink label is how the site marks
  "you are here". With the soft style off, Nextcloud 34 draws a 16% wash of the entry colour and
  Nextcloud 32/33 a solid fill; in the dark one label cannot read on the dark wash and on solid
  gold both, so the dark entry colour is the deep gold #7A4F00 with a white label (7.13:1 fill,
  16.13:1 wash).
- **Calibri with Carlito.** Calibri is proprietary and not shipped; Carlito is bundled so the
  measure holds until an administrator uploads Calibri.

## Verification

`tests/vitest/baarnTokenSet.spec.js` computes every text pair from the files in light and in both
dark scopes, and asserts the square radii. PHPUnit covers the licence gate
(`ShippedSetLicencesTest`), the layout defaults (`LayoutOptionsServiceTest`), the dark variant
freshness and the generated reference docs.
