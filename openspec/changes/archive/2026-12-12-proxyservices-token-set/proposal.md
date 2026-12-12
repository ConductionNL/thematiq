---
kind: code
---

## Why

Proxy Services B.V. (proxy.nl, Rotterdam) runs Managed Nextcloud on the Proxy Platform and is a
Nextcloud partner. The Conduction and Proxy environments and the client portal Mijn Proxy run on
Nextcloud with thematiq, and they should look like proxy.nl: white with black type, one orange,
square buttons and Poppins. Thematiq has no Proxy set, so those environments can only pick a stock
or unrelated set.

The look is drawn and measured in ConductionNL/design-system, set `screens-src/proxyservices/`: the
token record `tokens/proxyservices.css`, the AA table in `tokens/README.md`, the traced logo files
and the boards. proxy.nl serves its logo only as a PNG; the design-system set traced it to SVG.
Ruben van der Linde confirmed on 12 December 2026 that the full brand, logo included, may be used.

## What Changes

- **Token set `proxyservices`** (`css/tokens/proxyservices.css`, generated dark variant,
  `token-sets.json` entry, logos, reference page). Proxy black #1e1e1e is the action colour (hover
  Proxy night #0e2431): links, headings, Nextcloud's primary buttons, the rail of the selected
  entry and the focus. Proxy orange #fa3200 is the signal: the count badge, the flame line and the
  primary button of the component library, always with black #000000 on it (5.52:1). White on
  orange fails (3.80:1). As text the orange is #b82500. The proxy.nl greys, the ground #f5f5f5,
  square corners, Poppins.
- **Layout defaults** in the entry's `layout` block: the light workplace (a white bar with the
  flame and the app name), the flame line (72px orange, then black) along the bottom of the bar
  and on the login card, a 264px navigation and the rail selected entry.
- **Logos**: the traced wordmark in black with the orange flame (light, for the white bar and the
  login card), the same wordmark in white (dark), the flame as favicon and the grey flame as the
  login watermark.
- **Restricted licence**: the name, wordmark and flame are Proxy Services' (`proxyservices.LICENSE.md`).
  The set is refused until an administrator confirms the licence.
- **Poppins** (SIL OFL 1.1) is self-hosted in 400, 500 and 600, the typeface proxy.nl serves itself.

Nothing here is specific to Proxy in code: the set is configuration on the existing vocabulary,
layout options and licence gate.

**Out of scope:** the bar's own build of the boards (written pins, the create button, the bell
count, as zuidwaard's override draws them), the website and portal themselves, and an app menu for
the set.
