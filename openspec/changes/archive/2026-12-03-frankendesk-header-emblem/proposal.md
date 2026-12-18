---
kind: code
---

## Why

Ruben (2 Dec 2026, screenshot of the live La Frankendesk header): the logo in the top bar must be the emblem
only, without the "La Frankendesk" wordmark beside it, and the small line above the app's name must read
"La Frankendesk" instead of the slogan "Joint Office for Shared Workplaces".

## What changes

- **`css/token-overrides/frankendesk.css`**: thematiq's own brand block (`a.thematiq-brand::before`, drawn by the
  hairline bar) and the library's brand bar (`.cn-brand-bar__brand::before`) draw `--nldesign-emblem-url`
  (the set's shipped `img/logos/frankendesk-emblem.svg`) 33 by 30px, falling back to the logo when no emblem
  is published. The `--thematiq-brand-caption: slogan` switch is removed, so the caption shows the theming
  name, as on every other set (and as the apps' brand bars already declare with `@theming.name`).
- A vitest pins the rules.

Generic: nothing changes in shared CSS or nextcloud-vue. The hairline bar's default (logo with wordmark) and the
`--thematiq-brand-caption` option stay as they are; only the `frankendesk` set loads this override, so kvk,
zuiddrecht and every other set are unchanged.
