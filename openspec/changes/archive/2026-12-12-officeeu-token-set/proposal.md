---
kind: code
---

## Why

Office EU is the European office suite of EUfforic Europe B.V. (The Hague), built on Nextcloud
Hub, and a partner of Conduction. Its own environment, its customer environments and its client
portal run on Nextcloud with thematiq, and they should look like office.eu: a navy bar, one bright
blue for every action, Montserrat, rounded corners and the yellow EU tag. Thematiq has no Office EU
set, so those environments can only pick a stock or unrelated set.

The look is drawn and measured in ConductionNL/design-system, set `screens-src/officeeu/` (PR
#1490, merged 12 December 2026): the token record `tokens/officeeu.css`, the AA table in
`tokens/README.md`, the logo files (office.eu's own SVGs) and the boards. Ruben van der Linde
confirmed on 12 December 2026 that the full brand, logo included, may be used: Office EU is a
partner.

## What Changes

- **Token set `officeeu`** (`css/tokens/officeeu.css`, generated dark variant, `token-sets.json`
  entry, logos, reference page). Blue #1570EF is the one action colour (hover #175CD3, which is
  also the link), the rail of the selected entry and the focus. Navy #020434 is the bar, the
  headings and the footer. Yellow #FFE600 is the EU tag: the count badge and the end of the tag
  line, always with navy on it. Teal #00979E is never text. Untitled UI greys, the ground #F9F9F9,
  corners 8px on controls and 16px on cards, Montserrat.
- **Layout defaults** in the entry's `layout` block: the tag line (a 4px navy line ending in a
  96px yellow block) along the top of the navy bar and the login card, a 264px navigation and the
  rail selected entry. The top bar stays Nextcloud's own bar, painted navy.
- **Logos**: office.eu's own files. The white wordmark with the yellow tag for the navy bar (light
  and dark), the navy wordmark for the white login card, the tag mark as favicon and the grey mark
  as the login watermark.
- **Restricted licence**: the name, logo and house style are EUfforic Europe's
  (`officeeu.LICENSE.md`). The set is refused until an administrator confirms the licence.
- **Montserrat** (SIL OFL 1.1) is self-hosted in 400, 500, 600 and 700, the typeface office.eu
  serves itself.

Nothing here is specific to Office EU in code: the set is configuration on the existing
vocabulary, layout options and licence gate.

- **Files** follows the boards `screens-src/officeeu/Files*` (design-system#1499) through the set's
  tokens and a Files section in `css/token-overrides/officeeu.css`, scoped to the Files app.

**Out of scope:** the Files parts the notes of #1499 mark as new components or deeper changes (the
product squares by MIME type, the sidebar, the quota card, the Sharing and Versions tabs, the
viewer, `EuResidencyNote`, `ProductChipRow`, `FirstRunCard`, the New-menu entries, the search
facets), the website and portal themselves, and an app menu for the set.
