## Source

ConductionNL/design-system `screens-src/proxyservices/tokens/proxyservices.css` and its README (12
December 2026), every value read from proxy.nl's live CSS: `assets/css/styles.css` (`--orange:
#fa3200`, `--black: #1e1e1e`, the greys #333333, #62717a, #dcdcdc and #efefef, the bar colour
#0e2431, `.button-primary` and `.button-secondary` with a 2px border and no radius),
`assets/css/home-v2.css` (black #000000 on the orange button, with the site's own comment that it
reaches 5.52:1) and `assets/css/fonts.css` (Poppins). Derived there and taken over here: the orange
as text #b82500, the ink #232323, the ground #f5f5f5, the field edge #6f7a84 and the status tones.

## Decisions

- **Black acts, orange signals.** Proxy black #1e1e1e is `--nldesign-color-primary`, so every
  Nextcloud primary button, link, the focus and the rail are black with white on them (16.67:1).
  The orange #fa3200 is the count badge, the accent, the flame line and the component library's
  primary button.
- **Black #000000 on orange, not Proxy black.** White on orange is 3.80:1 and Proxy black
  #1e1e1e on it is 4.38:1, both under AA. proxy.nl itself writes #000000 on its orange button
  (5.52:1), so every label on the orange is #000000. The orange is never text: as text it is
  #b82500 (6.36:1 on white).
- **The orange button turns white on hover**, as on proxy.nl, with black on it.
- **The light workplace.** The boards draw a white bar with the ink, the flame and the app name,
  and the flame line under it. The set turns on `workplace_layout: light` and `header_style:
  workplace`; the bar logo is the emblem, the flame.
- **The flame line under the bar.** The brand stripe is the flame line: 3px, 72px orange and
  then black to the edge, two solid blocks, along the bottom edge of the bar (the default edge)
  and on the login card.
- **The rail.** The selected entry is proxy.nl's grey #efefef with a straight 3px black rail,
  square, the label in 600 (board proxyservices/Sidebar).
- **Square.** Controls, cards and the website are square (radius 0), as proxy.nl's buttons;
  tags, counters and avatars are pills.
- **Poppins, self-hosted.** proxy.nl serves Poppins (SIL OFL 1.1) itself:
  `@fontsource/poppins` 5.3.1, in 400, 500 and 600.
- **The logos are traced.** proxy.nl serves only `Proxy_Logo_RGB.png`; the design-system set
  traced it into two flat colours. The set takes those files as they are.
- **Restricted.** The brand is Proxy Services'. Ruben van der Linde confirmed on 12 December 2026
  that the full brand may be used for the Conduction and Proxy environments and the client
  portal; any other use needs Proxy's permission, so the set stays behind the licence gate.

## Verification

`tests/vitest/proxyservicesTokenSet.spec.js` computes every text pair from the files in light and
in both dark scopes, re-measures the header's figures, checks the palette, the flame line, the
layout block, the logos and the font. `tests/e2e/spec-coverage/proxyservices-token-set.spec.ts`
checks the same on a live instance. PHPUnit covers the licence gate (`ShippedSetLicencesTest`),
the layout defaults (`LayoutOptionsServiceTest`), the grey emblem list (`SetLogoReachTest`), the
dark variant freshness and the generated reference docs; the golden fixtures are re-recorded with
the set in the seeded corpus.
