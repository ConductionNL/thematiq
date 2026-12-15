# officeeu: the Files sidebar leaves out the views the board does not draw

## Why

Board officeeu/FilesList draws the Files navigation as Alle bestanden, Recent,
Favorieten and a 'Gedeeld' group. Live, Nextcloud 34 also lists Markering (the
Tags view) and Mapboom (the folder tree), which the board drops.

## What changes

- css/token-overrides/officeeu.css hides the Files navigation entries whose
  view id is `tags` or `folders` (`data-cy-files-navigation-item`), scoped to
  the Files app. Set data only, no code path.

## Gaps (Nextcloud core markup, not reachable with a set option)

- '+ Nieuw' at the top of the sidebar: Nextcloud draws the New menu in the
  content bar; moving it needs core markup.
- The 'Gedeeld' group heading over the shared views: Nextcloud nests them
  under one 'Shares' entry.
