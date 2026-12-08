# Design: the calm Rijkshuisstijl

## Where the values live

`css/tokens/rijkshuisstijl.css` is generated (TokenSetConverterService, add-only re-conversion) and
`css/tokens/dark/rijkshuisstijl.css` is generated from it (DarkPaletteService). Neither takes hand
edits. The set's own layer, `css/token-overrides/rijkshuisstijl.css`, loads after the light file and
before the dark file (TokenSetLayers::tokenLayers), so a light value set there wins over the
generated light file, and a dark value set there must start its selector with `:root` to outrank the
generated dark file, which uses the same two scopes without it (the zuiddrecht and kvk overrides do
the same).

## The values

Every value is a step of the set's own ramps, referenced by name in the light (`var(--rijkshuisstijl-
color-cool-grey-300)`) and as literals with the step in a comment in the dark, where the generated
file also writes literals. The evidence per role is in `docs/reference/token-set-notes/rijkshuisstijl.md`:
rijksoverheid.nl's CSS (`--gray-300` hairlines, `--gray-500` field edges, `--gray-600` captions,
`--red: #d52b1e`, square buttons and fields, a 40px ribbon twice as high), MijnOverheid (2px cards,
hemelblauw 2px header line, a 28 by 44 ribbon) and MijnBureau (cool-grey-300 card edges with a
lintblauw top line, cool-grey-100 ground, dark theme on cool-grey-900/800/200/400).

## What is not changed

The primary, its text, the links, the text colour, success, warning, focus, the header and the type
scale stay with the generated file. The dark primary (`#9bc2ed`) and primary wash stay generated.

## Contrast

Light: secondary text 7.6:1 on white and 6.9:1 on the cool-grey-100 ground; error 5.0:1; lintblauw on
its wash 7.9:1; the field edge 4.8:1. Dark on `#191c1f`: secondary text 6.7:1, error 6.3:1, the field
edge 3.6:1 (a control edge needs 3:1), hairlines 1.65:1 by design (a hairline, not text).

## Verification

`tests/vitest/rijkshuisstijlTokenSet.spec.js` reads the two files a page loads, resolves the `var()`
references against the set's ramp, and checks the roles, the lint, the corners, the ramp membership of
every colour, AA in the light and in both dark scopes, and that the note exists. stylelint on the
override, eslint on the test.
