---
kind: code
---

## Why

Gemeente Baarn wants to style its own Nextcloud in its own house style. Baarn publishes no
NL Design System token package, so thematiq has nothing to offer it but the stock set. The house
style is on baarn.nl: one blue, the gold of the arms, square corners, Calibri.

## What Changes

- **Token set `baarn`** (`css/tokens/baarn.css`, generated dark variant, `token-sets.json`
  entry, reference page). Read from the computed custom properties of baarn.nl on
  30 November 2026. Blue #1A7ABF for actions, a deeper #176BA8 for text-size blue where the
  site's own blue misses AA, gold #E0AD10 as the accent with ink on it, never white. Every corner
  is 0 like the site; only a pill stays round.
- **Layout defaults** in the entry's `layout` block: the light workplace, the brand stripe (gold
  under the logo, blue for the rest, 4px) and the soft selected entry. An administrator's own
  choice wins, as for every set with a `layout` block.
- **`css/token-overrides/baarn.css`**: the dark page, the dark workspace below the cards, and one
  selected-entry label that reads on both the Nextcloud 32/33 solid fill and the 34+ dark wash.
- **Restricted licence**: the house style belongs to Gemeente Baarn (`baarn.LICENSE.md`); the set
  is refused until an administrator confirms the licence, like every municipal set. No logo is
  shipped: an administrator uploads it.
- **Carlito**, the metric-compatible open stand-in for Calibri (SIL OFL 1.1), is self-hosted, so
  the measure is the same where Calibri is not installed.

Nothing here is specific to Baarn in code: the set is configuration on the existing vocabulary,
layout options and licence gate.

**Out of scope:** the Baarn logo and arms (not redistributable, uploaded per instance).
