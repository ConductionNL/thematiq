---
sidebar_position: 27
---

# La Suite design stack

Run Nextcloud next to the French La Suite numérique apps without a visible seam. The La Suite stack gives Nextcloud the type ramp, palette, radii and surfaces of Docs, Meet and Chat. That matters in sovereign-workplace bundles where Nextcloud sits among those apps.

## Pick a La Suite set

Three token sets use this stack:

| Token set | Id | What it is |
|---|---|---|
| La Suite numérique | `lasuite` | The violet brand that La Suite apps deploy |
| La Frankendesk | `frankendesk` | A workplace on `lasuite`, drawn as the La Frankendesk boards |
| Cunningham (blue base) | `cunningham` | The published blue base of the Cunningham design system |

Pick one in **Design token set** in the Thematiq admin settings, or from the command line:

```bash
occ thematiq:theme:set lasuite
```

## La Frankendesk: the workplace of the boards

La Frankendesk keeps every `lasuite` colour and draws Nextcloud as the La Frankendesk boards on Conduction's screens site do. Its `layout` block in `token-sets.json` turns on the light workplace with the `hairline` top bar, a 264px navigation and the soft selected row. You can still change each of these in **Layout** (see [Toggles](./toggles.md)).

- **Login page.** A white card of 440px with a 1px line, 4px corners and a light shadow, the logo above it and the mark as a faint watermark. A dashed violet seam runs along the top of the card and forms the "or" divider. Single sign-on comes first: the button says "Sign in with your account" with "Via Keycloak" under it, and the password form follows with an outlined button. The six parts of the workplace sit under the card as small tiles.
- **Workplace.** A grey ground (#f4f4f8) with flat white cards and hairlines, no shadow and no coloured bar on a widget. Navigation rows have 4px corners and grey count blocks, with the seam above the foot.
- **Dark mode.** The page turns #1c1c24, the card #24242e and the fields #2d2d39. Links, the seam and the focus ring turn light violet (#b4b1f7), and the sign-in button stays violet with white words. The login page shows the white logo.

Every word on the login card follows the language of the browser or of your account, in Dutch and English. The colours sit in `css/token-overrides/frankendesk.css`; `tests/vitest/frankendeskWorkplace.spec.js` measures every text pair against WCAG AA.

### The illustration on the page ground

Every signed-in page draws the Europe open source illustration (a baguette, a cheese and a pretzel peeking over a laptop with an EU flag sticker) bottom right on the grey ground, tone on tone, behind every card. It is the `page_watermark` layout option switched on in the set's `layout` block; the image, size, place and opacity are the `--thematiq-page-watermark-*` tokens in `css/token-overrides/frankendesk.css`. The light scheme draws `img/illustrations/europe_opensource-tone.svg` at 40%, the dark scheme `europe_opensource-tone-dark.svg` at 50%, and print leaves it out. Switch **Layout > Page watermark** off to hide it.

Illustration: MijnBureau (Ministerie van BZK), EUPL-1.2. The picture is MijnBureau's own; Conduction vectorised it from the published PNG. `img/illustrations/SOURCE.md` has the source, the commit and the method, and `img/illustrations/europe_opensource.svg` is the full-colour version.

## Where the tokens come from

The defaults layer is generated from the Cunningham token package, `@openfun/cunningham-tokens`, under the MIT licence. It holds every Cunningham token as a `--lasuite--*` custom property. A bridge maps them onto the `--nldesign-*` names the rest of Thematiq reads, so the token editor, contrast checks and dark mode work as for any other set.

The token reference for each set is in the [La Suite reference](../reference/token-sets/lasuite.md) and the [Cunningham reference](../reference/token-sets/cunningham.md).

## Fonts: Inter by default, Marianne only for the French State

La Suite apps set their font stack as Marianne first, then Inter. Thematiq self-hosts Inter, under the SIL Open Font License, and uses it by default.

Marianne is the official typeface of the French State. It is bundled, self-hosted, under the Etalab Open Licence 2.0, taken from the `@gouvfr/dsfr` package. Its use is reserved for French State administrations. So it is off by default, and the browser fetches no Marianne file until you switch it on.

To switch it on, select a La Suite set. Then tick **Our organisation is a French State agency (administration de l'État)**. Ticking it is your statement that your organisation is eligible. Only do so when that is true.

The terms are in `MARIANNE-LICENCE.md` and `AGREEMENT-MARIANNE.md` in the app.

## Icons

The `lasuite` design system declares the French government DSFR icon pack. The admin settings show the active pack under **Active icon pack**. See [icons](../reference/icons.md) for how apps use it.

Next, compare the result against a La Suite app open in a second tab.
