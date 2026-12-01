---
kind: code
---

## Why

The brand stripe can only run along the bottom edge of the top bar. Some house styles draw their
colour band along the top of the site header instead: kvk.nl puts an 8px magenta-to-orange band
above its white header, and the kvk/Kop board draws it 6px high above the bar. A set has no way to
ask for that, so the KVK workplace either draws the band in the wrong place or not at all.

## What changes

- **An eighth layout option, `brand_stripe_edge`** (`bottom` or `top`), stored, saved and audited
  with the others, shown on the admin page and in the Layout panel, carried in the configuration
  bundle (`config.layoutOptions.brandStripeEdge`), and following the set's `layout` block while the
  administrator leaves it empty. A set that names nothing keeps the bottom edge.
- **`css/brand-stripe-top.css`**, loaded after `css/brand-stripe.css` only while the stripe is on
  and the edge resolves to `top`: it moves the top bar's copy of the stripe to the bar's top edge.
  The stripe stays inside the bar, so nothing below it moves. The login card's copy already runs
  along the card's top edge and is untouched.

Generic: any set may name `"brand_stripe_edge": "top"`. Nothing in it is named after a set.

## Capabilities

### Modified capabilities
- `brand-stripe`: which edge of the top bar the stripe runs along is a layout option.

## Impact
- `lib/Service/LayoutOptionValues.php`, `lib/Service/LayoutOptionsService.php`,
  `lib/Service/LayoutStylesheets.php`, `lib/Controller/LayoutController.php`, `lib/Settings/Admin.php`
- `templates/settings/admin.php`, `js/admin.js`, `js/admin-layout-panel.js`, `js/admin-token-set-panel.js`
- `css/brand-stripe-top.css`, `docs/features/toggles.md`, `l10n/*`
