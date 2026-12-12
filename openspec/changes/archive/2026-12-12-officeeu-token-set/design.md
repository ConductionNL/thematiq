## Source

ConductionNL/design-system `screens-src/officeeu/tokens/officeeu.css` and its README (12 December
2026), every value read from office.eu's live CSS: the site sheet
(`office.eu/_next/static/chunks/0nt6cdmfhke65.css`: navy #020434, blue #1570EF, its hover #175CD3,
teal #00979E, the ground #F9F9F9, the greys #181D27, #2E2E39, #535862, #717680, #E4E4EF, #EFF0F7,
the status tones, the radii 6, 10, 16 and 24px, Montserrat) and the workplace shell
(`app.office.eu/web/assets/index-CaetU_oA.css`: the hairline #E9EAEB, the chip grey #F5F5F5, the
status tints). The yellow #FFE600 is the tag of the logo. Derived there and taken over here: the
teal as text #007A80. Derived here: the deep blue #1849A9 (Untitled UI blue 800) for the selected
entry's label.

## Decisions

- **Blue acts, navy frames.** Every button, the focus and the rail are #1570EF with white on it
  (4.57:1); hover #175CD3 (5.99:1). The bright blue is 4.34:1 on the ground, so it is never text:
  links are #175CD3 and turn navy on hover.
- **The yellow tag carries navy.** #020434 on #FFE600 is 15.49:1. The yellow is the count badge,
  the accent and the end of the tag line. It is never a button, a link or the focus.
- **Teal is never text.** White on teal is 3.55:1. The set names teal only as a palette token; as
  text it is #007A80 (the teal hue text, 4.61:1 on its tint).
- **Nextcloud's own bar, painted navy.** The boards draw a navy workplace bar. The light workplace
  bar sheet (`header-workplace.css`) is drawn for a white bar, so the set keeps Nextcloud's bar in
  navy with white on it (19.63:1) and leaves `workplace_layout` and `header_style` unset.
- **The tag line along the top.** The brand stripe is the tag line of the Header and SignIn
  boards: a 4px navy line that ends in a 96px yellow block (`brand_stripe_edge: top`), on the bar
  and on the login card. On the navy bar only the yellow block shows, as on the board.
- **The rail.** The selected entry is the blue tint #EFF8FF with a 4px blue rail (board
  officeeu/Sidebar), the label in 600. The board's label is #175CD3 (5.57:1 on the tint); the set
  takes #1849A9 (7.62:1), because #175CD3 falls to 4.45:1 on the hovered wash Nextcloud 34 draws
  when the rail is switched off. The board's rail is square at its start and rounded at its end;
  the shared rail sheet has one radius for all corners, so the set takes 8px.
- **8px corners on controls, 16px on cards**, as the boards. The site uses 6, 10, 16 and 24px: 6px
  is the small radius, 24px the rounded one.
- **Montserrat, self-hosted.** office.eu serves Montserrat itself (SIL OFL 1.1), so no stand-in is
  needed: `@fontsource/montserrat` 5.3.1, in 400, 500, 600 and 700.
- **Restricted.** The brand is EUfforic Europe's. Ruben van der Linde confirmed on 12 December
  2026 that Office EU's full brand may be used; any other use needs EUfforic Europe's permission,
  so the set stays behind the licence gate.

## Files

The Files boards `screens-src/officeeu/Files*` are merged in design-system (#1499), whose
implementation notes map each decision to a token, a Files stylesheet rule or a new component.
The tokens are in the set: the folder and the rail in the primary, the selected row on the blue
tint, the hovered row #EFF0F7, the list header #FAFAFA, the hairline #E9EAEB, the field edge
#717680, the ink #181D27 as main text, the muted #535862, 8px controls. The notes name #2E2E39 for
Nextcloud's light text; thematiq maps that token to the avatar initials on the bar, so it stays
white. The stylesheet part sits in `css/token-overrides/officeeu.css`, every rule under
`#content.app-files`: row height, name weight, the rail on the open and checked row, the header
labels, the selection bar, the current crumb, the empty drop zone and the search hit.

Left for follow-ups: the product-coloured file squares by MIME type and the grid strip, the 400px
sidebar with its tabs and preview strip, the quota card, the Sharing and Versions tab details, the
viewer frame, and the new components of the notes (`EuResidencyNote`, `ProductChipRow`,
`FirstRunCard`, the New-menu entries, the search facets; `BelongsToTab` is dossiq's).

## Verification

`tests/vitest/officeeuTokenSet.spec.js` computes every text pair from the files in light and in
both dark scopes, re-measures the header's figures, checks the palette, the tag line, the layout
block, the logos and the font. `tests/e2e/spec-coverage/officeeu-token-set.spec.ts` checks the same
on a live instance. PHPUnit covers the licence gate (`ShippedSetLicencesTest`), the layout
defaults (`LayoutOptionsServiceTest`), the grey emblem list (`SetLogoReachTest`), the dark variant
freshness and the generated reference docs; the golden fixtures are re-recorded with the set in
the seeded corpus.
