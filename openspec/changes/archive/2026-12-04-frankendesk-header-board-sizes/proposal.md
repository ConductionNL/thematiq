---
kind: code
---

## Why

compdiff measure `reports/frankendesk/20261204-0636` (boards Header and AppMenu) read the La Frankendesk top bar
against board Header: the emblem 30px high and 18px in (board 36px, 24px in, the image 41 by 36px), the app's name
600 in the text grey (board 700 in the ink `#161616`, `.f-h`), the pinned apps 36px high with the open one on the
light blue (board 40px, the open one bold blue over a 2px blue line, no fill), and in the apps menu the icon ground of
an organisation app on the active tint `#f5f5fe` where the board draws every app that is not open on `#e3e3fd`.

## What changes

`css/token-overrides/frankendesk.css` only, so only the `frankendesk` set changes:

- the emblem (`a.thematiq-brand::before` and `.cn-brand-bar__brand::before`) is 41 by 36px; the bar pads 26px at the
  start, so the emblem stands 24px in;
- the app's name (`.thematiq-brand__name`, `.cn-brand-bar__name`) is 17px 700 in `--frankendesk-workplace-ink`;
- a pinned app is 40px high with square corners; the open one has no fill, `inset 0 -2px 0` in the link colour and
  weight 700;
- an organisation app's icon ground in the apps menu reads `--frankendesk-workplace-soft`.

KvK, Zuiddrecht and every other set do not load this file.
