---
kind: code
---

## Why

The workspace-demo gains a `business` setup: Zuidwaard Installatietechniek B.V., an installation
company (heat pumps, solar panels, maintenance) in Zuiddrecht, the demo town that does not exist.
Its house style is the setup's default, so a demonstration never borrows the house style of a
real company. The set shipped in #2670 and #2671 with its tokens, dark variant, logos and login
copy. What it lacked against the Zuiddrecht set it is modelled on: a capability that says what the
set declares, and a test that computes the WCAG AA claim in its header instead of trusting it.

## What Changes

- **Capability `zuidwaard-token-set`**: the palette (navy for actions, the sun as the accent and
  never a button), the sun line, Nextcloud's radius scale, the layout defaults, the dark
  workspace below the cards, the login logo, Source Sans 3 and the Dutch-first copy.
- **`tests/vitest/zuidwaardTokenSet.spec.js`**: every text pair computed from the files in light
  and in both dark scopes, the seven hue tints included; the header's own figures re-measured;
  the dark variant's hash checked against the light file; the overrides' scope and the login
  logo rule checked selector for selector.

No token, logo or manifest value changes. The set stays unrestricted.

**Out of scope:** the Zuidwaard boards (design-system, set `zuidwaard` on /screens) and the
app example sets (part 4 of WORKSPACE-TYPES.md).
