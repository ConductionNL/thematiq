---
kind: code
---

# The Theming admin page in tabs

## Why

Ruben decided on 29 November 2026 that every Conduction app's admin settings page uses tabs the way
launchpad does: an underline strip, the open tab in the URL fragment, one tab per group of sections.
Thematiq's page listed every card one under the other, Nextcloud's own name, colour and logo form
first, so an administrator scrolled past everything to reach the layout cards.

## What changes

- **Four tabs under the page header.** General (`#general`: the thematiq heading, the version card,
  the active token set, the token sets table, the preview and the token editor), Name, colour and
  logo (`#nextcloud`: Nextcloud's own theming form), Layout and dark variant (`#appearance`: the
  Layout, Website: lettering and Dark variant cards) and More settings (`#more`: the links to the
  pages without a card of their own).
- **The fragment is the tab.** A fragment opens its tab, reload and the back button keep it, and
  without one General opens. A panel's hash (`#layout`, `#fonts`) still opens that panel over the
  tabs, and closing it lands on the tab that links to it.
- **Every setting stays.** No card, option or panel is removed or changes its behaviour; the
  Preview leaves the fragment alone until a component is chosen.
- **No buildiq square** on the admin page, as on every admin settings page.

## Not in this change

- Moving thematiq's page onto nextcloud-vue's CnAdminSettingsShell: thematiq's admin page is
  server-rendered and has no Vue bundle; the strip draws the same underline tabs in its own CSS.
