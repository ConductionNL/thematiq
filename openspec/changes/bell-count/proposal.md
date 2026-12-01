---
kind: code
---

## Why

Board kvk/Header draws the bell with an 18px orange badge that carries the number of unread
notifications ("3"). Nextcloud's notifications app draws only a dot, so compdiff kvk-Header reports
`icon button Meldingen` badge count -> absent although kvk-demo seeds three unread notifications.

## What changes

- Generic: js/header-bell.js (loaded with the workplace header's scripts). A set that sets the custom
  property `--thematiq-bell-count: 1` gets the number of the signed-in person's unread notifications
  (the notifications OCS API, the person's own data, asked only while the bell shows its dot and again
  whenever the dot comes or goes) written on the bell's button as `data-thematiq-bell-count` ("99+" above 99).
  Without the property the script asks nothing and every set keeps the plain dot (default unchanged).
- KVK (css/token-overrides/kvk.css): sets the property and draws the number in its 18px badge:
  `content: attr(data-thematiq-bell-count)`, at least 18px wide, 5px side padding, 11px 700, the set's
  badge text colour (#343434 on orange).

Zuiddrecht, frankendesk and every other set: untouched (no set but kvk names the property).
