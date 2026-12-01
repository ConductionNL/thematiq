---
kind: code
---

## Why

Ruben (1 December 2026, KvK lane TQB item 9) decided that thematiq owns the login page and that the
page becomes a grid of widgets: the login form is one fixed cell that is always there, and around it
an administrator places public-safe widgets (news, a notice, links, an image, figures, a feature
block, opening hours). Not launchpad: launchpad widgets read the logged-in user's data through
authenticated endpoints, and on /login nobody is logged in. The page must also work on instances
without launchpad.

`login.aside` (change login-aside, #2428) already draws one fixed panel of figures and a feature
block beside the form. This change generalises that panel into a widget grid and keeps every
existing `aside` working.

## What changes (generic)

- **Layout (9a).** A `login` block may carry `grid`: `{formSide, widgets}`. The form stays a fixed
  cell (the form column of #2428, on the start or the end side); the rest of the page is a grid of
  widgets drawn with `CnWidgetGrid` from `@conduction/nextcloud-vue`, the grid component launchpad
  uses, in its `public` host mode (read-only CSS grid, only widget types registered `public: true`
  mount). No runtime dependency on launchpad. A set with an `aside` and no `grid` gets the grid
  derived from its aside (a figures widget and a feature widget), so existing config keeps working.
  A set with neither loads no grid code at all.
- **Widgets (9b).** Public-safe widget types, registered by thematiq's login bundle with
  `public: true`: `login-text` (markdown with an optional expiry), `login-notice` (a notice or outage
  banner, with an optional window), `login-links` (a links list), `login-image` (an image or
  illustration), `login-figures` (the #2428 figures), `login-feature` (the #2428 feature block) and
  `login-contact` (opening hours and contact). Each reads only its own configured props: no user,
  case or register data, no request that needs a session, no new public endpoint that reads data.
  Every value an administrator enters is text; markdown is rendered into DOM nodes from a fixed set
  of elements, never through `innerHTML`; link addresses must be a web address (`http(s):`), a path on
  the instance, `mailto:` or `tel:`; an image source a web address or a path on the instance. No inline scripts (the page's CSP stays as it is).
- **Admin editor (9c).** In thematiq's admin settings, per token set: place, size and configure the
  widgets on the grid with the same `CnWidgetGrid` in its editable mode (GridStack), as launchpad
  edits its dashboards. Saved through an admin-only endpoint (`#[AuthorizedAdminSetting]`, checked
  on the server) as the administrator's override of the set's `login.grid`.
- **Defaults per set (9d).** A set may ship a default `login.grid` in token-sets.json. kvk ships the
  kvk/SignIn board; zuiddrecht and baarn ship none and keep their current login page unchanged.

## How KVK configures it

`token-sets.json`, kvk `login.grid`: `formSide: "start"`, a `login-figures` widget (the two figures
of #2428, full width of the panel, two cards in a row) and a `login-feature` widget ("Werkplek")
under it. The figures keep the orange bottom line (`--thematiq-login-aside-accent` in kvk.css).

## Out of scope

Widgets that read data (launchpad's), per-user login pages, a public endpoint for widget content.
