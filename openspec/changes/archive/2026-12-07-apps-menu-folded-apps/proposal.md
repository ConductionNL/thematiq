# Proposal: named apps sit behind More

## Why
The ministry movie opens Deck and Decidiq by address: the ministry setup lists both in
`menu.hidden` (board rijkshuisstijl-AppMenu does not show them), and the nine apps left fit on
the rows above the fold, so the apps menu draws no More row. A viewer then sees a jump instead
of a step. A menu that fits on its rows has no way to keep an app installed and reachable but
out of first sight.

## What changes
- A new administrator setting `menu.folded`: a list of app keys that always sit behind More,
  after the rest. When it names an app the menu shows, the More row is drawn, also when every
  other app fits above the fold.
- `js/app-menu.js` moves those entries behind the fold; `AppMenuSettings` reads and checks the
  list like `hidden`. It is not a personal key.

## What does not change
The default is an empty list, so every set and demo draws its menu as today. `hidden` keeps
leaving apps out altogether.

## How the ministry uses it
workspace-demo `demos/ministry/snapshot/seed.sh`: drop `deck` and `decidiq` from `menu.hidden`
and set `occ config:app:set thematiq menu.folded --value='["deck","decidiq"]'`.
