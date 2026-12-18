---
kind: code
---

## Why

The La Frankendesk Header board shows the organisation under the logo ("Joint Office for Shared Workplaces"),
while the brand name ("La Frankendesk") stays the theming name: it names the browser tab, the login title and
the e-mails. The brand block's caption only reads the theming name, so the live bar says "La Frankendesk" twice
(logo and caption). compdiff flags the caption text on board frankendesk-Header.

## What changes

- **`js/header-brand.js`**: the caption shows Nextcloud theming's slogan instead of its name when the sheets set
  `--thematiq-brand-caption: slogan` on the brand host and theming has a slogan. Otherwise nothing changes.
- **`css/token-overrides/frankendesk.css`**: the `frankendesk` set asks for the slogan.
- ConductionNL/frankendesk sets the slogan in its seed (`occ theming:config slogan`).

Generic: any set whose organisation differs from its brand name can opt in with the one custom property. The
default (no property, or no slogan) is today's caption.
