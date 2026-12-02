---
kind: code
---

## Why

The v2 "tricolore" La Frankendesk boards (design-system main #1307, Header, Sidebar, AppMenu, SignIn, SignInDark)
draw the chrome in the French-flag palette: a 4px tricolore band over a 64px white bar, the current navigation entry
as a light bleu tint with a straight 2px rail, square controls, filled fields with a 2px underline, one 2px focus
ring, a rouge notification count. thematiq's frankendesk workplace layer still draws v1 (violet, dashed seams, 4px
corners, a double focus ring), and no layout option draws a rail entry.

## What changes

- **Generic**: `navigation_active_style` accepts `rail` (css/navigation-active-rail.css): the primary's light tint,
  an inset 2px rail in the primary on the leading edge, the primary as a bold label, square. Tokens only, so the dark
  variant derives it. Default stays `default`; only a set or an administrator that names `rail` loads the sheet.
  Admin select gains "Light tint with a rail".
- **frankendesk set** (token-sets.json): `navigation_active_style: rail`.
- **css/token-overrides/frankendesk.css** (set-scoped): the workplace palette in v2 light and dark values; a
  `--frankendesk-workplace-seam-image` tricolore (bleu | line grey | rouge; dark #8585f6 | #3a3a3a | #f95c5e) on the
  bar's top edge (bar 68px, row centred under the band), the login card's top edge, the sidebar foot and the apps
  menu's systems group; the "or" divider a 1px hairline; every 4px corner square; filled fields with a 2px underline
  (48px on sign-in, 40px in the bar); one 2px #0a76f6 focus ring with a 2px gap; the avatar and app-menu icon grounds
  on the bleu tint #e3e3fd; the open pin bleu bold with a 2px underline; the bell count rouge with white bold figures;
  the dark primary button #8585f6 with #000091 words; Public Sans as the La Suite face; 600 weights become 700.
- **Logos**: v2 emblem (header, 41x36), wordmark (sign-in), white wordmark (dark), grey emblem (watermark) from
  design-system screens-src/frankendesk/logos.

The band is drawn in the set's layer, not through `brand_stripe`: the stripe's three sheets would put the Mail page
over the layout budget (tests/vitest/layoutBudget.spec.js). kvk and zuiddrecht load none of this.
