---
kind: code
---

## Why

The brand block at the start of the workplace top bar draws the set's square emblem, the
organisation and the app's name. A set without an emblem (one whose logos come from Nextcloud
theming, because its house style may not be shipped) draws text only, and Nextcloud's own header
logo is hidden by the workplace header, so the bar carries no logo at all. Many house styles want
their full logo (the wordmark) at the start of the bar, as a site header draws it: the kvk/Header
board puts the 88 by 24 wordmark first, a divider, then the organisation over the app's name.

## What changes

- **A ninth layout option, `workplace_bar_logo`** (`emblem`, `wordmark` or `none`), stored, saved
  and audited with the others, shown on the admin page and in the Layout panel, carried in the
  configuration bundle (`config.layoutOptions.workplaceBarLogo`), and following the set's `layout`
  block while the administrator leaves it empty. A set that names nothing keeps `emblem`, the
  current behaviour.
- **`css/header-bar-logo-wordmark.css`**: while the workplace header is on, the brand block
  (thematiq's own `.thematiq-brand` and the library's `.cn-brand-bar__brand`) hides its emblem and
  draws Nextcloud theming's header logo (`--image-logoheader`, falling back to `--image-logo`)
  first, at most 88 by 24 pixels and never cropped, followed by a 28px divider; the organisation
  (Nextcloud's theming name) and the app's name follow. The block grows past 237px when the text
  needs it.
- **`css/header-bar-logo-none.css`**: the block hides its emblem and keeps the text.

Generic: any set may name `"workplace_bar_logo": "wordmark"`; the logo is whatever the
administrator uploaded to Nextcloud theming. Nothing in it is named after a set.

## Capabilities

### Modified capabilities
- `workplace-header-brand`: which logo the brand block draws is a layout option.

## Impact
- `lib/Service/LayoutOptionValues.php`, `lib/Service/LayoutOptionsService.php`,
  `lib/Service/LayoutStylesheets.php`, `lib/Controller/LayoutController.php`, `lib/Settings/Admin.php`
- `templates/settings/admin.php`, `js/admin.js`, `js/admin-layout-panel.js`
- `css/header-bar-logo-wordmark.css`, `css/header-bar-logo-none.css`, `token-sets.json` (kvk),
  `docs/features/toggles.md`, `l10n/*`
