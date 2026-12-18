# Proposal: pin a link tile, and a switch that leaves the open app's pin unmarked

## Why
La Frankendesk's boards Header and AppMenu pin Docs in the top bar and list Docs, Euro-Office, Element,
OpenProject and XWiki as apps. Those parts run next to Nextcloud without a navigation entry, so the apps menu draws
them as link tiles (a grouped app with a local `href`, app-menu-link-tiles), but the pin row could not draw a pin
for one: resolvePin knew only Nextcloud's apps and the external apps.

Ruben decided on 5 December that board Header wins over board AppMenu for the Dossiq entry: the top bar marks no
pin as the open one, also on Dossiq's own pages. The only switch so far, `--thematiq-pin-current-on-named-page`,
acts on pages that name themselves.

## What changes
- js/app-menu.js resolvePin: a key that is neither a navigation entry nor an external app resolves to a grouped app
  with a local `href` (the address rule of link tiles), with its configured title and glyph. Nothing changes for a
  menu without such an app.
- js/app-menu.js: the sheets may set `--thematiq-pin-current: none` on the pin row; then no pin carries
  `aria-current`, on any page. Unset (every set but frankendesk), the open app's pin stays marked.
- css/token-overrides/frankendesk.css sets `--thematiq-pin-current: none`.

## Impact
Generic: any set or administrator can pin a link tile and any set can turn the mark off. Only the frankendesk set
changes on screen. Zuiddrecht, KvK and the other sets keep their current pin mark.
