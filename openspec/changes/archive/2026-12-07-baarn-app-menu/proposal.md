# Proposal: Baarn's apps menu as the AppMenu board draws it

## Why
The AppMenu board with `ds=baarn` draws the workplace apps menu: a white panel with the
organisation's own apps first (Launchpad, Dossiq, Pipelinq, Decidiq, Learniq, Portaliq,
Opencatalogi, Thematiq), each with a short description, "Meer apps", the create row, the keyboard
hint and Menu settings. The first measurement (workspace-demo run 47279957601, zuiddrecht demo
with `STYLE=baarn`) flagged AppMenu 45 high: the live menu was Nextcloud's one grid of round icons.

`js/app-menu.js` arranges the menu only by a set's `app_menu` block; `baarn` had none.

## What changes
- `token-sets.json`: the `baarn` entry gets an `app_menu` block. It is the same arrangement the
  zuiddrecht set carries (the boards are the same AppMenu board in two styles), with Baarn in its
  texts ("Website and My Baarn").

## What does not change
No code and no other set. The block is read only with the workplace header style, which the
`baarn` layout names (thematiq #2851). An administrator's `app_menu_config` still wins.
