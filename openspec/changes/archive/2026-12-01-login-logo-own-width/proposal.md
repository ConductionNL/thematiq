---
kind: code
---

## Why

On the light workplace login the logo above the card took its width from the guest header
(`width: 100%`, at most 320px). Nextcloud centres the guest column with flex, so the header is
sized to its content, and the logo box (which has no content) collapsed: measured 0px wide in a
flex-centred guest column, and a small square-ish box when the header had some width. A wordmark
(the KvK demo uploads one) then showed cropped to a square or not at all. The boards draw the
wordmark at its own proportions above the card.

A guest page's card (`.body-login-container`) kept Nextcloud's large container radius (16px)
while the login card already follows the set's `--nldesign-component-login-box-border-radius`
(kvk: 8px, as its boards).

## What changes

- The guest header stretches across the column (`align-self: stretch; width: 100%`).
- The login logo box has its own width, `min(var(--thematiq-login-logo-width, 320px), 100vw - 32px)`,
  56px high, `contain`: a wordmark shows whole at its proportions, an emblem stays centred.
- A guest page's card reads the set's login card radius, falling back to the container radius.

Generic: no set is named; the kvk set already pins its login card radius to 8px.

## Capabilities

### Modified capabilities
- `workplace-layout`: the login logo has its own width; guest cards follow the login card radius.

## Impact
- `css/workplace-login.css`, `tests/vitest/workplaceLayout.spec.js`
