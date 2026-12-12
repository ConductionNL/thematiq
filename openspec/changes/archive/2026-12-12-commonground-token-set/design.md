## Source

ConductionNL/design-system `screens-src/commonground/tokens/commonground.css` and its README
(12 December 2026), every value read from commonground.nl: the logo file (navy #143462, cyan
#00A1E5, logo yellow #FFC200), the home page banner (yellow #F6AD00), the site's custom.css
(ink #262D30, tile radius 6px), the Pleio base sheet (neutral ramp) and the rendered home page
(cream #FFEFCD, light blue #EBF8FD, button hover #1B4D97). Derived there and taken over here:
cyan as text #006B99, muted #5A6469, field edge #6F787D, the workplace ground #F5F7FA.

## Decisions

- **Navy acts, yellow and cyan fill.** White on yellow is 1.9:1 and white on cyan 2.9:1, so
  neither carries white, and neither is ever text. Navy on yellow is 6.42:1: every label on the
  yellow (the accent, the attention strip) is navy. Cyan as text is #006B99 (5.89:1 on white).
- **Links in the cyan text colour.** #006B99 for links, navy #143462 for their hover; the
  design-system entry names #006B99 as its link colour (`--sc-link`).
- **Nextcloud's own bar, painted navy.** The boards draw a navy workplace bar. The light
  workplace bar sheet (`header-workplace.css`) reads the main text and the main background for
  its controls, so on navy its search field, focus ring and pins would not read. The set keeps
  Nextcloud's bar in navy with white on it (12.37:1) and leaves `workplace_layout` and
  `header_style` unset.
- **The seam along the top.** The brand stripe is the Common Ground seam of the Header and SignIn
  boards: yellow and cyan, half and half, 4px, on the top edge of the bar (`brand_stripe_edge:
  top`) and on the login card.
- **The rail.** The selected entry is the light blue #EBF8FD with a 4px navy rail and the navy
  label in 700 (board commonground/Sidebar), 11.42:1. On the Nextcloud 34 wash (16% navy over
  white, #d9dfe6) the navy label is 9.22:1; on the solid fill of 32 and 33 the label is white.
- **The count badge is navy with white** (board commonground/Sidebar), 12.37:1.
- **6px corners**, 12px containers, as the boards and the site (`--cg-radius`, `--cg-radius-lg`).
- **Nunito Sans, self-hosted.** Rijksoverheid Sans is licensed to the Rijksoverheid; Nunito Sans
  (SIL OFL 1.1) stands in, from `@fontsource/nunito-sans` 5.3.1, in 400, 600, 700 and 800.
- **Restricted.** The brand is VNG's. Permission for commonground.nu was confirmed by Ruben van
  der Linde on 12 December 2026; any other use needs VNG's permission, so the set stays behind
  the licence gate like `vng`.

## Verification

`tests/vitest/commongroundTokenSet.spec.js` computes every text pair from the files in light and
in both dark scopes, re-measures the header's figures, checks the palette, the seam, the layout
block, the logos and the font. `tests/e2e/spec-coverage/commonground-token-set.spec.ts` checks the
same on a live instance. PHPUnit covers the licence gate (`ShippedSetLicencesTest`), the layout
defaults (`LayoutOptionsServiceTest`), the dark variant freshness and the generated reference
docs; the golden fixtures are re-recorded with the set in the seeded corpus.
