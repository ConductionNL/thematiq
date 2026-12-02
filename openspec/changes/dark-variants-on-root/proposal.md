---
kind: code
---

## Why

A public portal never gets dark mode. The generated dark variants declare their values on
`body`, while `public-bridge.css` maps the component roles a portal paints from on `:root`
(`--utrecht-document-background-color: var(--nldesign-color-background)`). An alias resolves
where it is declared, so on `:root` every role keeps its light value and the portal stays light
whatever the visitor prefers. Measured on the Zuiddrecht example site on 30 November 2026: 25
text nodes below AA as shipped, 13 once the block applies on `:root`, all of them pairs inside
the generated palette: the hero type on the darkened hero ground, the primary's text on the
primary hover, and the footer text on the bottom band the bridge darkens toward black.

## What changes

- **Both dark blocks also apply on `:root`**, under the same condition as on `body`: the system
  preference when the page carries no explicit theme choice, and Nextcloud's explicit dark theme.
  Nextcloud puts the choice on `body`, so `:root` reads it through `:has()`, wrapped in the
  forgiving `:is()` so a browser without `:has()` keeps the `body` scope it has today.
- **Three more pairs in the repair loop**: the hero type against the hero ground a set names
  (falling back to the primary, as before), the footer text against the footer's bottom band
  (the footer ground mixed 80% with black, as `public-bridge.css` paints it), and the primary's
  hover fill under the primary's text (the fill is repaired, the text stays).
- `GENERATOR_VERSION` 10; every generated file regenerated. The two hand-written files
  (`conduction-new`, `hoog-contrast`) get the `:root` scopes by hand and keep their values.

## Capabilities

### Modified capabilities
- `dark-mode`: the scope selectors and the verification pairs.

## Impact
- `lib/Service/DarkPaletteService.php`, `css/tokens/dark/*.css`
- `tests/Unit/Service/DarkPaletteServiceTest.php`
- `docs/features/public-portals-as-consumers.md`
