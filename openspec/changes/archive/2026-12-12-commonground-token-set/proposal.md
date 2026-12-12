---
kind: code
---

## Why

Conduction offers self-hosted Nextcloud workplaces (DAWO) to municipalities and other public
bodies on commonground.nu, "powered by Conduction". Those tenants wear the look of Common Ground,
the programme of the Vereniging van Nederlandse Gemeenten (VNG): two overlapping circles, yellow
and cyan, sharing a navy diamond. Thematiq has no Common Ground set (`vng` is VNG's house style,
not Common Ground), so a commonground.nu tenant can only pick a stock or unrelated set.

The look is drawn and measured in ConductionNL/design-system, set `screens-src/commonground/`
(PR #1493, merged 12 December 2026): the token record `tokens/commonground.css`, the AA table
in `tokens/README.md`, the logo files, and the `commonground` entry of
`preview/screens/design-systems.json`. Ruben van der Linde confirmed on 12 December 2026 that
VNG's full brand, logo included, may be used for commonground.nu.

## What Changes

- **Token set `commonground`** (`css/tokens/commonground.css`, generated dark variant,
  `token-sets.json` entry, logos, reference page). Navy #143462 is the one action colour (hover
  #1B4D97), the top bar and the selected navigation rail. Yellow #F6AD00 is a fill only, the
  accent, always with navy on it. Cyan #00A1E5 is a fill only; as text and links it is #006B99.
  Ink #262D30, the light blue band #EBF8FD, the cream #FFEFCD, 6px corners, Nunito Sans.
- **Layout defaults** in the entry's `layout` block: the Common Ground seam (a yellow half and a
  cyan half, 4px) along the top of the navy bar and the login card, a 264px navigation and the
  rail selected entry. The top bar stays Nextcloud's own bar, painted navy; the light workplace
  bar is not used, because it is drawn for a white bar.
- **Logos**: the white-wordmark logo for the navy bar (light and dark), the navy-wordmark logo for
  the white login card, the emblem as favicon and the grey emblem as the login watermark, from the
  design-system set.
- **Restricted licence**: the name, logo and house style are VNG's (`commonground.LICENSE.md`).
  The set is refused until an administrator confirms the licence, like `vng`.
- **Nunito Sans** (SIL OFL 1.1) is self-hosted in 400, 600, 700 and 800. commonground.nl serves
  Rijksoverheid Sans, which is licensed to the Rijksoverheid and is not shipped.

Nothing here is specific to Common Ground in code: the set is configuration on the existing
vocabulary, layout options and licence gate.

**Out of scope:** the light workplace bar in navy (it needs its own bar sheet), the commonground.nu
website and portal themselves, and an app menu for the set.
