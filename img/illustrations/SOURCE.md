# Europe open source: the baguette, the cheese and the pretzel

Illustration: MijnBureau (Ministerie van BZK), EUPL-1.2.

| | |
|---|---|
| Original | `europe_opensource.png`, 600 x 600 px, the file as published |
| Source | https://github.com/MinBZK/mijn-bureau-infra, `docs/static/img/logos/europe_opensource.png` |
| Published at | https://minbzk.github.io/mijn-bureau-infra/img/logos/europe_opensource.png |
| Added there | commit cf83b3b, 11 June 2026 |
| Licence | EUPL-1.2 (the repository licence) |
| Copyright | Ministerie van Binnenlandse Zaken en Koninkrijksrelaties (MijnBureau) |

No SVG or larger original exists in that repository, so the vectors here were made by Conduction from the 600 px PNG. Vectorised by Conduction from the 600px PNG. The characters are the picture's own: nothing was redrawn.

## How the SVGs were made

1. The PNG was scaled 4x (Lanczos) and every pixel snapped to the picture's own 22 flat colours.
2. The white sticker border was separated from the drawing by connectivity, so it is its own path (`#sticker`) and the tone variants can leave it out.
3. Both were traced with vtracer 1.0 (spline mode, palette locked, speckle 24, corner 60, length 6), the paths scaled back to a 600 x 600 viewBox and minified with svgo at one decimal.
4. The EU flag sticker is drawn geometrically from the traced position (centre, size, 15.4 degree tilt) with twelve real five-point stars, because the trace blurred the stars.
5. Verified by rendering at 600 and 2400 px next to the PNG (mean colour difference 3.5 of 255 over a grey ground; faces, cheese holes and salt checked by eye).

## Files

| File | Use |
|---|---|
| `europe_opensource.svg` | full colour, with the white sticker outline |
| `europe_opensource-tone.svg` | tone on tone for a light grey ground: gray-100 `#e2e2ea`, gray-150 `#d3d4e0`, gray-200 `#c5c6d5`, no sticker outline |
| `europe_opensource-tone-dark.svg` | tone on tone for a dark ground: gray-850 `#25252f`, gray-800 `#2f303d`, gray-750 `#3a3a4c`, no sticker outline |

The grey steps are the Cunningham white-label greys the La Frankendesk set is built on.
