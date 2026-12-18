# conduction-new: the notifications panel

## Why
Nextcloud 34 shows tall white cards under the bell: time, a big X, a square app icon, a subject, a body line repeating the subject and a large "Openen" button. The design-system boards conduction/Notifications* (PR #1510, merged 14 Dec 2026) draw one compact 408px panel instead.

## What changes
- css/token-overrides/conduction-new.css: 408px panel with hairline, 10px radius, hex pointer and enter motion; compact grid rows; 36 by 41 cobalt hex app icons with the glyph as a white image; the repeating message line hidden and the whole row the link; the dismiss cross in place of the time on hover or focus; mono time; cobalt-100 hover; the secondary inline action; one inset focus ring; the empty state; the phone sheet; no motion under reduced motion.
- tests/vitest/conductionNewNotifications.spec.js.

## Not in this change (follow-ups needing the notifications app or nc-vue)
Filter chips (Alles / Ongelezen / Voor jou), day separators, grouped rows, the unread/read state and so the coral unread hex and "Wis gelezen", the "5 ongelezen" count line, short relative times, the loading skeleton, the "voor jou" cobalt-50 rail row (needs a data attribute), hiding only a duplicate primary action (needs `data-primary-link`).

## AA pairs
From the board's table: hover title `#0a172f` on `#dce3f0` 13.85:1; meta and time on hover `#152d5c` on `#dce3f0` 10.43:1; meta `#4d69a4` on white 5.42:1; chip edge `#8095bd` on white 3.02:1 (UI).
