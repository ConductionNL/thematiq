# Design: the logo in the workplace brand block

## CSS only, no new markup
Both brand blocks already exist (js/header-brand.js and nextcloud-vue's CnBrandBar). The wordmark
is drawn as a `::before` pseudo-element of the brand link, so no app has to change and no library
release is needed. Its background has two layers: the theming header logo, sized `contain` in the
content box (88 by 24), and a 1px by 28px divider in the border colour at the end of the padding
box. `background-origin` per layer keeps the logo from overlapping the divider.

## Why theming's header logo
Nextcloud theming already holds the organisation's logo and publishes it as `--image-logoheader`
on every page. A restricted house style (KVK) cannot ship its logo in the app, so the uploaded logo
is the only source that works for every set. Without an upload the variable falls back to
`--image-logo` and then to Nextcloud's own logo.

## Only with the workplace header
The sheets load only while the light layout and a workplace header style are on: the brand block
is drawn by that header. With the default header the option has no effect.

## The organisation line
The caption already reads Nextcloud's theming name (capabilities `theming.name`). An instance that
wants "Kamer van Koophandel" there sets that name in theming; the set does not overwrite it.
