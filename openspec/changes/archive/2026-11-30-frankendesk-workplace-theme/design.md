# Design: La Frankendesk wears its boards

## Decisions

1. **One new layout value, the rest set data.** The Header board names a header style ("kopstijl 'hairline'"), so `hairline` is a `header_style` value an administrator can pick for any set. It loads the workplace bar and its own differences on top, so the name and role chip, the brand block and the pins keep working. Everything else the boards draw is specific to this set and lives in `css/token-overrides/frankendesk.css`, the per-set override file that `zuiddrecht` already uses.
2. **Dark values in the override file.** A token file is one flat `:root` block (TokenCssShapeTest), so the SignInDark values cannot live there. They sit in the override file in both dark scopes, starting at `:root` so they outrank the generated dark file that loads after it.
3. **The board's dark field edge is lightened.** #6c6c82 measures 2.66:1 on the #2d2d39 field; a control edge needs 3:1. The set uses #7c7c93 (3.34:1).
4. **The La Suite light tint in the dark.** The bridge pins `--color-primary-element-light` with `!important` and never remaps it for dark. Under the hairline bar that drew the quick-add circle and the avatar as light squares. The set's dark scopes set it to #33316b with #d0cefa text (7.75:1, 6.55:1 on hover).
5. **The card follows one language.** Nextcloud's login bundle can lack a translation the rest of the card has. The copy now carries this app's translation of the three words Nextcloud draws on the card, only for English or where this app has a translation, so a language without one keeps Nextcloud's words.
6. **Parts are data, checked twice.** A part's icon is one SVG path; PHP and the script both accept only path commands and numbers, and the script writes it through `setAttribute('d')` and every label as text.

## What was verified

- Rendered on a local Nextcloud 34.0.6 (sqlite, `php -S`): the login page in Dutch and English, light and dark, with and without an alternative login; Files and the dashboard in light and dark; the Zuiddrecht login page in Dutch, English and German.
