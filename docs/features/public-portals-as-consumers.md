---
sidebar_position: 16
---

# Public portals as consumers

These docs describe theming **the Nextcloud UI** — the interface an authenticated
user sees. There is a second consumer, and it behaves differently in ways that
have already caused real defects: a **public portal**, rendered by
[portaliq](https://github.com/ConductionNL/portaliq) for anonymous visitors on a
government website, with no Nextcloud chrome and no session.

A portal reads four things from this app. What follows is what each one has to
survive on that surface.

## 1. The token-set catalogue

A portal resolves its `theme` against `token-sets.json`, **read from disk** —
not through `/api/token-sets`.

That endpoint is `#[NoAdminRequired]` and deliberately not `#[PublicPage]`; its
own docblock records that exposing admin-uploaded custom sets to anonymous
traffic would be an information-disclosure surface with no consumer need. A
public renderer serving anonymous visitors must not become that consumer, so it
reads the same file the endpoint reads.

**A set present on disk but absent from the catalogue is not adoptable**, and a
theme that does not resolve renders the portal **unstyled** rather than falling
back. A municipality quietly wearing another municipality's colours renders
perfectly and is invisible to a screenshot.

## 2. The public bridge

A shipped token set is a Layer-3 `--nldesign-*` override list — correct for
theming Nextcloud, and **inert on a portal**, because the page paints from the
vendored `--utrecht-*` / `--tilburg-*` component roles.

Measured with the real `frankendesk` set applied: its violet resolved perfectly
at `--nldesign-color-primary` while `--utrecht-document-color` was unset and the
header painted transparent. The theme loaded and did nothing.

`public-bridge.css` maps one family onto the other and is meant to be linked
**before** the set. Anything a portal needs that has no `--utrecht-*` role has
to travel through that bridge, or it reaches nothing.

Portaliq links it before the resolved set (portaliq `PortalThemeResolver`,
requirement REQ-STB-001 of its `portaliq-cms` spec).

Measured coverage of the listed sets (`token-sets.json`, 70 sets):

| What a set declares | Sets |
| --- | --- |
| the full `--utrecht-*` role layer | 55 |
| only `--nldesign-*` | 13 |
| Den Haag component properties | 27 |
| a case card property | 2 |

### The Den Haag components

Portaliq's mijn-omgeving components use the `@gemeente-denhaag/*` CSS. That CSS
reads `--denhaag-*` and `--nl-data-badge-*` properties, mostly without
fallbacks. The bridge's generated Den Haag section gives every one of them a
value for every set: colours follow the set's `--nldesign-*` layer, geometry is
Den Haag's own. The rules live in `scripts/mapping/denhaag-component-tokens.json`;
`npm run generate:denhaag-bridge` writes the section and
`npm run test:denhaag-bridge` fails when it is stale. A set that declares a Den
Haag property itself keeps it, because the bridge loads first.

## 3. The generated dark variants

A portal links `css/tokens/dark/<id>.css` after the set, when the theme app's
`dark_variants` switch is on (the same switch the Nextcloud UI obeys). Two things
had to change in this app before that was safe.

**An alias resolves where it is DECLARED.** The bridge maps the roles on `:root`
(`--utrecht-document-background-color: var(--nldesign-color-background)`), so a
dark value declared on `body` alone never reaches them: the surfaces stayed white
while the text darkened, down to 1.03:1. Every dark variant now applies on `:root`
as well, under the same condition as on `body`:

```css
@media (prefers-color-scheme: dark) {
	body:not([data-theme-light]):not([data-theme-dark]):not(...),
	:root:is(:not(:has(> body:is([data-theme-light], [data-theme-dark], ...)))) { ... }
}
body[data-theme-dark],
body[data-themes*=dark],
:root:is(:has(> body[data-theme-dark]), :has(> body[data-themes*=dark])) { ... }
```

A portal's body carries no `data-theme-*`, so a visitor who prefers dark gets the
media block. A Nextcloud user who chose light keeps light on `:root` too.

**The bands a portal paints are in the repair loop.** Measured on the Zuiddrecht
example site on 30 November 2026, 13 text nodes stayed below AA with the scope
fixed, all pairs of the generated palette. The generator now checks them:

| pair | before (v9) | after (v10) |
| --- | --- | --- |
| hero type on the hero ground the set names | #111 on #13202e, 1.15:1 | #e2e3e4, 12.83:1 |
| the primary's text on the primary hover | #111 on #234a78, 2.09:1 | hover #4f88cc, 5.15:1 |
| footer text on the footer's bottom band | #2e2e2e on #6685aa, 3.56:1 | #000, 5.50:1 |

Over every shipped set these pairs went from 76 of 93 below AA (worst 1.02:1) to
none (worst 4.51:1).

## 4. Fonts, and what is NOT a font problem

`FontController::css()` is `#[PublicPage]`, so a portal links it directly for
**administrator-uploaded** faces. That works and needs nothing further.

It does **not** replace a consumer's own re-declaration of the vendored design
system's faces. Those captured stylesheets carry root-relative `url()`s that
resolve against the origin — measured from a consumer's path: four requests,
four 404s, `document.fonts` reporting `Roboto 400/500/700 error`, and the whole
portal drawn in Arial. That is a base-URL problem, not a font-management one.

## 5. Shared theme configuration

`NlDesignThemeShareableConfigType` and `CustomTokenSetValidator` are consumed
together, through this app rather than beside it. A theme shared through
OpenRegister is imported here as a custom set; portaliq reads the custom sets
(`CustomTokenSetService::list()`, uploads and imports alike) and offers them in
its house style widget next to the shipped sets. This app stays the one place a
set is made, edited and shared.

A portal links a custom set only when its file passes the validator
(`hasDisallowedSelector` and `validateDeclarations` over every declaration);
without the validator nothing custom is linked. When a set the portal uses is
withdrawn, the portal shows without a house style and its widget says this app
no longer offers the set, so the operator is told rather than the visitors
finding out. The adoption check also asks `ContrastService` for the set's
verdict and refuses a failing set until the administrator confirms it.

Every declaration goes through `CustomTokenSetValidator` before it can be
stored, and a `null` return is treated as a **hard refusal** rather than as
"nothing to adopt" — the two are indistinguishable to a caller that only checks
whether the accepted list is empty.

## What a portal adds that this app cannot know

Two things, and they belong on the consumer's side:

- **Which portal is being served** — resolved by host, then by explicit slug.
- **Which of its own surfaces need a token.** A portal's page, cards and bands
  are painted by vendored component CSS with literal colours; until the
  consumer routes each one through `--utrecht-document-*`, a theme can be
  perfect and change nothing. Eight surfaces on that renderer were in exactly
  that state; portaliq routed them through the tokens in November 2026.
