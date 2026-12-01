# Proposal: KVK's top bar as the kvk/Header board (first part)

## Why
The KvK demo's top bar differs from the kvk/Header board (design-system main, screens-src/kvk/Header.dc.html,
compare-report 1 Dec 06:30 UTC). Two of the high flags are in thematiq:

- the vertical divider: the board draws the wordmark, then the organisation over the app's name, then the divider
  (Ruben, 1 Dec 2026: the divider sits to the RIGHT of the label). The wordmark sheet drew a second divider between
  the logo and the label;
- the pinned apps: the board draws text tabs (Intranet, Dossiq, Pipelinq, Agenda, Mail) with the open app on light
  petrol, petrol text and a magenta line along its foot; the demo draws 40px icon tiles.

## What changes
- `css/header-bar-logo-wordmark.css` (the generic `workplace_bar_logo: wordmark` option) draws the logo only; the
  brand block's own divider after the label stays the only divider. Only the kvk set uses this option today.
- `css/token-overrides/kvk.css` draws the pinned apps as text tabs, from the set's tokens. Shared pin sheets do not
  change, so every other set keeps its icon pins.

## Not in this change
Height (75px), the labelled create button, the square search field, the role under the name and the bell's count
badge: follow-up changes of lane TQ. Which apps are pinned is per-person configuration (the KvK story's seed).

## Impact
CSS only; no PHP, no setting, no migration. Zuiddrecht and the other sets are unchanged.
