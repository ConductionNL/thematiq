# Proposal: a page watermark behind the content

## Why

Item 10 of the KvK demo (Ruben, 1 Dec 2026): the subtle KVK watermark that the SignIn board draws in
the login panel (large letters in a very light petrol, bottom right, cropped by the window edge)
appears on every page, not only on the login page. Thematiq has a login watermark only.

## What changes

Generic (nothing named after a set):
- A new layout option `page_watermark` (`1` | `0`, default `0`), declared by a token set in its
  `layout` block or stored by an administrator, resolved like the other newer options.
- While it resolves to on, the page loads one more conditional stylesheet, `css/page-watermark.css`,
  in either layout. Off loads nothing, so every set that says nothing draws exactly as before.
- The sheet draws one decorative mark per signed-in page, fixed to the window, inside Nextcloud's
  content panel (`#app-content-vue`, or the content root on a page without one): over the panel's
  ground, under everything in it, so cards, widgets and rows keep their own background. The sidebar,
  navigation and top bar are outside the panel.
- What it draws is set by tokens: `--thematiq-page-watermark-image` (an image) or `-text` (a short
  text), `-width`, `-height`, `-inset-x`, `-inset-y`, `-position`, `-opacity` (0.06), `-color`,
  `-font-size`, `-opacity-dark` (0, hidden in a dark theme). Hidden on paper. No text for assistive
  technology.

KVK configuration:
- `token-sets.json` kvk `layout.page_watermark: "1"`.
- `css/token-overrides/kvk.css`: the theming logo (the image the login panel's watermark uses) as a
  520px square at 6%, 140px past the end edge and 120px past the bottom, as the SignIn board.

## Not in scope

- An admin panel field for the option: it is set by the token set; the stored value follows the set.
- The faint light-blue ground of the login panel: the page ground stays as it is.

## Decisions to confirm

- The image is the theming logo, not a shipped KVK file (thematiq does not ship KVK's logo).
- Dark mode hides the mark (opacity 0) unless a set names `--thematiq-page-watermark-opacity-dark`.
- The mark paints over the content panel's white ground, so list pages show it too; a page that
  covers its whole panel with cards shows it only between them.
