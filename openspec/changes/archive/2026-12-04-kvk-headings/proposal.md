---
kind: code
---

## Why

Ruben, 1 December 2026: the KvK demo must match its boards. Every kvk board draws its headings in
the heading face, Ciutadella, in petrol `#00526e`. Measured on the demo (compare-report, 1 Dec
06:30 UTC): headings were Roboto in the text colour `#343434` (kvk/DqWorkQueue title "Alle zaken",
Roboto 28px `#343434`; board: Ciutadella 32px `#00526e`). The KVK set declares
`--kvk-basis-heading-font-family` (Ciutadella, Roboto, sans-serif), `-color` and `-font-weight`,
but nothing maps them onto the generic heading tokens, so the NL Design defaults (body face, text
colour) won.

## What changes

- **`css/token-overrides/kvk.css`** maps the set's heading tokens onto the generic
  `--nldesign-component-heading-font-family`, `-font-weight` and `-color`, which the design
  system's typeface rule and the heading scope already read; the per-level colours derive from it.
- In the dark the generated dark file sets the heading colours to its body grey, so the override
  redeclares them as the set's own dark heading colour (light petrol) in the same two dark scopes.
- The list page title in the board look is 32px in the heading face and colour (kvk/DqWorkQueue).
- A vitest pins the block.

Ciutadella is licensed and not shipped. The stack names it first with Roboto behind it, the way
thematiq treats licensed faces: an admin who has the licence uploads the files under the family
name "Ciutadella" (custom fonts) and the headings use it; without it they render in Roboto.

Generic: nothing is added to shared CSS. Zuiddrecht and the other sets load their own override
file, so their headings do not move.

## Not in this change

- Corner radii (lane TQ).
- The launchpad greeting (40px, kvk/Dashboard): launchpad's own hero.
- Record headers (30px name): already in the detail-header block of this file.
