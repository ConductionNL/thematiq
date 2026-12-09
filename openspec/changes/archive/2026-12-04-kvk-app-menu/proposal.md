# Proposal: KVK's apps menu as the kvk/AppMenu board

## Why
compare-report (1 Dec 06:30 UTC) flags the apps menu: the board draws bordered 170x112 cards with an orange line icon,
the name and a one-line purpose, the open app highlighted in petrol, and a KVK-SYSTEMEN section of external systems;
the demo draws borderless round-icon list items with the name only.

## What changes
`css/token-overrides/kvk.css` only: a 760px panel with 8px corners, the apps as bordered cards (icon over name over
purpose line), the open app in the primary's light tint with a petrol edge, external systems with a petrol icon, the
"Apps" title in 20px petrol and section headings in 12px capitals. All from set tokens. The shared menu sheet does not
change, so every other set keeps its menu.

## Configuration (not code)
The menu already has what the board needs as settings: the purpose line is each app's `description` in the menu's
`groups`, the systems section is `external` (`{title: "KVK-systemen", note: "opent in een nieuw tabblad", apps: [...]}`,
fed from the admin's external apps), which apps show and their order is `groups`. The KvK story sets these.

## Impact
CSS only. Zuiddrecht and the other sets are unchanged.
